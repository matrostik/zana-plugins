import { EventEmitter } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProcess } from 'node:child_process';
import { findFreeLoopbackPort, WhisperServerProcess, type ServerStatus, type StartOptions } from '../server/localWhisper/process.ts';

/** Minimal stand-in for a spawned server. `ignoreTerm` simulates a process that ignores SIGTERM. */
class FakeChild extends EventEmitter {
  stdout = new PassThrough();
  stderr = new PassThrough();
  exitCode: number | null = null;
  signalCode: string | null = null;
  kills: string[] = [];
  constructor(private readonly ignoreTerm = false) {
    super();
  }
  kill(signal = 'SIGTERM') {
    this.kills.push(signal);
    if (this.ignoreTerm && signal === 'SIGTERM') return true;
    this.exit(null, signal);
    return true;
  }
  exit(code: number | null, signal: string | null = null) {
    this.exitCode = code;
    this.signalCode = signal;
    queueMicrotask(() => this.emit('exit', code, signal));
  }
}

let runDirectory: string;
let options: StartOptions;
beforeEach(async () => {
  runDirectory = await mkdtemp(join(tmpdir(), 'ds-run-'));
  options = {
    executable: join('opt', 'runtime', 'whisper-server'),
    modelPath: join('opt', 'models', 'ggml-base.bin'),
    modelId: 'base',
    runDirectory,
    threads: 4,
    requirements: ['Microsoft Visual C++ 2015–2022 Redistributable'],
    platform: 'win32'
  };
});
afterEach(async () => {
  await rm(runDirectory, { recursive: true, force: true });
});

type Responder = (attempt: number) => 'refused' | 'ours' | 'foreign' | 'notfound';

/** Builds a manager whose fake server answers identity probes as `respond` dictates. */
function harness(respond: Responder, opts: { ignoreTerm?: boolean; onSpawn?: (child: FakeChild, spawnIndex: number) => void } = {}) {
  const children: FakeChild[] = [];
  const spawn = vi.fn(() => {
    const child = new FakeChild(opts.ignoreTerm);
    const index = children.length;
    children.push(child);
    opts.onSpawn?.(child, index);
    return child as unknown as ChildProcess;
  });
  let attempt = 0;
  const fetchImpl = vi.fn(async () => {
    const answer = respond(attempt++);
    if (answer === 'refused') throw new TypeError('fetch failed');
    if (answer === 'notfound') return new Response('File Not Found', { status: 404 });
    const token = answer === 'ours' ? await readFile(join(runDirectory, 'ds-identity.txt'), 'utf8') : 'someone-else';
    return new Response(token);
  });
  let port = 40000;
  const findPort = vi.fn(async () => ++port);
  const manager = new WhisperServerProcess({ spawn, fetch: fetchImpl as typeof fetch, findPort, pollIntervalMs: 1, readyTimeoutMs: 500, stopTimeoutMs: 20 });
  const statuses: ServerStatus[] = [];
  manager.onStatusChange((status) => statuses.push(status));
  return { manager, spawn, children, findPort, statuses };
}

describe('WhisperServerProcess.start', () => {
  it('starts on loopback with safe arguments and becomes running once its own token answers', async () => {
    const { manager, spawn, statuses } = harness((n) => (n < 2 ? 'refused' : 'ours'));
    const baseUrl = await manager.start(options);
    expect(baseUrl).toBe('http://127.0.0.1:40001');
    expect(manager.status).toEqual({ state: 'running', modelId: 'base', baseUrl });
    expect(statuses.map((s) => s.state)).toEqual(['starting', 'running']);

    const [command, args, spawnOptions] = spawn.mock.calls[0] as unknown as [string, string[], Record<string, unknown>];
    expect(command).toBe(options.executable);
    expect(args).toEqual(['--host', '127.0.0.1', '--port', '40001', '-m', options.modelPath, '-t', '4', '-l', 'auto', '--max-len', '4096', '--public', runDirectory]);
    expect(spawnOptions).toMatchObject({ windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
    expect((spawnOptions.env as Record<string, string>).GGML_NO_BACKTRACE).toBe('1');
    expect(await readFile(join(runDirectory, 'ds-identity.txt'), 'utf8')).toMatch(/^[0-9a-f]{32}$/);
  });

  it('does not force GGML_NO_BACKTRACE on macOS', async () => {
    const { manager, spawn } = harness(() => 'ours');
    await manager.start({ ...options, platform: 'darwin' });
    const spawnOptions = (spawn.mock.calls[0] as unknown as [string, string[], { env?: Record<string, string> }])[2];
    expect(spawnOptions.env?.GGML_NO_BACKTRACE).toBeUndefined();
  });

  it('retries on a new port when another server answers, and stops the first child', async () => {
    const { manager, children, findPort } = harness((n) => (n === 0 ? 'foreign' : 'ours'));
    await expect(manager.start(options)).resolves.toBe('http://127.0.0.1:40002');
    expect(findPort).toHaveBeenCalledTimes(2);
    expect(children[0].kills).toEqual(['SIGTERM']);
    expect(children[1].kills).toEqual([]);
  });

  it('treats a 404 for the token as another server, and gives up after one retry', async () => {
    const { manager, children } = harness(() => 'notfound');
    await expect(manager.start(options)).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED', detail: expect.stringContaining('kind=port') });
    expect(children).toHaveLength(2);
    expect(children.every((child) => child.kills.length > 0)).toBe(true);
    expect(manager.status).toEqual({ state: 'stopped' });
  });

  it('reports a model that fails to load even when Vulkan printed its normal startup banner', async () => {
    const { manager } = harness(() => 'refused', {
      onSpawn: (child) =>
        setTimeout(() => {
          child.stderr.write('ggml_vulkan: Found 1 Vulkan devices:\nwhisper_model_load: invalid model data (bad magic)\nerror: failed to initialize whisper context\n');
          child.exit(3);
        }, 5)
    });
    const error = await manager.start(options).catch((e) => e);
    expect(error).toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      userMessage: expect.stringContaining('download it again'),
      detail: expect.stringContaining('kind=model')
    });
    expect(error.detail).not.toContain('bad magic');
    expect(manager.status).toEqual({ state: 'stopped' });
  });

  it('still classifies generic context init failure as model when no GPU or DLL error occurred', async () => {
    const { manager } = harness(() => 'refused', {
      onSpawn: (child) =>
        setTimeout(() => {
          child.stderr.write('error: failed to initialize whisper context\n');
          child.exit(3);
        }, 5)
    });
    await expect(manager.start(options)).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      detail: expect.stringContaining('kind=model')
    });
  });

  it('retries on a port bind conflict even after normal Vulkan banner output', async () => {
    let secondSpawned = false;
    const { manager, findPort } = harness(
      () => (secondSpawned ? 'ours' : 'refused'),
      {
        onSpawn: (child, index) => {
          if (index === 0) {
            setTimeout(() => {
              child.stderr.write('ggml_vulkan: Found 1 Vulkan devices:\nerror: bind failed: address already in use\n');
              child.exit(1);
            }, 5);
          } else {
            secondSpawned = true;
          }
        }
      }
    );
    await expect(manager.start(options)).resolves.toBe('http://127.0.0.1:40002');
    expect(findPort).toHaveBeenCalledTimes(2);
  });

  it('does not mistake Vulkan bind errors or context init failures for port or model errors', async () => {
    const vkBind = harness(() => 'refused', {
      onSpawn: (child) =>
        setTimeout(() => {
          child.stderr.write('vkBindBufferMemory failed\nerror: failed to initialize whisper context\n');
          child.exit(1);
        }, 5)
    });
    await expect(vkBind.manager.start(options)).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      detail: expect.stringContaining('kind=gpu')
    });
    expect(vkBind.spawn).toHaveBeenCalledTimes(1);

    const missingVulkan = harness(() => 'refused', {
      onSpawn: (child) =>
        setTimeout(() => {
          child.stderr.write('failed to load vulkan-1.dll\nerror: failed to initialize whisper context\n');
          child.exit(1);
        }, 5)
    });
    await expect(missingVulkan.manager.start(options)).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      detail: expect.stringContaining('kind=missing-dependency')
    });
  });

  it.each([
    ['a Windows missing-DLL exit code', 3221225781, ''],
    ['a signed Windows missing-DLL exit code', -1073741515, ''],
    ['a glibc error', 1, "./whisper-server: version `GLIBCXX_3.4.30' not found"],
    ['a missing libgomp', 127, 'error while loading shared libraries: libgomp.so.1: cannot open shared object file'],
    ['a macOS dyld error', 134, 'dyld[123]: Library not loaded: @rpath/libfoo.dylib']
  ])('names the system requirements for %s', async (_label, code, line) => {
    const { manager } = harness(() => 'refused', {
      onSpawn: (child) => setTimeout(() => (child.stderr.write(`${line}\n`), child.exit(code)), 5)
    });
    await expect(manager.start(options)).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      userMessage: expect.stringContaining('Visual C++'),
      detail: expect.stringContaining('missing-dependency')
    });
  });

  it('classifies explicit GPU initialization failures distinctly even alongside generic context init errors', async () => {
    const { manager } = harness(() => 'refused', {
      onSpawn: (child) =>
        setTimeout(() => {
          child.stderr.write('ggml_vulkan: no Vulkan devices found\nerror: failed to initialize whisper context\n');
          child.exit(1);
        }, 5)
    });
    await expect(manager.start(options)).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      userMessage: expect.stringContaining('GPU acceleration'),
      detail: expect.stringContaining('kind=gpu')
    });
  });

  it('keeps SIGKILL messages platform-appropriate for non-macOS and macOS', async () => {
    const linuxHarness = harness(() => 'refused', {
      onSpawn: (child) => setTimeout(() => child.exit(null, 'SIGKILL'), 5)
    });
    const linuxError = await linuxHarness.manager.start({ ...options, platform: 'linux' }).catch((e) => e);
    expect(linuxError).toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      userMessage: expect.stringContaining('terminated by the operating system'),
      detail: expect.stringContaining('kind=killed')
    });
    expect(linuxError.userMessage).not.toContain('macOS');

    const macHarness = harness(() => 'refused', {
      onSpawn: (child) => setTimeout(() => child.exit(null, 'SIGKILL'), 5)
    });
    await expect(macHarness.manager.start({ ...options, platform: 'darwin' })).rejects.toMatchObject({
      code: 'LOCAL_RUNTIME_FAILED',
      userMessage: expect.stringContaining('macOS security settings'),
      detail: expect.stringContaining('kind=killed')
    });
  });

  it('reports a launch failure such as a missing executable', async () => {
    const { manager } = harness(() => 'refused', {
      onSpawn: (child) => setTimeout(() => child.emit('error', Object.assign(new Error('spawn ENOENT'), { code: 'ENOENT' })), 5)
    });
    await expect(manager.start(options)).rejects.toMatchObject({ code: 'LOCAL_RUNTIME_FAILED', detail: expect.stringContaining('spawn=ENOENT') });
  });

  it('times out a server that never becomes ready and stops it', async () => {
    const { manager, children } = harness(() => 'refused');
    await expect(manager.start(options)).rejects.toMatchObject({ detail: expect.stringContaining('kind=timeout') });
    expect(children[0].kills).toEqual(['SIGTERM']);
  });

  it('stops the previous server before starting with another model', async () => {
    const { manager, children } = harness(() => 'ours');
    await manager.start(options);
    await manager.start({ ...options, modelId: 'small' });
    expect(children[0].kills).toEqual(['SIGTERM']);
    expect(manager.status).toMatchObject({ state: 'running', modelId: 'small' });
  });
});

describe('WhisperServerProcess lifecycle', () => {
  it('reports a crash after startup with the exit code', async () => {
    const { manager, children, statuses } = harness(() => 'ours');
    await manager.start(options);
    children[0].exit(134);
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(manager.status).toEqual({ state: 'crashed', modelId: 'base', exitCode: 134 });
    expect(statuses.at(-1)?.state).toBe('crashed');
  });

  it('stops its own server without reporting a crash', async () => {
    const { manager, children, statuses } = harness(() => 'ours');
    await manager.start(options);
    await manager.stop();
    expect(children[0].kills).toEqual(['SIGTERM']);
    expect(manager.status).toEqual({ state: 'stopped' });
    expect(statuses.map((s) => s.state)).toEqual(['starting', 'running', 'stopped']);
  });

  it('forces a server that ignores the stop request', async () => {
    const { manager, children } = harness(() => 'ours', { ignoreTerm: true });
    await manager.start(options);
    await manager.stop();
    expect(children[0].kills).toEqual(['SIGTERM', 'SIGKILL']);
  });

  it('does nothing when asked to stop with no server running', async () => {
    const { manager, statuses } = harness(() => 'ours');
    await manager.stop();
    expect(statuses).toEqual([]);
  });

  it('survives an error event after startup', async () => {
    const { manager, children } = harness(() => 'ours');
    await manager.start(options);
    expect(() => children[0].emit('error', new Error('late failure'))).not.toThrow();
  });
});

describe('findFreeLoopbackPort', () => {
  it('returns a usable port number', async () => {
    const port = await findFreeLoopbackPort();
    expect(port).toBeGreaterThan(0);
    expect(port).toBeLessThan(65536);
  });
});
