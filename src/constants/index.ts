import type { PackageManifest } from '../types/package';

import manifest from '../../package.json';

export const constants = {
  environment: { production: false },
  extension: {
    name: 'vscode-icons',
    apiName: 'vscode-icons-api',
    zedName: 'vscode-icons-zed',
    settingsFilename: 'vsicons.settings.json',
    version: (manifest as PackageManifest).version,
    customIconFolderName: 'vsicons-custom-icons',
    distEntryFilename: 'vscode-icons.bundle.js',
    distEntryFilenameWeb: 'vscode-icons.web.bundle.js',
    uninstallEntryFilename: 'uninstall.bundle.js',
    outDirName: 'out',
    distDirName: 'dist',
    srcDirName: 'src',
    iconsDirName: 'icons',
  },
  vscode: {
    iconThemeSetting: 'workbench.iconTheme',
    reloadWindowActionSetting: 'workbench.action.reloadWindow',
    settingsFilename: 'settings.json',
  },
  vsicons: {
    name: 'vsicons',
    associations: {
      name: 'associations',
      fullname: 'vsicons.associations',
      filesSetting: 'vsicons.associations.files',
      foldersSetting: 'vsicons.associations.folders',
      defaultFileSetting: 'vsicons.associations.fileDefault.file',
    },
    dontShowConfigManuallyChangedMessageSetting:
      'vsicons.dontShowConfigManuallyChangedMessage',
    dontShowNewVersionMessageSetting: 'vsicons.dontShowNewVersionMessage',
    presets: {
      name: 'presets',
      fullname: 'vsicons.presets',
      angular: 'vsicons.presets.angular',
      nestjs: 'vsicons.presets.nestjs',
      jsOfficial: 'vsicons.presets.jsOfficial',
      tsOfficial: 'vsicons.presets.tsOfficial',
      reactjsOfficial: 'vsicons.presets.reactjsOfficial',
      reacttsOfficial: 'vsicons.presets.reacttsOfficial',
      jsonOfficial: 'vsicons.presets.jsonOfficial',
      yamlOfficial: 'vsicons.presets.yamlOfficial',
      rootFolderIcon: 'vsicons.presets.rootFolderIcon',
      foldersAllDefaultIcon: 'vsicons.presets.foldersAllDefaultIcon',
      hideFolders: 'vsicons.presets.hideFolders',
      hideExplorerArrows: 'vsicons.presets.hideExplorerArrows',
    },
    projectDetectionAutoReloadSetting: 'vsicons.projectDetection.autoReload',
    projectDetectionDisableDetectSetting:
      'vsicons.projectDetection.disableDetect',
  },
  urlReleaseNote: 'https://github.com/vscode-icons/vscode-icons/releases',
  urlReadme:
    'https://github.com/vscode-icons/vscode-icons/blob/master/README.md',
  urlOfficialApi:
    'https://code.visualstudio.com/docs/getstarted/themes#_selecting-the-file-icon-theme',
  iconsManifest: {
    apiFilename: 'vsicons-icon-api.json',
    filename: 'vsicons-icon-theme.json',
    zedFilename: 'vsicons-icon-theme-zed.json',
    iconSuffix: '',
    fileTypePrefix: 'file_type_',
    fileTypeLightPrefix: 'file_type_light_',
    folderTypePrefix: 'folder_type_',
    folderTypeLightPrefix: 'folder_type_light_',
    defaultPrefix: 'default_',
    definitionFilePrefix: '_f_',
    definitionFileLightPrefix: '_f_light_',
    definitionFolderPrefix: '_fd_',
    definitionFolderLightPrefix: '_fd_light_',
  },
  zed: {
    dark_themes: {
      dark: 0,
      official: 1,
      angular: 2,
      nest: 3,
    },
    light_themes: {
      light: 4,
      official: 5,
      angular: 6,
      nest: 7,
    },
  },
};
