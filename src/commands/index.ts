import * as vscode from 'vscode';
import type { ElectronLiveServerManager } from '../services/ElectronLiveServerManager';

export function registerCommands(
  manager: ElectronLiveServerManager
): vscode.Disposable[] {
  return [
    vscode.commands.registerCommand('electronLiveServer.start', async () => {
      try {
        await manager.start();
      } catch (error) {
        showCommandError(error);
      }
    }),

    vscode.commands.registerCommand('electronLiveServer.stop', async () => {
      try {
        await manager.stop();
      } catch (error) {
        showCommandError(error);
      }
    }),

    vscode.commands.registerCommand('electronLiveServer.restart', async () => {
      try {
        await manager.restart();
      } catch (error) {
        showCommandError(error);
      }
    }),

    vscode.commands.registerCommand('electronLiveServer.openLogs', () => {
      manager.openLogs();
    }),
  ];
}

function showCommandError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  void vscode.window.showErrorMessage(`Electron Live Server: ${message}`);
}
