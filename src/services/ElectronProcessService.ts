import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import * as http from 'node:http';
import * as path from 'node:path';
import * as vscode from 'vscode';
import type { ElectronLiveServerConfig } from '../types';
import { reloadPagesViaCdp, waitForCdp } from '../utils/cdpReload';
import { resolveLaunchPlan } from '../utils/launchPlan';
import {
  buildDebugPortArgs,
  resolveAppPath,
  sanitizeElectronEnv,
} from '../utils/electronExecutable';
import { fileExists, hasElectronDependency, readPackageJson } from '../utils/packageJson';
import type { OutputService } from './OutputService';

export interface StartOptions {
  workspaceRoot: string;
  config: ElectronLiveServerConfig;
  preserveOutput?: boolean;
}

export class ElectronProcessService implements vscode.Disposable {
  private _process: ChildProcessWithoutNullStreams | undefined;
  private _workspaceRoot: string | undefined;
  private _debugPort: number | undefined;
  private _isStopping = false;
  private _startPromise: Promise<void> | undefined;
  private _cdpReady = false;
  private _supportsLiveReload = false;

  constructor(private readonly output: OutputService) {}

  get isRunning(): boolean {
    return this._process !== undefined && !this._process.killed;
  }

  get workspaceRoot(): string | undefined {
    return this._workspaceRoot;
  }

  get supportsLiveReload(): boolean {
    return this._supportsLiveReload;
  }

  async start(options: StartOptions): Promise<void> {
    if (this._startPromise) {
      return this._startPromise;
    }

    this._startPromise = this._doStart(options).finally(() => {
      this._startPromise = undefined;
    });

    return this._startPromise;
  }

  private async _doStart(options: StartOptions): Promise<void> {
    const { workspaceRoot, config, preserveOutput = false } = options;

    if (this.isRunning) {
      this.output.log('Electron is already running.');
      return;
    }

    if (!(await fileExists(path.join(workspaceRoot, 'package.json')))) {
      throw new Error('No package.json found in the workspace folder.');
    }

    const pkg = await readPackageJson(workspaceRoot);
    if (!pkg) {
      throw new Error('Failed to parse package.json.');
    }

    if (!hasElectronDependency(pkg)) {
      throw new Error(
        'Electron is not installed. Add "electron" to your dependencies or devDependencies.'
      );
    }

    if (!preserveOutput) {
      this.output.clear();
    }

    this._workspaceRoot = workspaceRoot;
    this._cdpReady = false;

    const launchPlan = await resolveLaunchPlan(workspaceRoot, pkg, config);
    this._supportsLiveReload = launchPlan.supportsLiveReload;
    this._debugPort = launchPlan.supportsLiveReload
      ? await this._allocatePort()
      : undefined;

    const env = sanitizeElectronEnv({
      ...process.env,
      ...config.env,
      ELECTRON_LIVE_SERVER: '1',
    });

    if (this._debugPort) {
      env.ELECTRON_LIVE_SERVER_DEBUG_PORT = String(this._debugPort);
    }

    this.output.log(`Starting Electron in ${workspaceRoot}`);
    this.output.log(`Command: ${launchPlan.label}`);

    if (!launchPlan.supportsLiveReload) {
      this.output.log(
        'Complex npm script detected — file changes will use full restart only.'
      );
    } else if (this._debugPort) {
      this.output.log(`Live reload via CDP on port ${this._debugPort}`);
    }

    const spawnOptions = {
      cwd: workspaceRoot,
      env,
      stdio: 'pipe' as const,
    };

    const debugArgs =
      this._debugPort !== undefined ? buildDebugPortArgs(this._debugPort) : [];

    try {
      if (launchPlan.mode === 'npm') {
        this._process = spawn(launchPlan.command, launchPlan.args, {
          ...spawnOptions,
          shell: process.platform === 'win32',
        });
      } else {
        const args = [
          ...launchPlan.executable.baseArgs,
          ...debugArgs,
          ...config.startupArgs,
          ...resolveAppPath(workspaceRoot, launchPlan.electronArgs),
        ];

        this._process = spawn(launchPlan.executable.command, args, {
          ...spawnOptions,
          shell: launchPlan.executable.useShell,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to spawn Electron process: ${message}`);
    }

    this._attachProcessListeners(this._process);
    await this._waitForStartup(this._process, launchPlan.supportsLiveReload);
  }

  private async _waitForStartup(
    proc: ChildProcessWithoutNullStreams,
    waitForCdpReady: boolean
  ): Promise<void> {
    await this._waitForSpawn(proc);

    if (!this.isRunning) {
      throw new Error('Electron process exited before startup completed.');
    }

    if (!waitForCdpReady || !this._debugPort) {
      this.output.log('Electron is running.');
      return;
    }

    this.output.log('Waiting for CDP debugger...');

    const result = await Promise.race([
      waitForCdp(this._debugPort).then((ready) => ({
        type: 'cdp' as const,
        ready,
      })),
      this._waitForUnexpectedExit(proc).then(() => ({
        type: 'exit' as const,
        ready: false,
      })),
    ]);

    if (result.type === 'exit' || !this.isRunning) {
      throw new Error(
        'Electron crashed during startup. Check the output log above for errors.'
      );
    }

    this._cdpReady = result.ready;

    if (this._cdpReady) {
      this.output.log('CDP debugger ready — live reload is active.');
    } else {
      this.output.log(
        'CDP debugger did not respond in time. File changes will fall back to full restart.'
      );
    }
  }

  private _waitForUnexpectedExit(
    proc: ChildProcessWithoutNullStreams
  ): Promise<void> {
    return new Promise((resolve) => {
      if (!this.isRunning) {
        resolve();
        return;
      }

      proc.once('exit', () => resolve());
    });
  }

  private _attachProcessListeners(proc: ChildProcessWithoutNullStreams): void {
    proc.stdout.on('data', (chunk: Buffer) => {
      this.output.logStdout(chunk.toString());
    });

    proc.stderr.on('data', (chunk: Buffer) => {
      this.output.logStderr(chunk.toString());
    });

    proc.on('error', (error) => {
      this.output.log(`Process error: ${error.message}`);
    });

    proc.on('exit', (code, signal) => {
      this._cdpReady = false;

      if (this._isStopping) {
        this.output.log('Electron stopped.');
      } else {
        this.output.log(
          `Electron exited unexpectedly (code: ${code ?? 'null'}, signal: ${signal ?? 'null'}).`
        );
      }
      this._process = undefined;
    });
  }

  private _waitForSpawn(proc: ChildProcessWithoutNullStreams): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (proc.pid) {
        this.output.log('Electron process spawned.');
        resolve();
        return;
      }

      const timeout = setTimeout(() => {
        if (proc.pid) {
          this.output.log('Electron process spawned.');
          resolve();
        } else {
          reject(new Error('Electron failed to start within the expected time.'));
        }
      }, 5000);

      proc.once('spawn', () => {
        clearTimeout(timeout);
        this.output.log('Electron process spawned.');
        resolve();
      });

      proc.once('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
    });
  }

  async stop(): Promise<void> {
    if (!this._process) {
      return;
    }

    this._isStopping = true;
    const proc = this._process;

    return new Promise<void>((resolve) => {
      const forceKillTimeout = setTimeout(() => {
        if (!proc.killed) {
          this._killProcessTree(proc);
        }
        resolve();
      }, 5000);

      proc.once('exit', () => {
        clearTimeout(forceKillTimeout);
        this._process = undefined;
        this._isStopping = false;
        this._cdpReady = false;
        resolve();
      });

      this._killProcessTree(proc);
    });
  }

  async restart(options: StartOptions): Promise<void> {
    await this.stop();
    await this.start({ ...options, preserveOutput: true });
  }

  async reloadWindows(): Promise<boolean> {
    if (!this._debugPort || !this.isRunning || !this._supportsLiveReload) {
      return false;
    }

    if (!this._cdpReady) {
      this._cdpReady = await waitForCdp(this._debugPort, 3000);
    }

    if (!this._cdpReady) {
      return false;
    }

    return reloadPagesViaCdp(this._debugPort);
  }

  private _killProcessTree(proc: ChildProcessWithoutNullStreams): void {
    const pid = proc.pid;
    if (!pid) {
      proc.kill('SIGTERM');
      return;
    }

    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(pid), '/T', '/F'], {
        shell: true,
        stdio: 'ignore',
      });
    } else {
      try {
        process.kill(-pid, 'SIGTERM');
      } catch {
        proc.kill('SIGTERM');
      }
    }
  }

  private _allocatePort(): Promise<number> {
    return new Promise((resolve, reject) => {
      const server = http.createServer();
      server.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') {
          server.close();
          reject(new Error('Failed to allocate debug port.'));
          return;
        }
        const port = address.port;
        server.close(() => resolve(port));
      });
      server.on('error', reject);
    });
  }

  dispose(): void {
    void this.stop();
  }
}
