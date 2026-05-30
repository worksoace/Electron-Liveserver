import type { ElectronLiveServerConfig, PackageJsonInfo } from '../types';
import { getElectronExecutablePath, type ElectronExecutable } from './electronExecutable';
import { tryParseElectronStartScript } from './parseElectronScript';

export type LaunchPlan =
  | {
      mode: 'npm';
      command: string;
      args: string[];
      label: string;
      supportsLiveReload: false;
    }
  | {
      mode: 'electron';
      executable: ElectronExecutable;
      electronArgs: string[];
      label: string;
      supportsLiveReload: true;
    };

export async function resolveLaunchPlan(
  workspaceRoot: string,
  pkg: PackageJsonInfo,
  config: ElectronLiveServerConfig
): Promise<LaunchPlan> {
  const startScript = config.startScript.trim() || 'start';
  const scriptContent = pkg.scripts?.[startScript];

  if (config.useNpmScript && scriptContent) {
    const parsed = tryParseElectronStartScript(scriptContent);

    if (parsed) {
      const executable = await getElectronExecutablePath(
        workspaceRoot,
        config.electronPath
      );

      return {
        mode: 'electron',
        executable,
        electronArgs: parsed.electronArgs,
        label: `electron ${parsed.electronArgs.join(' ')} (from npm run ${startScript})`,
        supportsLiveReload: true,
      };
    }

    return {
      mode: 'npm',
      command: 'npm',
      args: ['run', startScript],
      label: `npm run ${startScript}`,
      supportsLiveReload: false,
    };
  }

  const executable = await getElectronExecutablePath(
    workspaceRoot,
    config.electronPath
  );

  return {
    mode: 'electron',
    executable,
    electronArgs: ['.'],
    label: `${executable.command} ${[...executable.baseArgs, '.', ...config.startupArgs].join(' ')}`,
    supportsLiveReload: true,
  };
}
