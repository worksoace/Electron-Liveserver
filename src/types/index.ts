export type ServerState = 'stopped' | 'running' | 'restarting';

export type ReloadStrategy = 'restart' | 'reload';

export interface ElectronLiveServerConfig {
  autoStart: boolean;
  reloadStrategy: ReloadStrategy;
  showNotifications: boolean;
  electronPath: string;
  ignorePatterns: string[];
  debounceMs: number;
  startupArgs: string[];
  env: Record<string, string>;
  autoOpenDevTools: boolean;
  autoInstallElectron: boolean;
  useNpmScript: boolean;
  startScript: string;
}

export interface PackageJsonInfo {
  name?: string;
  main?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

export interface ElectronEntryResult {
  entryPath: string | undefined;
  source: 'package.json main' | 'electron/main.js' | 'main.js' | 'src/main.js' | 'none';
  warning?: string;
}

export interface ElectronProjectInfo {
  isElectronProject: boolean;
  hasElectronDependency: boolean;
  hasMainField: boolean;
  hasBrowserWindowUsage: boolean;
  entry: ElectronEntryResult;
}

export interface WatcherEvent {
  type: 'add' | 'change' | 'unlink';
  path: string;
}

/** Placeholder hooks for future advanced features */
export interface AdvancedFeatureHooks {
  hotModuleReload: boolean;
  browserWindowTracking: boolean;
  devToolsAutoOpen: boolean;
  autoInstallElectron: boolean;
  customStartupArgs: string[];
  environmentVariables: Record<string, string>;
}

export const WATCHED_EXTENSIONS = [
  '.html',
  '.css',
  '.js',
  '.ts',
  '.jsx',
  '.tsx',
] as const;

export const DEFAULT_IGNORE_PATTERNS = [
  '**/node_modules/**',
  '**/dist/**',
  '**/build/**',
  '**/.git/**',
] as const;

export const MAIN_PROCESS_PATTERNS = [
  /[/\\]main\.(js|ts|mjs|cjs)$/i,
  /[/\\]electron[/\\].*\.(js|ts|mjs|cjs)$/i,
  /[/\\]src[/\\]main\.(js|ts|mjs|cjs)$/i,
] as const;
