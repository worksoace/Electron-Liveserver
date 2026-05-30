import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { PackageJsonInfo } from '../types';

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function readPackageJson(
  workspaceRoot: string
): Promise<PackageJsonInfo | undefined> {
  const packageJsonPath = path.join(workspaceRoot, 'package.json');

  if (!(await fileExists(packageJsonPath))) {
    return undefined;
  }

  try {
    const content = await fs.readFile(packageJsonPath, 'utf-8');
    return JSON.parse(content) as PackageJsonInfo;
  } catch {
    return undefined;
  }
}

export function hasElectronDependency(pkg: PackageJsonInfo): boolean {
  return Boolean(
    pkg.dependencies?.electron || pkg.devDependencies?.electron
  );
}

export async function hasBrowserWindowUsage(
  workspaceRoot: string
): Promise<boolean> {
  const candidates = [
    'main.js',
    'main.ts',
    'electron/main.js',
    'electron/main.ts',
    'src/main.js',
    'src/main.ts',
  ];

  for (const candidate of candidates) {
    const fullPath = path.join(workspaceRoot, candidate);
    if (!(await fileExists(fullPath))) {
      continue;
    }

    try {
      const content = await fs.readFile(fullPath, 'utf-8');
      if (content.includes('BrowserWindow')) {
        return true;
      }
    } catch {
      // ignore read errors
    }
  }

  return false;
}
