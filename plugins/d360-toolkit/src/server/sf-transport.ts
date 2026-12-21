import { execFile } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, delimiter, dirname, extname, isAbsolute, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import {
  DEFAULT_API_VERSION,
  DEFAULT_DATASPACE,
  type OrgEnvironmentKind,
  type SfCliStatus,
  type SfOrgSummary,
  type TransportMode
} from '../shared/types.ts';
import { buildAuthExpiredMessage, isAuthFailureText } from '../shared/d360-utils.ts';

const execFileAsync = promisify(execFile);

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export type CommandRunner = (
  command: string,
  args: readonly string[],
  options?: { cwd?: string; timeoutMs?: number }
) => Promise<CommandResult>;

export interface FetchResponseLike {
  ok: boolean;
  status: number;
  statusText: string;
  headers?: { get(name: string): string | null };
  text(): Promise<string>;
}

export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal }
) => Promise<FetchResponseLike>;

export interface ConnectRequest {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
  timeoutMs?: number;
}

export interface ConnectResponse<T = unknown> {
  status: number;
  data: T;
  latencyMs: number;
  byteLength: number;
  transportMode: TransportMode;
}

export class SalesforceApiError extends Error {
  readonly status: number;
  readonly errorCode?: string;
  readonly retryAfterMs?: number;
  readonly bodyText: string;

  constructor(params: {
    status: number;
    message: string;
    errorCode?: string;
    retryAfterMs?: number;
    bodyText: string;
  }) {
    super(params.message);
    this.name = 'SalesforceApiError';
    this.status = params.status;
    this.errorCode = params.errorCode;
    this.retryAfterMs = params.retryAfterMs;
    this.bodyText = params.bodyText;
  }
}

export const AUTH_EXPIRED_ERROR_CODE = 'AUTH_EXPIRED';

/**
 * Credentials for an org can no longer mint a session (revoked/expired refresh token or
 * invalidated session). Recoverable only via "Refresh credentials" (`sf org login web`).
 */
export class SalesforceAuthError extends SalesforceApiError {
  readonly orgKey: string;

  constructor(orgKey: string, bodyText = '') {
    super({ status: 401, message: buildAuthExpiredMessage(orgKey), errorCode: AUTH_EXPIRED_ERROR_CODE, bodyText });
    this.name = 'SalesforceAuthError';
    this.orgKey = orgKey;
  }
}

export function isSalesforceAuthError(err: unknown): err is SalesforceAuthError {
  return err instanceof SalesforceAuthError;
}

export interface SfTransport {
  listOrgs(cwd?: string): Promise<SfOrgSummary[]>;
  loginOrg(options: { alias?: string; instanceUrl?: string; cwd?: string }): Promise<SfOrgSummary[]>;
  /** Browser login that also reports which user/org actually authenticated (for identity checks). */
  loginOrgWeb?(options: { alias?: string; instanceUrl?: string; cwd?: string }): Promise<SfWebLoginResult>;
  logoutOrg(options: { orgKey: string; cwd?: string }): Promise<SfOrgSummary[]>;
  /** Point an existing alias at another authenticated username (`sf alias set alias=username`). */
  setOrgAlias?(options: { alias: string; username: string; cwd?: string }): Promise<void>;
  /** Every CLI alias → username pair (`sf alias list`); one username may have several aliases. */
  listAliases?(cwd?: string): Promise<Array<{ alias: string; username: string }>>;
  request<T = unknown>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>>;
  detectProjectDefaultOrg(projectPath: string | null): string | null;
  clearSessionCache(orgKey?: string): void;
  getCliStatus?(): SfCliStatus;
}

export interface SfWebLoginResult {
  /** User/org reported by `sf org login web --json`; null when the CLI output omits it. */
  identity: { username: string; orgId?: string } | null;
  orgs: SfOrgSummary[];
}

interface CachedSession {
  instanceUrl: string;
  accessToken: string;
  fetchedAt: number;
}

export interface SfSessionTransportOptions {
  sfExecutable?: () => string;
  runner?: CommandRunner;
  fetchImpl?: FetchLike;
  tokenTtlMs?: number;
  defaultApiVersion?: () => string;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

const DEFAULT_TOKEN_TTL_MS = 15 * 60 * 1000;
const DEFAULT_CLI_TIMEOUT_MS = 45_000;
const LOGIN_CLI_TIMEOUT_MS = 180_000;
const MAX_HTTP_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 500;
const MAX_RETRY_DELAY_MS = 10_000;

function stripSurroundingQuotes(value: string): string {
  return value.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

function isBareSfCommand(command: string): boolean {
  if (basename(command) !== command) return false;
  const lower = command.toLowerCase();
  return lower === 'sf' || lower === 'sf.cmd' || lower === 'sf.exe' || lower === 'sfdx' || lower === 'sfdx.cmd';
}

function getFallbackCliDirectories(command: string): string[] {
  const lower = command.toLowerCase();
  if (process.platform === 'win32') {
    if (lower === 'node' || lower === 'node.exe') {
      return [
        process.env.ProgramFiles ? join(process.env.ProgramFiles, 'nodejs') : '',
        process.env['ProgramFiles(x86)'] ? join(process.env['ProgramFiles(x86)'], 'nodejs') : ''
      ].filter((dir): dir is string => Boolean(dir) && isAbsolute(dir));
    }
    if (!isBareSfCommand(command)) return [];
    return [
      process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'sf', 'client', 'bin') : '',
      process.env.ProgramFiles ? join(process.env.ProgramFiles, 'sf', 'bin') : '',
      process.env['ProgramFiles(x86)'] ? join(process.env['ProgramFiles(x86)'], 'sf', 'bin') : '',
      process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Programs', 'sf', 'bin') : '',
      process.env.APPDATA ? join(process.env.APPDATA, 'npm') : ''
    ].filter((dir): dir is string => Boolean(dir) && isAbsolute(dir));
  }

  if (!isBareSfCommand(command)) return [];
  return [
    '/opt/homebrew/bin',
    '/usr/local/bin',
    join(homedir(), '.local', 'bin'),
    join(homedir(), '.npm-global', 'bin'),
    '/usr/bin'
  ];
}

function getSearchDirectories(command: string): string[] {
  const pathDirs = (process.env.PATH ?? '')
    .split(delimiter)
    .map(stripSurroundingQuotes)
    .filter(isAbsolute);
  const combined = [...pathDirs, ...getFallbackCliDirectories(command)];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const dir of combined) {
    const key = process.platform === 'win32' ? dir.toLowerCase() : dir;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(dir);
  }
  return out;
}

function findWindowsExecutable(command: string): string | undefined {
  const cleaned = stripSurroundingQuotes(command);
  if (!cleaned) return undefined;
  const names = extname(cleaned) ? [cleaned] : ['.exe', '.cmd', '.bat', '.com'].map((ext) => cleaned + ext);
  if (basename(cleaned) !== cleaned) {
    for (const name of names) {
      const candidate = isAbsolute(name) ? name : resolve(process.cwd(), name);
      if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return candidate;
    }
    return undefined;
  }

  for (const directory of getSearchDirectories(cleaned)) {
    for (const name of names) {
      const candidate = join(directory, name);
      if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return candidate;
    }
  }
  return undefined;
}

function findPosixExecutable(command: string): string | undefined {
  const cleaned = stripSurroundingQuotes(command);
  if (!cleaned) return undefined;
  if (cleaned.includes('/')) {
    const candidate = isAbsolute(cleaned) ? cleaned : resolve(process.cwd(), cleaned);
    return statSync(candidate, { throwIfNoEntry: false })?.isFile() ? candidate : undefined;
  }
  for (const directory of getSearchDirectories(cleaned)) {
    const candidate = join(directory, cleaned);
    if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return candidate;
  }
  return undefined;
}

interface CliInvocation {
  executable: string;
  entryPoint?: string;
  prependArgs?: string[];
}

function resolveWindowsInvocation(command: string): CliInvocation & { launcher: string } {
  const launcher = findWindowsExecutable(command);
  if (!launcher) {
    throw Object.assign(new Error('Salesforce CLI executable not found.'), { code: 'ENOENT' });
  }
  if (!/\.(cmd|bat)$/i.test(launcher)) return { executable: launcher, launcher };

  const dir = dirname(launcher);
  // npm installs its shim alongside node_modules on Windows.
  const npmEntry = join(dir, 'node_modules', '@salesforce', 'cli', 'bin', 'run.js');
  if (existsSync(npmEntry)) {
    const executable = findWindowsExecutable(join(dir, 'node.exe')) ?? findWindowsExecutable('node.exe');
    if (executable) return { executable, entryPoint: npmEntry, launcher };
  }

  // The Windows installer ships its own Node and can install updates under LOCALAPPDATA.
  // Modern @salesforce/cli installers ship client/bin/run.js (older ones used client/bin/run).
  const bundledClient = join(dir, '..', 'client');
  const installedClients = [bundledClient, join(dir, '..')];
  const updateRoot = process.env.LOCALAPPDATA;
  if (updateRoot && statSync(bundledClient, { throwIfNoEntry: false })?.isDirectory()) {
    installedClients.unshift(join(updateRoot, 'sf', 'client'));
  }
  for (const client of installedClients) {
    const entryPoint = ['run.js', 'run']
      .map((name) => join(client, 'bin', name))
      .find((candidate) => existsSync(candidate));
    if (!entryPoint) continue;
    const bundledNode = join(client, 'bin', 'node.exe');
    const executable = existsSync(bundledNode) ? bundledNode : findWindowsExecutable('node.exe');
    if (executable) {
      return { executable, entryPoint, prependArgs: ['--no-deprecation'], launcher };
    }
  }

  throw new Error(
    'Unsupported Salesforce CLI batch launcher. Install the Windows or npm Salesforce CLI, or configure an executable path.'
  );
}

export function probeSfCli(command: string): SfCliStatus {
  const cleaned = stripSurroundingQuotes(command) || 'sf';
  try {
    if (process.platform === 'win32') {
      const { launcher } = resolveWindowsInvocation(cleaned);
      return { available: true, command: cleaned, resolvedPath: launcher };
    }
    const resolved = findPosixExecutable(cleaned);
    if (!resolved) {
      return {
        available: false,
        command: cleaned,
        resolvedPath: null,
        error: `Salesforce CLI ("${cleaned}") was not found on PATH or in standard install locations.`
      };
    }
    return { available: true, command: cleaned, resolvedPath: resolved };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    const message =
      code === 'ENOENT'
        ? `Salesforce CLI ("${cleaned}") was not found on PATH or in standard install locations.`
        : err instanceof Error
          ? err.message
          : String(err);
    return {
      available: false,
      command: cleaned,
      resolvedPath: null,
      error: message
    };
  }
}

export const defaultCommandRunner: CommandRunner = async (command, args, options) => {
  try {
    const invocation: CliInvocation =
      process.platform === 'win32'
        ? resolveWindowsInvocation(command)
        : { executable: findPosixExecutable(command) ?? stripSurroundingQuotes(command) };
    const argv = invocation.entryPoint
      ? [...(invocation.prependArgs ?? []), invocation.entryPoint, ...args]
      : [...args];
    const { stdout, stderr } = await execFileAsync(invocation.executable, argv, {
      cwd: options?.cwd,
      timeout: options?.timeoutMs ?? DEFAULT_CLI_TIMEOUT_MS,
      maxBuffer: 25 * 1024 * 1024,
      windowsHide: true
    });
    return { stdout: String(stdout ?? ''), stderr: String(stderr ?? ''), exitCode: 0 };
  } catch (err) {
    const error = err as NodeJS.ErrnoException & {
      stdout?: string | Buffer;
      stderr?: string | Buffer;
      code?: number | string;
    };
    if (error.code === 'ENOENT') {
      throw new Error(
        `Salesforce CLI ("${command}") was not found on PATH or standard install locations. Install @salesforce/cli or set the sf executable path in D360 Toolkit settings.`
      );
    }
    return {
      stdout: String(error.stdout ?? ''),
      stderr: String(error.stderr ?? error.message ?? ''),
      exitCode: typeof error.code === 'number' ? error.code : 1
    };
  }
};

function parseJsonSafe<T>(text: string): T | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/** Parses `sf alias list --json` (`result: [{ alias | key, value }]`). */
export function parseAliasListResult(raw: unknown): Array<{ alias: string; username: string }> {
  const result = (raw as { result?: unknown })?.result;
  if (!Array.isArray(result)) return [];
  const pairs: Array<{ alias: string; username: string }> = [];
  for (const item of result) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const alias = typeof rec.alias === 'string' ? rec.alias : typeof rec.key === 'string' ? rec.key : '';
    const username = typeof rec.value === 'string' ? rec.value : '';
    if (alias.trim() && username.trim()) pairs.push({ alias: alias.trim(), username: username.trim() });
  }
  return pairs;
}

function extractSfErrorMessage(stdout: string, stderr: string, fallback: string): string {
  const parsed = parseJsonSafe<{ message?: string; name?: string }>(stdout) ??
    parseJsonSafe<{ message?: string; name?: string }>(stderr);
  if (parsed?.message) return parsed.message;
  const raw = [stderr.trim(), stdout.trim()].filter(Boolean).join("\n");
  return raw ? raw.slice(0, 600) : fallback;
}

function classifyOrgEnvironment(raw: Record<string, unknown>, group: string): {
  environment: OrgEnvironmentKind;
  isProd: boolean;
} {
  const isScratch = Boolean(raw.isScratch) || group === 'scratchOrgs';
  const isSandbox = Boolean(raw.isSandbox) || group === 'sandboxes';
  const isDevHub = Boolean(raw.isDevHub) || group === 'devHubs';
  const instanceUrl = String(raw.instanceUrl ?? '').toLowerCase();
  const looksSandboxUrl = instanceUrl.includes('.sandbox.') || instanceUrl.includes('--');

  if (isScratch) return { environment: 'scratch', isProd: false };
  if (isSandbox || looksSandboxUrl) return { environment: 'sandbox', isProd: false };
  if (isDevHub) return { environment: 'devhub', isProd: true };
  if (group === 'nonScratchOrgs' || group === 'other') {
    return { environment: 'prod', isProd: true };
  }
  return { environment: 'unknown', isProd: false };
}

function parseOrgListResult(raw: unknown, defaultApiVersion: string): SfOrgSummary[] {
  const root = (raw as { result?: Record<string, unknown> })?.result ?? {};
  const groups = ['nonScratchOrgs', 'sandboxes', 'scratchOrgs', 'devHubs', 'other'];
  const byUsername = new Map<string, SfOrgSummary>();

  for (const group of groups) {
    const entries = root[group];
    if (!Array.isArray(entries)) continue;
    for (const item of entries) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const username = typeof rec.username === 'string' ? rec.username : '';
      if (!username) continue;
      const { environment, isProd } = classifyOrgEnvironment(rec, group);
      const existing = byUsername.get(username);
      const alias = typeof rec.alias === 'string' && rec.alias.trim() ? rec.alias.trim() : existing?.alias ?? null;
      byUsername.set(username, {
        alias,
        username,
        orgId: typeof rec.orgId === 'string' ? rec.orgId : existing?.orgId,
        instanceUrl: typeof rec.instanceUrl === 'string' ? rec.instanceUrl : existing?.instanceUrl,
        connectedStatus: typeof rec.connectedStatus === 'string' ? rec.connectedStatus : existing?.connectedStatus,
        isDefaultUsername: Boolean(rec.isDefaultUsername) || Boolean(existing?.isDefaultUsername),
        isScratch: Boolean(rec.isScratch) || environment === 'scratch',
        isSandbox: Boolean(rec.isSandbox) || environment === 'sandbox',
        isDevHub: Boolean(rec.isDevHub) || environment === 'devhub',
        environment,
        isProd,
        apiVersion: defaultApiVersion,
        defaultDataspace: DEFAULT_DATASPACE
      });
    }
  }

  return Array.from(byUsername.values()).sort((a, b) => {
    if (a.isDefaultUsername !== b.isDefaultUsername) return a.isDefaultUsername ? -1 : 1;
    return (a.alias ?? a.username).localeCompare(b.alias ?? b.username);
  });
}

function parseSalesforceHttpErrorDetails(
  status: number,
  bodyText: string
): { message: string; errorCode?: string } {
  const parsed = parseJsonSafe<unknown>(bodyText);
  if (Array.isArray(parsed) && parsed.length > 0) {
    const first = parsed[0] as Record<string, unknown>;
    const rawCode = typeof first.errorCode === 'string' ? first.errorCode.trim() : '';
    const codePrefix = rawCode ? `${rawCode}: ` : '';
    const msg = typeof first.message === 'string' ? first.message : bodyText.slice(0, 400);
    return {
      message: `Salesforce API ${status} — ${codePrefix}${msg}`,
      ...(rawCode ? { errorCode: rawCode } : {})
    };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const rawCode =
      (typeof obj.errorCode === 'string' && obj.errorCode.trim()) ||
      (typeof obj.sqlState === 'string' && obj.sqlState.trim()) ||
      (typeof obj.error === 'string' && !obj.message && obj.error.trim()) ||
      '';
    const msg =
      (typeof obj.message === 'string' && obj.message) ||
      (typeof obj.error_description === 'string' && obj.error_description) ||
      (typeof obj.error === 'string' && obj.error);
    if (msg) {
      return {
        message: `Salesforce API ${status} — ${msg}`,
        ...(rawCode ? { errorCode: rawCode } : {})
      };
    }
  }
  return {
    message: `Salesforce API ${status}: ${bodyText.slice(0, 400) || 'Request failed'}`
  };
}

function parseRetryAfterMs(headerValue: string | null | undefined, nowMs: number): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const seconds = Number.parseFloat(trimmed);
    return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds * 1000) : undefined;
  }
  const timestamp = Date.parse(trimmed);
  if (!Number.isNaN(timestamp)) {
    return Math.max(0, timestamp - nowMs);
  }
  return undefined;
}

function isRetryableHttpStatus(method: ConnectRequest['method'], status: number): boolean {
  if (status === 429) return true;
  // Never auto-retry POST/PATCH on 408 or 5xx because Data 360 bills Data Services credits per execution.
  if (method === 'GET' || method === 'DELETE' || method === 'PUT') {
    return status === 502 || status === 503 || status === 504;
  }
  return false;
}

function parseCliRestApiError(stdout: string, stderr: string, cleanPath: string): SalesforceApiError {
  const rawBody = [stdout.trim(), stderr.trim()].filter(Boolean).join('\n');
  const message = extractSfErrorMessage(stdout, stderr, `sf api request rest failed for ${cleanPath}`);
  const parsed = parseJsonSafe<unknown>(stdout) ?? parseJsonSafe<unknown>(stderr);
  let status = 500;
  let errorCode: string | undefined;

  if (Array.isArray(parsed) && parsed.length > 0 && parsed[0] && typeof parsed[0] === 'object') {
    const first = parsed[0] as Record<string, unknown>;
    if (typeof first.errorCode === 'string' && first.errorCode.trim()) errorCode = first.errorCode.trim();
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const rawStatus = obj.statusCode ?? obj.httpStatus ?? obj.status;
    if (typeof rawStatus === 'number' && rawStatus >= 100 && rawStatus <= 599) status = Math.floor(rawStatus);
    const code =
      (typeof obj.errorCode === 'string' && obj.errorCode.trim()) ||
      (typeof obj.sqlState === 'string' && obj.sqlState.trim()) ||
      (typeof obj.name === 'string' && /^[A-Z0-9_]+$/.test(obj.name) ? obj.name : '');
    if (code) errorCode = code;
  }

  if (status === 500) {
    const m = /(?:HTTP(?:\s+status)?|status(?:Code)?)\s*[:=]?\s*([45]\d{2})\b|\(\s*(404|410|429|502|503|504)\s*\)/i.exec(rawBody);
    if (m) status = Number.parseInt(m[1] ?? m[2], 10);
  }
  if (!errorCode && /\b42704\b/.test(rawBody)) errorCode = '42704';
  return new SalesforceApiError({ status, errorCode, message, bodyText: rawBody.slice(0, 1000) });
}

function validateLoginAlias(alias: string): string {
  if (alias.startsWith('-') || /[\s\x00-\x1f]/.test(alias)) {
    throw new Error('Invalid org alias: alias cannot start with "-" or contain whitespace.');
  }
  return alias;
}

function validateInstanceUrl(instanceUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(instanceUrl);
  } catch {
    throw new Error('Invalid Salesforce instance URL.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Salesforce instance URL must use http: or https:.');
  }
  return instanceUrl;
}

/**
 * Deep transport module behind the SfTransport seam.
 * Uses Salesforce CLI for zero-OAuth-app org discovery, login, and memory-only
 * token acquisition (`sf org auth show-access-token`), executes Connect REST
 * calls over native Node fetch, and automatically falls back to
 * `sf api request rest` if token export is unavailable.
 */
export class SfSessionTransport implements SfTransport {
  private readonly sfExecutable: () => string;
  private readonly runner: CommandRunner;
  private readonly hasCustomRunner: boolean;
  private readonly fetchImpl: FetchLike;
  private readonly tokenTtlMs: number;
  private readonly defaultApiVersion: () => string;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly random: () => number;

  /** Strictly in-memory session cache; never persisted to SQLite or disk. */
  private readonly sessions = new Map<string, CachedSession>();
  /** In-flight session fetches keyed by orgKey to coalesce concurrent CLI probes. */
  private readonly inFlightSessions = new Map<string, Promise<CachedSession | null>>();
  /** Orgs where token export is unavailable and sf api request rest fallback is active. */
  private readonly fallbackOrgs = new Set<string>();

  constructor(options: SfSessionTransportOptions = {}) {
    this.sfExecutable = options.sfExecutable ?? (() => 'sf');
    this.hasCustomRunner = Boolean(options.runner);
    this.runner = options.runner ?? defaultCommandRunner;
    this.fetchImpl = options.fetchImpl ?? ((url, init) => fetch(url, init));
    this.tokenTtlMs = options.tokenTtlMs ?? DEFAULT_TOKEN_TTL_MS;
    this.defaultApiVersion = options.defaultApiVersion ?? (() => DEFAULT_API_VERSION);
    this.now = options.now ?? (() => Date.now());
    this.sleep = options.sleep ?? ((ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve()));
    this.random = options.random ?? (() => Math.random());
  }

  getCliStatus(): SfCliStatus {
    const command = this.sfExecutable();
    if (this.hasCustomRunner) {
      return { available: true, command, resolvedPath: command };
    }
    return probeSfCli(command);
  }

  detectProjectDefaultOrg(projectPath: string | null): string | null {
    if (!projectPath) return null;
    const candidates = [
      join(projectPath, '.sf', 'config.json'),
      join(projectPath, '.sfdx', 'sfdx-config.json')
    ];
    for (const filePath of candidates) {
      if (!existsSync(filePath)) continue;
      try {
        const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as Record<string, unknown>;
        const value = parsed['target-org'] ?? parsed.defaultusername;
        if (typeof value === 'string' && value.trim()) return value.trim();
      } catch {
        // Ignore malformed local sf config and continue checking fallbacks.
      }
    }
    return null;
  }

  clearSessionCache(orgKey?: string): void {
    if (orgKey) {
      this.sessions.delete(orgKey);
      this.inFlightSessions.delete(orgKey);
      this.fallbackOrgs.delete(orgKey);
      return;
    }
    this.sessions.clear();
    this.inFlightSessions.clear();
    this.fallbackOrgs.clear();
  }

  async listOrgs(cwd?: string): Promise<SfOrgSummary[]> {
    // Skip live connection probes on discovery so stale/unreachable orgs don't stall 1st open for 30s+.
    let res = await this.runner(this.sfExecutable(), ['org', 'list', '--skip-connection-status', '--json'], { cwd });
    let parsed = parseJsonSafe<unknown>(res.stdout);
    if (res.exitCode !== 0 && !parsed) {
      const msg = `${res.stderr}\n${res.stdout}`;
      if (/nonexistent flag|unknown flag|unexpected argument.*skip-connection-status/i.test(msg)) {
        res = await this.runner(this.sfExecutable(), ['org', 'list', '--json'], { cwd });
        parsed = parseJsonSafe<unknown>(res.stdout);
      }
    }
    if (res.exitCode !== 0 && !parsed) {
      throw new Error(extractSfErrorMessage(res.stdout, res.stderr, 'Failed to list Salesforce CLI orgs.'));
    }
    const orgs = parseOrgListResult(parsed, this.defaultApiVersion());
    return orgs.map((org) => {
      const key = org.alias ?? org.username;
      const mode: TransportMode = this.fallbackOrgs.has(key) || this.fallbackOrgs.has(org.username)
        ? 'sf-cli-rest'
        : 'native-fetch';
      return { ...org, transportMode: mode };
    });
  }

  async loginOrg(options: { alias?: string; instanceUrl?: string; cwd?: string }): Promise<SfOrgSummary[]> {
    return (await this.loginOrgWeb(options)).orgs;
  }

  async loginOrgWeb(options: { alias?: string; instanceUrl?: string; cwd?: string }): Promise<SfWebLoginResult> {
    const args = ['org', 'login', 'web', '--json'];
    const alias = options.alias?.trim();
    if (alias) {
      args.push('--alias', validateLoginAlias(alias));
    }
    const instanceUrl = options.instanceUrl?.trim();
    if (instanceUrl) {
      args.push('--instance-url', validateInstanceUrl(instanceUrl));
    }
    const res = await this.runner(this.sfExecutable(), args, {
      cwd: options.cwd,
      timeoutMs: LOGIN_CLI_TIMEOUT_MS
    });
    if (res.exitCode !== 0) {
      throw new Error(extractSfErrorMessage(res.stdout, res.stderr, 'Salesforce CLI web login failed.'));
    }
    this.clearSessionCache();
    const loginJson = parseJsonSafe<{ result?: { username?: unknown; orgId?: unknown } }>(res.stdout);
    const username = typeof loginJson?.result?.username === 'string' ? loginJson.result.username : '';
    const orgId = typeof loginJson?.result?.orgId === 'string' ? loginJson.result.orgId : undefined;
    return {
      identity: username ? { username, orgId } : null,
      orgs: await this.listOrgs(options.cwd)
    };
  }

  async logoutOrg(options: { orgKey: string; cwd?: string }): Promise<SfOrgSummary[]> {
    const orgKey = options.orgKey.trim();
    if (!orgKey) {
      throw new Error('Target Salesforce org is required.');
    }
    if (orgKey.startsWith('-') || /[\s\x00-\x1f]/.test(orgKey)) {
      throw new Error('Invalid target Salesforce org identifier.');
    }
    const res = await this.runner(
      this.sfExecutable(),
      ['org', 'logout', '--target-org', orgKey, '--no-prompt', '--json'],
      { cwd: options.cwd }
    );
    if (res.exitCode !== 0) {
      throw new Error(extractSfErrorMessage(res.stdout, res.stderr, `Failed to disconnect org "${orgKey}".`));
    }
    this.clearSessionCache();
    return this.listOrgs(options.cwd);
  }

  async setOrgAlias(options: { alias: string; username: string; cwd?: string }): Promise<void> {
    const alias = validateLoginAlias(options.alias.trim());
    if (!alias || alias.includes('=')) throw new Error('Invalid org alias.');
    const username = options.username.trim();
    if (!username || username.startsWith('-') || /[\s\x00-\x1f=]/.test(username)) {
      throw new Error('Invalid Salesforce username.');
    }
    const res = await this.runner(this.sfExecutable(), ['alias', 'set', `${alias}=${username}`, '--json'], {
      cwd: options.cwd
    });
    if (res.exitCode !== 0) {
      throw new Error(extractSfErrorMessage(res.stdout, res.stderr, `Failed to point alias "${alias}" at ${username}.`));
    }
    this.clearSessionCache(alias);
    this.clearSessionCache(username);
  }

  async listAliases(cwd?: string): Promise<Array<{ alias: string; username: string }>> {
    const res = await this.runner(this.sfExecutable(), ['alias', 'list', '--json'], { cwd });
    if (res.exitCode !== 0) {
      throw new Error(extractSfErrorMessage(res.stdout, res.stderr, 'Failed to list Salesforce CLI aliases.'));
    }
    return parseAliasListResult(parseJsonSafe(res.stdout));
  }

  private computeRetryDelayMs(attempt: number, retryAfterMs?: number): number {
    if (retryAfterMs !== undefined && Number.isFinite(retryAfterMs)) {
      return Math.min(MAX_RETRY_DELAY_MS, Math.max(0, Math.round(retryAfterMs)));
    }
    const exponential = BASE_RETRY_DELAY_MS * 2 ** attempt;
    const jitterMultiplier = 0.75 + 0.5 * Math.min(1, Math.max(0, this.random()));
    return Math.min(MAX_RETRY_DELAY_MS, Math.round(exponential * jitterMultiplier));
  }

  private async refreshSessionOrFallback(orgKey: string, alreadyRefreshed: boolean): Promise<CachedSession | null> {
    if (alreadyRefreshed) {
      throw new SalesforceAuthError(orgKey);
    }
    const refreshed = await this.acquireSession(orgKey, true);
    if (!refreshed) {
      this.fallbackOrgs.add(orgKey);
      return null;
    }
    return refreshed;
  }

  private resolveRequestDeadlineMs(timeoutMs: number | undefined): number | undefined {
    if (typeof timeoutMs !== 'number' || !Number.isFinite(timeoutMs) || timeoutMs <= 0) return undefined;
    return this.now() + Math.floor(timeoutMs);
  }

  private withRemainingTimeout(req: ConnectRequest, deadlineMs: number | undefined): ConnectRequest {
    if (deadlineMs === undefined) return req;
    const remaining = Math.max(1, deadlineMs - this.now());
    return { ...req, timeoutMs: remaining };
  }

  private async waitRetryBackoff(
    attempt: number,
    retryAfterMs: number | undefined,
    deadlineMs: number | undefined
  ): Promise<boolean> {
    if (attempt >= MAX_HTTP_RETRIES) return false;
    const delayMs = this.computeRetryDelayMs(attempt, retryAfterMs);
    if (deadlineMs !== undefined) {
      const remaining = deadlineMs - this.now();
      if (remaining <= 0 || delayMs >= remaining) return false;
    }
    await this.sleep(delayMs);
    return true;
  }

  private async executeNativeWithRetry<T>(
    normalizedOrg: string,
    initialSession: CachedSession,
    req: ConnectRequest
  ): Promise<ConnectResponse<T>> {
    let session = initialSession;
    let refreshedAuth = false;
    let attempt = 0;
    const deadlineMs = this.resolveRequestDeadlineMs(req.timeoutMs);
    while (true) {
      const attemptReq = this.withRemainingTimeout(req, deadlineMs);
      try {
        const res = await this.executeNativeFetch<T>(session, attemptReq);
        if (res.status !== 401) return res;
        const nextSession = await this.refreshSessionOrFallback(normalizedOrg, refreshedAuth);
        if (!nextSession) return this.requestViaSfCliRest<T>(normalizedOrg, attemptReq);
        refreshedAuth = true;
        session = nextSession;
      } catch (err) {
        if (err instanceof SalesforceApiError && isRetryableHttpStatus(req.method, err.status)) {
          if (await this.waitRetryBackoff(attempt, err.retryAfterMs, deadlineMs)) {
            attempt += 1;
            continue;
          }
        }
        throw err;
      }
    }
  }

  async request<T = unknown>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
    const normalizedOrg = orgKey.trim();
    if (!normalizedOrg) throw new Error('Target Salesforce org is required.');
    if (normalizedOrg.startsWith('-')) throw new Error('Invalid target Salesforce org identifier.');
    if (this.fallbackOrgs.has(normalizedOrg)) return this.requestViaSfCliRest<T>(normalizedOrg, req);

    const activeSession = await this.acquireSession(normalizedOrg, false);
    if (!activeSession) {
      this.fallbackOrgs.add(normalizedOrg);
      return this.requestViaSfCliRest<T>(normalizedOrg, req);
    }
    return this.executeNativeWithRetry<T>(normalizedOrg, activeSession, req);
  }

  private async acquireSession(orgKey: string, forceRefresh: boolean): Promise<CachedSession | null> {
    if (!forceRefresh) {
      const cached = this.sessions.get(orgKey);
      if (cached && this.now() - cached.fetchedAt < this.tokenTtlMs) {
        return cached;
      }
      const existing = this.inFlightSessions.get(orgKey);
      if (existing) {
        return existing;
      }
    } else {
      this.sessions.delete(orgKey);
    }

    const pending = this.fetchSessionFromCli(orgKey).then((session) => {
      // Only cache if clearSessionCache() wasn't called while this probe was in flight.
      if (session && this.inFlightSessions.get(orgKey) === pending) {
        this.sessions.set(orgKey, session);
      }
      return session;
    });
    const tracked = pending.finally(() => {
      if (this.inFlightSessions.get(orgKey) === pending) {
        this.inFlightSessions.delete(orgKey);
      }
    });
    this.inFlightSessions.set(orgKey, pending);
    return tracked;
  }

  private async fetchSessionFromCli(orgKey: string): Promise<CachedSession | null> {
    // sf org display refreshes expired CLI tokens and returns instanceUrl.
    const displayRes = await this.runner(this.sfExecutable(), [
      'org',
      'display',
      '--target-org',
      orgKey,
      '--json'
    ]);
    const displayJson = parseJsonSafe<{ result?: { instanceUrl?: string; accessToken?: string } }>(
      displayRes.stdout
    );
    if (displayRes.exitCode !== 0 || !displayJson?.result?.instanceUrl) {
      return null;
    }

    const instanceUrl = displayJson.result.instanceUrl.replace(/\/+$/, '');
    let accessToken = displayJson.result.accessToken;

    // Post-May 2026 sf CLI redacts accessToken in `sf org display`; use `sf org auth show-access-token`.
    if (!accessToken || accessToken === '[REDACTED]') {
      const tokenRes = await this.runner(this.sfExecutable(), [
        'org',
        'auth',
        'show-access-token',
        '--target-org',
        orgKey,
        '--json',
        '--no-prompt'
      ]);
      const tokenJson = parseJsonSafe<{ result?: { accessToken?: string } }>(tokenRes.stdout);
      accessToken = tokenJson?.result?.accessToken;
    }

    if (!accessToken || accessToken === '[REDACTED]') {
      return null;
    }

    return { instanceUrl, accessToken, fetchedAt: this.now() };
  }

  private async executeNativeFetch<T>(
    session: CachedSession,
    req: ConnectRequest
  ): Promise<ConnectResponse<T>> {
    const cleanPath = req.path.startsWith('/') ? req.path : `/${req.path}`;
    const url = `${session.instanceUrl}${cleanPath}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${session.accessToken}`,
      Accept: 'application/json'
    };
    let body: string | undefined;
    if (req.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), req.timeoutMs ?? DEFAULT_CLI_TIMEOUT_MS);
    const start = this.now();
    try {
      const res = await this.fetchImpl(url, {
        method: req.method,
        headers,
        body,
        signal: controller.signal
      });
      const text = await res.text();
      const latencyMs = Math.max(0, this.now() - start);
      const byteLength = Buffer.byteLength(text, 'utf8');

      if (res.status === 401) {
        return { status: 401, data: null as T, latencyMs, byteLength, transportMode: 'native-fetch' };
      }
      if (!res.ok) {
        const details = parseSalesforceHttpErrorDetails(res.status, text);
        const retryAfterMs = parseRetryAfterMs(res.headers?.get?.('retry-after'), this.now());
        throw new SalesforceApiError({
          status: res.status,
          message: details.message,
          errorCode: details.errorCode,
          retryAfterMs,
          bodyText: text
        });
      }
      const parsed = text.trim() ? (parseJsonSafe<T>(text) ?? (text as unknown as T)) : (null as T);
      return {
        status: res.status,
        data: parsed,
        latencyMs,
        byteLength,
        transportMode: 'native-fetch'
      };
    } finally {
      clearTimeout(timer);
    }
  }

  private async requestViaSfCliRest<T>(orgKey: string, req: ConnectRequest): Promise<ConnectResponse<T>> {
    const cleanPath = req.path.startsWith('/') ? req.path : `/${req.path}`;
    const args = ['api', 'request', 'rest', cleanPath, '--target-org', orgKey, '--method', req.method];
    if (req.body !== undefined) {
      const serialized = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      args.push('--body', serialized);
    }

    let attempt = 0;
    const deadlineMs = this.resolveRequestDeadlineMs(req.timeoutMs);
    while (true) {
      const attemptReq = this.withRemainingTimeout(req, deadlineMs);
      const start = this.now();
      const res = await this.runner(this.sfExecutable(), args, { timeoutMs: attemptReq.timeoutMs });
      const latencyMs = Math.max(0, this.now() - start);
      if (res.exitCode !== 0) {
        const apiErr = parseCliRestApiError(res.stdout, res.stderr, cleanPath);
        if (apiErr.status === 401 || isAuthFailureText(apiErr.bodyText) || isAuthFailureText(apiErr.message)) {
          throw new SalesforceAuthError(orgKey, apiErr.bodyText);
        }
        if (isRetryableHttpStatus(req.method, apiErr.status)) {
          if (await this.waitRetryBackoff(attempt, apiErr.retryAfterMs, deadlineMs)) {
            attempt += 1;
            continue;
          }
        }
        throw apiErr;
      }
      const byteLength = Buffer.byteLength(res.stdout, 'utf8');
      const parsed = res.stdout.trim()
        ? (parseJsonSafe<T>(res.stdout) ?? (res.stdout as unknown as T))
        : (null as T);
      return { status: 200, data: parsed, latencyMs, byteLength, transportMode: 'sf-cli-rest' };
    }
  }
}
