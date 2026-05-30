import * as vscode from 'vscode';
import type { ElectronLiveServerManager } from '../services/ElectronLiveServerManager';

interface QuickPickAction {
  label: string;
  description?: string;
  action: () => void | Promise<void>;
}

export function registerQuickPick(
  manager: ElectronLiveServerManager
): vscode.Disposable {
  return vscode.commands.registerCommand(
    'electronLiveServer.showQuickPick',
    async () => {
      const actions: QuickPickAction[] = [
        {
          label: '$(play) Start',
          description: 'Start Electron with live reload',
          action: () => manager.start(),
        },
        {
          label: '$(debug-stop) Stop',
          description: 'Stop Electron and file watcher',
          action: () => manager.stop(),
        },
        {
          label: '$(debug-restart) Restart',
          description: 'Restart Electron process',
          action: () => manager.restart(),
        },
        {
          label: '$(output) Open Logs',
          description: 'Show the Electron Live Server output channel',
          action: () => manager.openLogs(),
        },
      ];

      const picked = await vscode.window.showQuickPick(actions, {
        placeHolder: 'Electron Live Server',
        matchOnDescription: true,
      });

      if (!picked) {
        return;
      }

      try {
        await picked.action();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        void vscode.window.showErrorMessage(
          `Electron Live Server: ${message}`
        );
      }
    }
  );
}
