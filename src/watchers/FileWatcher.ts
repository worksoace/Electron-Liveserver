import * as path from 'node:path';
import chokidar, { type FSWatcher } from 'chokidar';
import * as vscode from 'vscode';
import type { ElectronLiveServerConfig, WatcherEvent } from '../types';
import { WATCHED_EXTENSIONS } from '../types';
import { debounce } from '../utils/debounce';
import { isMainProcessFile } from '../utils/electronEntry';
import type { OutputService } from '../services/OutputService';

export type FileChangeHandler = (event: WatcherEvent) => void | Promise<void>;

export class WatcherService implements vscode.Disposable {
  private _watcher: FSWatcher | undefined;
  private _saveListener: vscode.Disposable | undefined;
  private _workspaceRoot: string | undefined;
  private _debouncedHandler: ((event: WatcherEvent) => void) | undefined;
  private _onChangeHandler: FileChangeHandler | undefined;
  private _isPaused = false;

  constructor(private readonly output: OutputService) {}

  get isWatching(): boolean {
    return this._watcher !== undefined;
  }

  start(
    workspaceRoot: string,
    config: ElectronLiveServerConfig,
    onChange: FileChangeHandler
  ): void {
    this.stop();

    this._workspaceRoot = workspaceRoot;
    this._onChangeHandler = onChange;

    const watchGlobs = WATCHED_EXTENSIONS.map((ext) =>
      path.join(workspaceRoot, `**/*${ext}`).replace(/\\/g, '/')
    );

    this._debouncedHandler = debounce((event: WatcherEvent) => {
      if (this._isPaused || !this._onChangeHandler) {
        return;
      }
      void this._onChangeHandler(event);
    }, config.debounceMs);

    this._watcher = chokidar.watch(watchGlobs, {
      ignored: config.ignorePatterns,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 50,
      },
      persistent: true,
      usePolling: process.platform === 'win32',
      interval: 100,
    });

    const handleEvent = (type: WatcherEvent['type'], filePath: string): void => {
      if (!this._shouldWatch(filePath)) {
        return;
      }

      const relativePath = path.relative(workspaceRoot, filePath);
      this.output.logWatcher(`File ${type}: ${relativePath}`);
      this._debouncedHandler?.({ type, path: filePath });
    };

    this._watcher
      .on('add', (filePath) => handleEvent('add', filePath))
      .on('change', (filePath) => handleEvent('change', filePath))
      .on('unlink', (filePath) => handleEvent('unlink', filePath))
      .on('error', (error) => {
        this.output.logWatcher(`Watcher error: ${error.message}`);
      });

    // Reload immediately when the user saves in VS Code (more reliable than fs watch alone)
    this._saveListener = vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.uri.scheme !== 'file') {
        return;
      }

      const filePath = document.uri.fsPath;
      if (!filePath.startsWith(workspaceRoot)) {
        return;
      }

      handleEvent('change', filePath);
    });

    this.output.logWatcher(
      `Watching ${WATCHED_EXTENSIONS.join(', ')} files in ${workspaceRoot}`
    );
    this.output.logWatcher('Save listener active — reload triggers on Ctrl+S.');
  }

  pause(): void {
    this._isPaused = true;
  }

  resume(): void {
    this._isPaused = false;
  }

  stop(): void {
    if (this._watcher) {
      void this._watcher.close();
      this._watcher = undefined;
      this.output.logWatcher('File watcher stopped.');
    }

    this._saveListener?.dispose();
    this._saveListener = undefined;
    this._debouncedHandler = undefined;
    this._onChangeHandler = undefined;
    this._workspaceRoot = undefined;
    this._isPaused = false;
  }

  isMainProcessChange(filePath: string): boolean {
    return isMainProcessFile(filePath);
  }

  private _shouldWatch(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    return WATCHED_EXTENSIONS.includes(ext as (typeof WATCHED_EXTENSIONS)[number]);
  }

  dispose(): void {
    this.stop();
  }
}
