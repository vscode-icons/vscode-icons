import type * as types from '../types';
import type { PackageManifest } from '../types/package';

import { CustomsMerger } from './customsMerger';
import { ManifestBuilder } from './manifestBuilder';
import { extensions as extFiles } from './supportedExtensions';
import { extensions as extFolders } from './supportedFolders';
import packageJson from '../../../package.json';
import { ErrorHandler } from '../common/errorHandler';
import { existsAsync, mkdirAsync, writeFileAsync } from '../common/fsAsync';
import { ConfigManager } from '../configuration/configManager';
import { constants } from '../constants';
import { Utils } from '../utils';

export class IconsGenerator implements types.IconsGeneratorContract {
  private readonly manifest: PackageManifest;
  private affectedPresets: types.Presets;

  constructor(
    private vscodeManager?: types.VSCodeManagerContract,
    private configManager?: types.ConfigManagerContract,
    private notificationManager?: types.NotificationManagerContract,
  ) {
    this.manifest = packageJson as PackageManifest;
    // register event listener for configuration changes
    if (this.vscodeManager) {
      this.vscodeManager.workspace.onDidChangeConfiguration(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        this.didChangeConfigurationListener,
        this,
        this.vscodeManager.context.subscriptions,
      );
    }
  }

  public async generateIconsManifest(
    files?: types.FileCollection,
    folders?: types.FolderCollection,
    projectDetectionResults?: types.ProjectDetectionResult[],
  ): Promise<types.IconManifest> {
    // default icons manifest
    if (!files && !folders) {
      return ManifestBuilder.buildManifest(extFiles, extFolders);
    }

    // customs merged icons manifest
    if (!this.configManager) {
      throw new ReferenceError(`'configManager' not set to an instance`);
    }
    const vsiconsConfig = this.configManager.vsicons;
    const mergedCollection = await CustomsMerger.merge(
      files,
      extFiles,
      folders,
      extFolders,
      vsiconsConfig.presets,
      projectDetectionResults,
      this.affectedPresets,
    );
    const customIconsDirPath =
      await this.getCustomIconFolderPath(vsiconsConfig);
    const manifest = await ManifestBuilder.buildManifest(
      mergedCollection.files,
      mergedCollection.folders,
      customIconsDirPath,
    );

    // apply non icons related config settings
    manifest.vscode.hidesExplorerArrows =
      vsiconsConfig.presets.hideExplorerArrows;

    return manifest;
  }

  public async persist(
    iconsManifest: types.IconManifest,
    updatePackageJson = false,
  ): Promise<void> {
    await this.writeIconsManifestToFile(
      constants.iconsManifest.filename,
      iconsManifest.vscode,
      ConfigManager.sourceDir,
      constants.extension.name,
    );

    if (!constants.environment.production) {
      await this.writeIconsManifestToFile(
        constants.iconsManifest.zedFilename,
        iconsManifest.zed,
        ConfigManager.sourceDir,
        constants.extension.zedName,
      );

      await this.writeIconsManifestToFile(
        constants.iconsManifest.apiFilename,
        iconsManifest.api,
        ConfigManager.sourceDir,
        constants.extension.apiName,
      );
    }

    if (!updatePackageJson) {
      return;
    }
    return this.updatePackageJson();
  }

  private async getCustomIconFolderPath(
    vsiconsConfig: types.VSIcons,
  ): Promise<string> {
    const platforms: types.ProcessPlatform<keyof types.OSMap<string>> = {
      darwin: 'macos',
      linux: 'linux',
      win32: 'windows',
    };
    let customIconFolderPath: string;
    if (typeof vsiconsConfig.customIconFolderPath === 'string') {
      customIconFolderPath = vsiconsConfig.customIconFolderPath;
    } else {
      const platform = process.platform;
      const osName = Object.hasOwn(platforms, platform)
        ? platforms[platform as keyof typeof platforms]
        : undefined;
      customIconFolderPath =
        osName === 'macos'
          ? (vsiconsConfig.customIconFolderPath.macos ??
            vsiconsConfig.customIconFolderPath.osx)
          : osName
            ? vsiconsConfig.customIconFolderPath[osName]
            : undefined;
      if (!customIconFolderPath) {
        const message = `Platform '${platform}' is not supported.`;
        await this.notificationManager?.notifyError(message);
        customIconFolderPath = '';
      }
    }
    const customIconsDirPath =
      await this.configManager.getCustomIconsDirPath(customIconFolderPath);
    return customIconsDirPath;
  }

  private async writeIconsManifestToFile(
    iconsFilename: string,
    iconsManifest: types.IconManifest[keyof types.IconManifest],
    outDir: string,
    extensionName: string,
  ): Promise<void> {
    try {
      const dirExists = await existsAsync(outDir);
      if (!dirExists) {
        await mkdirAsync(outDir, { recursive: true });
      }

      await writeFileAsync(
        Utils.pathUnixJoin(outDir, iconsFilename),
        JSON.stringify(
          iconsManifest,
          null,
          constants.environment.production ? 0 : 2,
        ),
      );

      console.info(
        `[${extensionName}] Icons manifest file successfully generated!`,
      );
    } catch (error: unknown) {
      ErrorHandler.logError(error);
    }
  }

  private async updatePackageJson(): Promise<void> {
    const sourceDirRelativePath = await Utils.getRelativePath(
      ConfigManager.rootDir,
      ConfigManager.sourceDir,
    );

    const entryFilename = constants.environment.production
      ? constants.extension.distEntryFilename
      : '';
    const entryPath = `${sourceDirRelativePath}${entryFilename}`;
    const oldMainPath = this.manifest.main;
    const mainPathChanged = oldMainPath && oldMainPath !== entryPath;

    const uninstallEntryFilename = constants.environment.production
      ? constants.extension.uninstallEntryFilename
      : 'uninstall.js';
    const uninstallEntryPath = `node ./${sourceDirRelativePath}${uninstallEntryFilename}`;
    const oldUninstallScriptPath = this.manifest.scripts['vscode:uninstall'];
    const uninstallScriptPathChanged =
      oldUninstallScriptPath && oldUninstallScriptPath !== uninstallEntryPath;

    const iconsDirRelativePath = `${sourceDirRelativePath}${constants.iconsManifest.filename}`;
    const iconTheme = this.manifest.contributes.iconThemes[0];
    const oldIconsThemesPath = iconTheme.path;
    const iconThemePathChanged =
      oldIconsThemesPath && oldIconsThemesPath !== iconsDirRelativePath;

    if (
      !iconThemePathChanged &&
      !mainPathChanged &&
      !uninstallScriptPathChanged
    ) {
      return;
    }
    const replacer = (rawText: string[]): string[] => {
      // update 'contributes.iconTheme.path'
      let predicate = (line: string): boolean => line.includes('"path"');
      let lineIndex = rawText.findIndex(predicate);
      if (lineIndex > -1) {
        rawText[lineIndex] = rawText[lineIndex].replace(
          oldIconsThemesPath,
          iconsDirRelativePath,
        );
        console.info(
          `[${constants.extension.name}] Icons path in 'package.json' updated`,
        );
      }
      // update 'main'
      predicate = (line: string): boolean => line.includes('"main"');
      lineIndex = rawText.findIndex(predicate);
      if (lineIndex > -1) {
        rawText[lineIndex] = rawText[lineIndex].replace(
          this.manifest.main,
          entryPath,
        );
        console.info(
          `[${constants.extension.name}] Entrypoint in 'package.json' updated`,
        );
      }
      // update 'vscode:uninstall' script
      predicate = (line: string): boolean =>
        line.includes('"vscode:uninstall"');
      lineIndex = rawText.findIndex(predicate);
      if (lineIndex > -1) {
        rawText[lineIndex] = rawText[lineIndex].replace(
          this.manifest.scripts['vscode:uninstall'],
          uninstallEntryPath,
        );
        console.info(
          `[${constants.extension.name}] Script 'vscode:uninstall' in 'package.json' updated`,
        );
      }
      return rawText;
    };
    try {
      await Utils.updateFile(
        Utils.pathUnixJoin(ConfigManager.rootDir, 'package.json'),
        replacer,
      );
    } catch (error: unknown) {
      ErrorHandler.logError(error);
    }
  }

  private didChangeConfigurationListener(
    e: types.VSCodeConfigurationChangeEvent,
  ): void {
    this.affectedPresets = {
      angular: e.affectsConfiguration(constants.vsicons.presets.angular),
      nestjs: e.affectsConfiguration(constants.vsicons.presets.nestjs),
      jsOfficial: e.affectsConfiguration(constants.vsicons.presets.jsOfficial),
      tsOfficial: e.affectsConfiguration(constants.vsicons.presets.tsOfficial),
      reactjsOfficial: e.affectsConfiguration(
        constants.vsicons.presets.reactjsOfficial,
      ),
      reacttsOfficial: e.affectsConfiguration(
        constants.vsicons.presets.reacttsOfficial,
      ),
      jsonOfficial: e.affectsConfiguration(
        constants.vsicons.presets.jsonOfficial,
      ),
      foldersAllDefaultIcon: e.affectsConfiguration(
        constants.vsicons.presets.foldersAllDefaultIcon,
      ),
      hideExplorerArrows: e.affectsConfiguration(
        constants.vsicons.presets.hideExplorerArrows,
      ),
      hideFolders: e.affectsConfiguration(
        constants.vsicons.presets.hideFolders,
      ),
      yamlOfficial: e.affectsConfiguration(
        constants.vsicons.presets.yamlOfficial,
      ),
    };
  }
}
