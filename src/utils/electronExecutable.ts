import * as path from 'node:path';
import { fileExists } from './packageJson';

export interface ElectronExecutable {
  command: string;
  baseArgs: string[];
  useShell: boolean;
}

function resolveElectronBinary(workspaceRoot: string): string | undefined {
  const electronPkg = path.join(workspaceRoot, 'node_modules', 'electron');

  if (process.platform === 'win32') {
    return path.join(electronPkg, 'dist', 'electron.exe');
  }

  if (process.platform === 'darwin') {
    return path.join(
      electronPkg,
      'dist',
      'Electron.app',
      'Contents',
      'MacOS',
      'Electron'
    );
  }

  return path.join(electronPkg, 'dist', 'electron');
}

/**
 * Resolves the Electron executable, preferring the direct binary over shell wrappers.
 */
export async function getElectronExecutablePath(
  workspaceRoot: string,
  customPath: string
): Promise<ElectronExecutable> {
  if (customPath.trim()) {
    return {
      command: customPath.trim(),
      baseArgs: [],
      useShell: false,
    };
  }

  const binaryPath = resolveElectronBinary(workspaceRoot);
  if (await fileExists(binaryPath)) {
    return {
      command: binaryPath,
      baseArgs: [],
      useShell: false,
    };
  }

  const cliPath = path.join(workspaceRoot, 'node_modules', 'electron', 'cli.js');
  if (await fileExists(cliPath)) {
    return {
      command: process.execPath,
      baseArgs: [cliPath],
      useShell: false,
    };
  }

  const localBin =
    process.platform === 'win32'
      ? path.join(workspaceRoot, 'node_modules', '.bin', 'electron.cmd')
      : path.join(workspaceRoot, 'node_modules', '.bin', 'electron');

  if (await fileExists(localBin)) {
    return {
      command: localBin,
      baseArgs: [],
      useShell: false,
    };
  }

  return {
    command: 'npx',
    baseArgs: ['electron'],
    useShell: process.platform === 'win32',
  };
}

export function buildDebugPortArgs(port: number): string[] {
  // Must use = form — separate args cause Electron to treat the port as the app path.
  return [`--remote-debugging-port=${port}`];
}

export function resolveAppPath(
  workspaceRoot: string,
  electronArgs: string[]
): string[] {
  const absoluteRoot = path.resolve(workspaceRoot);
  return electronArgs.map((arg) => (arg === '.' ? absoluteRoot : arg));
}

/**
 * Removes env vars that break Electron when inherited from VS Code / Node.
 */
export function sanitizeElectronEnv(
  env: NodeJS.ProcessEnv
): NodeJS.ProcessEnv {
  const clean = { ...env };
  delete clean.ELECTRON_RUN_AS_NODE;
  return clean;
}
