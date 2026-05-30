import * as vscode from 'vscode';
import type { ElectronProjectInfo } from '../types';
import { detectElectronEntry } from './electronEntry';
import {
  hasBrowserWindowUsage,
  hasElectronDependency,
  readPackageJson,
} from './packageJson';

export async function detectElectronProject(
  workspaceRoot: string
): Promise<ElectronProjectInfo> {
  const pkg = await readPackageJson(workspaceRoot);
  const hasElectronDep = pkg ? hasElectronDependency(pkg) : false;
  const hasMainField = Boolean(pkg?.main);
  const hasBrowserWindow = await hasBrowserWindowUsage(workspaceRoot);
  const entry = await detectElectronEntry(workspaceRoot, pkg);

  const isElectronProject =
    hasElectronDep || hasMainField || hasBrowserWindow || Boolean(entry.entryPath);

  return {
    isElectronProject,
    hasElectronDependency: hasElectronDep,
    hasMainField,
    hasBrowserWindowUsage: hasBrowserWindow,
    entry,
  };
}

export async function resolveWorkspaceFolder(
  folder?: vscode.WorkspaceFolder
): Promise<vscode.WorkspaceFolder | undefined> {
  if (folder) {
    return folder;
  }

  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return undefined;
  }

  if (folders.length === 1) {
    return folders[0];
  }

  const picked = await vscode.window.showWorkspaceFolderPick({
    placeHolder: 'Select a workspace folder for Electron Live Server',
  });

  return picked;
}

export function formatTimestamp(date: Date = new Date()): string {
  return date.toTimeString().slice(0, 8);
}
