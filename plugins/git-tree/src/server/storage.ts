import type { ZccPluginApi } from '@zana-ai/zcc-plugin-sdk/server';
import { normalizeRepoSettings } from '../shared/settings.js';
import type { CodeReviewRecord, RepoSettings } from './types.js';

type PluginKvStorage = ZccPluginApi['storage']['kv'];

export const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

function repoSettingsKey(projectId: string, subRepoRelPath: string): string {
  return `repo-settings:${projectId}:${subRepoRelPath || 'root'}`;
}

function codeReviewKey(projectId: string, subRepoRelPath: string, fromHash: string | null, toHash: string): string {
  return `code-review:${projectId}:${subRepoRelPath || 'root'}:${fromHash || 'single'}:${toHash}`;
}

export class GitGraphStorage {
  constructor(
    private readonly kv: PluginKvStorage,
    private readonly now: () => number = () => Date.now()
  ) {}

  async getRepoSettings(projectId: string, subRepoRelPath = ''): Promise<RepoSettings> {
    const stored = await this.kv.get<Partial<RepoSettings>>(repoSettingsKey(projectId, subRepoRelPath));
    return normalizeRepoSettings(stored);
  }

  async saveRepoSettings(
    projectId: string,
    subRepoRelPath: string,
    patch: Partial<RepoSettings>
  ): Promise<RepoSettings> {
    const current = await this.getRepoSettings(projectId, subRepoRelPath);
    const updated: RepoSettings = {
      ...current,
      ...patch,
      pullRequestConfig: {
        ...current.pullRequestConfig,
        ...(patch.pullRequestConfig ?? {})
      }
    };
    await this.kv.set(repoSettingsKey(projectId, subRepoRelPath), updated);
    return updated;
  }

  async getCodeReview(args: {
    projectId: string;
    subRepoRelPath: string;
    fromHash: string | null;
    toHash: string;
  }): Promise<CodeReviewRecord | null> {
    const key = codeReviewKey(args.projectId, args.subRepoRelPath, args.fromHash, args.toHash);
    const record = await this.kv.get<CodeReviewRecord>(key);
    if (!record) return null;
    if (this.now() - record.lastActiveAt > NINETY_DAYS_MS) {
      await this.kv.delete(key);
      return null;
    }
    return record;
  }

  async startCodeReview(args: {
    projectId: string;
    subRepoRelPath: string;
    fromHash: string | null;
    toHash: string;
  }): Promise<CodeReviewRecord> {
    const key = codeReviewKey(args.projectId, args.subRepoRelPath, args.fromHash, args.toHash);
    const existing = await this.getCodeReview(args);
    if (existing) return existing;
    const now = this.now();
    const record: CodeReviewRecord = {
      key,
      projectId: args.projectId,
      subRepoRelPath: args.subRepoRelPath,
      fromHash: args.fromHash,
      toHash: args.toHash,
      reviewedFiles: [],
      startedAt: now,
      lastActiveAt: now
    };
    await this.kv.set(key, record);
    return record;
  }

  async setCodeReviewFileReviewed(args: {
    projectId: string;
    subRepoRelPath: string;
    fromHash: string | null;
    toHash: string;
    filePath: string;
    reviewed: boolean;
  }): Promise<CodeReviewRecord> {
    const current = (await this.getCodeReview(args)) ?? (await this.startCodeReview(args));
    const set = new Set(current.reviewedFiles);
    if (args.reviewed) {
      set.add(args.filePath);
    } else {
      set.delete(args.filePath);
    }
    const updated: CodeReviewRecord = {
      ...current,
      reviewedFiles: [...set],
      lastActiveAt: this.now()
    };
    await this.kv.set(current.key, updated);
    return updated;
  }

  async endCodeReview(args: {
    projectId: string;
    subRepoRelPath: string;
    fromHash: string | null;
    toHash: string;
  }): Promise<void> {
    const key = codeReviewKey(args.projectId, args.subRepoRelPath, args.fromHash, args.toHash);
    await this.kv.delete(key);
  }

  async listProjectCodeReviews(projectId: string): Promise<CodeReviewRecord[]> {
    const prefix = `code-review:${projectId}:`;
    const keys = await this.kv.list(prefix);
    const fetched = await Promise.all(keys.map((key) => this.kv.get<CodeReviewRecord>(key)));
    const now = this.now();
    const records: CodeReviewRecord[] = [];
    for (let i = 0; i < keys.length; i++) {
      const record = fetched[i];
      if (!record) continue;
      if (now - record.lastActiveAt > NINETY_DAYS_MS) {
        await this.kv.delete(keys[i]);
        continue;
      }
      records.push(record);
    }
    return records.sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }
}
