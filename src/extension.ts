import * as vscode from 'vscode';
import { registerCommands } from './commands';
import { ConfigService } from './services/ConfigService';
import { ElectronLiveServerManager } from './services/ElectronLiveServerManager';
import { ElectronProcessService } from './services/ElectronProcessService';
import { OutputService } from './services/OutputService';
import { StatusBarService } from './services/StatusBarService';
import { WatcherService } from './watchers/FileWatcher';
import { registerQuickPick } from './ui/QuickPickMenu';
import { detectElectronProject } from './utils/workspace';

let manager: ElectronLiveServerManager | undefined;
const disposables: vscode.Disposable[] = [];

export async function activate(
  context: vscode.ExtensionContext
): Promise<void> {
  const configService = new ConfigService();
  const outputService = new OutputService();
  const statusBarService = new StatusBarService();
  const electronService = new ElectronProcessService(outputService);
  const watcherService = new WatcherService(outputService);

  manager = new ElectronLiveServerManager(
    configService,
    outputService,
    statusBarService,
    electronService,
    watcherService
  );

  disposables.push(
    configService,
    outputService,
    statusBarService,
    electronService,
    watcherService,
    manager,
    ...registerCommands(manager),
    registerQuickPick(manager)
  );

  context.subscriptions.push(...disposables);

  outputService.log('Electron Live Server extension activated.');

  await tryAutoStart(configService, manager);
}

export async function deactivate(): Promise<void> {
  if (manager) {
    await manager.stop();
    manager = undefined;
  }

  for (const disposable of disposables.splice(0)) {
    disposable.dispose();
  }
}

async function tryAutoStart(
  configService: ConfigService,
  liveServerManager: ElectronLiveServerManager
): Promise<void> {
  const config = configService.getConfig();
  if (!config.autoStart) {
    return;
  }

  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return;
  }

  for (const folder of folders) {
    const projectInfo = await detectElectronProject(folder.uri.fsPath);
    if (projectInfo.isElectronProject && projectInfo.hasElectronDependency) {
      try {
        await liveServerManager.start(folder);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        void vscode.window.showWarningMessage(
          `Electron Live Server auto-start failed: ${message}`
        );
      }
      return;
    }
  }
}
