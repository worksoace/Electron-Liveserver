import * as path from 'node:path';
import type { ElectronEntryResult, PackageJsonInfo } from '../types';
import { fileExists } from './packageJson';

const CANDIDATE_ENTRIES: Array<{
  relativePath: string;
  source: ElectronEntryResult['source'];
}> = [
  { relativePath: '', source: 'package.json main' },
  { relativePath: 'electron/main.js', source: 'electron/main.js' },
  { relativePath: 'main.js', source: 'main.js' },
  { relativePath: 'src/main.js', source: 'src/main.js' },
];

export async function detectElectronEntry(
  workspaceRoot: string,
  pkg?: PackageJsonInfo
): Promise<ElectronEntryResult> {
  if (pkg?.main) {
    const mainPath = path.join(workspaceRoot, pkg.main);
    if (await fileExists(mainPath)) {
      return {
        entryPath: mainPath,
        source: 'package.json main',
      };
    }

    return {
      entryPath: undefined,
      source: 'package.json main',
      warning: `package.json "main" points to "${pkg.main}" but the file was not found.`,
    };
  }

  for (const candidate of CANDIDATE_ENTRIES.slice(1)) {
    const fullPath = path.join(workspaceRoot, candidate.relativePath);
    if (await fileExists(fullPath)) {
      return {
        entryPath: fullPath,
        source: candidate.source,
      };
    }
  }

  // Also check .ts variants
  const tsCandidates: Array<{
    relativePath: string;
    source: ElectronEntryResult['source'];
  }> = [
    { relativePath: 'electron/main.ts', source: 'electron/main.js' },
    { relativePath: 'main.ts', source: 'main.js' },
    { relativePath: 'src/main.ts', source: 'src/main.js' },
  ];

  for (const candidate of tsCandidates) {
    const fullPath = path.join(workspaceRoot, candidate.relativePath);
    if (await fileExists(fullPath)) {
      return {
        entryPath: fullPath,
        source: candidate.source,
      };
    }
  }

  return {
    entryPath: undefined,
    source: 'none',
    warning:
      'Could not detect an Electron entry file. Expected package.json "main", electron/main.js, main.js, or src/main.js.',
  };
}

export function isMainProcessFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const fileName = normalized.split('/').pop() ?? normalized;

  if (/^main\.(js|ts|mjs|cjs)$/.test(fileName)) {
    return true;
  }

  return /\/(electron|src)\/main\.(js|ts|mjs|cjs)$/.test(normalized);
}
