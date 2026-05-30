import * as vscode from 'vscode';
import { ElectronProcessService } from '../services/ElectronProcessService';
import { WatcherService } from '../watchers/FileWatcher';
import { ConfigService } from '../services/ConfigService';
import { OutputService } from '../services/OutputService';
import { StatusBarService } from '../services/StatusBarService';
import type { WatcherEvent } from '../types';
import {
  detectElectronProject,
  resolveWorkspaceFolder,
} from '../utils/workspace';

export class ElectronLiveServerManager implements vscode.Disposable {
  private _activeFolder: vscode.WorkspaceFolder | undefined;

  constructor(
    private readonly configService: ConfigService,
    private readonly outputService: OutputService,
    private readonly statusBarService: StatusBarService,
    private readonly electronService: ElectronProcessService,
    private readonly watcherService: WatcherService
  ) {}

  async start(folder?: vscode.WorkspaceFolder): Promise<void> {
    const workspaceFolder = await resolveWorkspaceFolder(folder);
    if (!workspaceFolder) {
      throw new Error('No workspace folder is open.');
    }

    const config = this.configService.getConfig();
    const projectInfo = await detectElectronProject(workspaceFolder.uri.fsPath);

    if (!projectInfo.isElectronProject) {
      throw new Error(
        'This does not appear to be an Electron project. Install electron or add a main entry file.'
      );
    }

    if (projectInfo.entry.warning) {
      this.outputService.log(`Warning: ${projectInfo.entry.warning}`);
      if (config.showNotifications) {
        void vscode.window.showWarningMessage(projectInfo.entry.warning);
      }
    }

    this._activeFolder = workspaceFolder;
    this.statusBarService.update('running');

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'Electron Live Server',
        cancellable: false,
      },
      async (progress) => {
        progress.report({ message: 'Starting Electron...' });
        await this.electronService.start({
          workspaceRoot: workspaceFolder.uri.fsPath,
          config,
        });
      }
    );

    this._startWatcher(workspaceFolder.uri.fsPath);

    if (config.showNotifications) {
      void vscode.window.showInformationMessage(
        'Electron Live Server started.'
      );
    }
  }

  async stop(): Promise<void> {
    this.watcherService.stop();
    this.statusBarService.update('stopped');
    await this.electronService.stop();
    this._activeFolder = undefined;

    const config = this.configService.getConfig();
    if (config.showNotifications) {
      void vscode.window.showInformationMessage(
        'Electron Live Server stopped.'
      );
    }
  }

  async restart(folder?: vscode.WorkspaceFolder): Promise<void> {
    const workspaceFolder =
      folder ?? this._activeFolder ?? (await resolveWorkspaceFolder());

    if (!workspaceFolder) {
      throw new Error('No workspace folder is open.');
    }

    const config = this.configService.getConfig();
    const wasWatching = this.watcherService.isWatching;

    this.statusBarService.update('restarting');
    this.watcherService.pause();

    try {
      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Electron Live Server',
          cancellable: false,
        },
        async (progress) => {
          progress.report({ message: 'Restarting Electron...' });
          await this.electronService.restart({
            workspaceRoot: workspaceFolder.uri.fsPath,
            config,
            preserveOutput: true,
          });
        }
      );

      this._activeFolder = workspaceFolder;

      if (wasWatching) {
        this._startWatcher(workspaceFolder.uri.fsPath);
      } else {
        this.watcherService.resume();
      }

      this.statusBarService.update('running');

      if (config.showNotifications) {
        void vscode.window.showInformationMessage(
          'Electron Live Server restarted.'
        );
      }
    } catch (error) {
      this.watcherService.resume();
      this.statusBarService.update(
        this.electronService.isRunning ? 'running' : 'stopped'
      );
      throw error;
    }
  }

  openLogs(): void {
    this.outputService.show(false);
  }

  private _startWatcher(workspaceRoot: string): void {
    const config = this.configService.getConfig();

    this.watcherService.start(workspaceRoot, config, (event) =>
      this._handleFileChange(event)
    );
  }

  private async _handleFileChange(event: WatcherEvent): Promise<void> {
    if (!this.electronService.isRunning) {
      this.outputService.log(
        'File changed but Electron is not running — use Start to launch the app.'
      );
      return;
    }

    const config = this.configService.getConfig();
    const relativePath = vscode.workspace.asRelativePath(event.path);
    this.outputService.log(`File changed: ${relativePath}`);

    const needsFullRestart =
      config.reloadStrategy === 'restart' ||
      this.watcherService.isMainProcessChange(event.path);

    if (needsFullRestart) {
      this.outputService.log('Reload strategy: full restart');
      await this.restart(this._activeFolder);
      return;
    }

    this.outputService.log('Reload strategy: BrowserWindow reload');
    const reloaded = await this.electronService.reloadWindows();

    if (!reloaded) {
      this.outputService.log(
        'Window reload failed — falling back to full restart.'
      );
      await this.restart(this._activeFolder);
    } else {
      this.outputService.log('BrowserWindow reloaded successfully.');
    }
  }

  dispose(): void {
    void this.stop();
  }
}
