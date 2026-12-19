import type { ConfigurationTarget } from './vscode';

export const VSCodeConfigurationTarget = {
  Global: 1 as ConfigurationTarget,
  Workspace: 2 as ConfigurationTarget,
  WorkspaceFolder: 3 as ConfigurationTarget,
};

export enum CommandNames {
  activateIcons,
  regenerateIcons,
  restoreIcons,
  resetProjectDetectionDefaults,
  ngPreset,
  nestPreset,
  jsPreset,
  tsPreset,
  reactjsPreset,
  reacttsPreset,
  jsonPreset,
  yamlPreset,
  rootFolderIconPreset,
  foldersAllDefaultIconPreset,
  hideFoldersPreset,
  hideExplorerArrowsPreset,
}

export enum ExtensionStatus {
  activated,
  disabled,
  deactivated,
}

export enum FileFormat {
  svg,
  png,
}

export enum IconNames {
  angular = 'ng',
  nestjs = 'nest',
  js = 'js',
  jsOfficial = 'js_official',
  ts = 'typescript',
  tsOfficial = 'typescript_official',
  reactjs = 'reactjs',
  reactjsOfficial = 'reactjs_official',
  reactts = 'reactts',
  reacttsOfficial = 'reactts_official',
  tsConfig = 'tsconfig',
  tsConfigOfficial = 'tsconfig_official',
  tsDef = 'typescriptdef',
  tsDefOfficial = 'typescriptdef_official',
  json = 'json',
  jsonOfficial = 'json_official',
  yaml = 'yaml',
  yamlOfficial = 'yaml_official',
}

export enum LangResourceKeys {
  newVersion,
  seeReleaseNotes,
  dontShowThis,
  seeReadme,
  welcome,
  activate,
  aboutOfficialApi,
  learnMore,
  reload,
  autoReload,
  disableDetect,
  iconCustomization,
  iconRestore,
  ngPresetEnabled,
  ngPresetDisabled,
  nestPresetEnabled,
  nestPresetDisabled,
  jsPresetEnabled,
  jsPresetDisabled,
  tsPresetEnabled,
  tsPresetDisabled,
  reactjsPresetEnabled,
  reactjsPresetDisabled,
  reacttsPresetEnabled,
  reacttsPresetDisabled,
  jsonPresetEnabled,
  jsonPresetDisabled,
  yamlPresetEnabled,
  yamlPresetDisabled,
  foldersAllDefaultIconPresetEnabled,
  foldersAllDefaultIconPresetDisabled,
  hideFoldersPresetEnabled,
  hideFoldersPresetDisabled,
  rootFolderIconPresetEnabled,
  rootFolderIconPresetDisabled,
  hideExplorerArrowsPresetEnabled,
  hideExplorerArrowsPresetDisabled,
  restart,
  ngDetected,
  nonNgDetected,
  ngDetectedPresetFalse,
  nonNgDetectedPresetTrue,
  nestDetected,
  nonNestDetected,
  nestDetectedPresetFalse,
  nonNestDetectedPresetTrue,
  projectDetectionReset,
  conflictProjectsDetected,
  unsupportedVersion,
}

export enum PresetNames {
  angular,
  nestjs,
  jsOfficial,
  tsOfficial,
  reactjsOfficial,
  reacttsOfficial,
  jsonOfficial,
  yamlOfficial,
  foldersAllDefaultIcon,
  hideFolders,
  rootFolderIcon,
  hideExplorerArrows,
}

export enum ProjectNames {
  ng = 'Angular',
  ngjs = 'AngularJS',
  nest = 'NestJS',
}

export enum Projects {
  angular = 'ng',
  angularjs = 'ngjs',
  nestjs = 'nest',
}
