import type {
  FileExtension,
  FolderCollection,
  Presets,
  ProjectDetectionResult,
} from '../../../src/types';

import { expect } from 'chai';
import * as sinon from 'sinon';

import { CustomsMerger, ManifestReader } from '../../../src/iconsManifest';
import * as enums from '../../../src/types/enums';
import { extensions as extFiles } from '../../fixtures/supportedExtensions';
import { extensions as extFolders } from '../../fixtures/supportedFolders';
import { vsicons } from '../../fixtures/vsicons';

describe('CustomsMerger: toggle presets tests', function () {
  context('ensures that', function () {
    let sandbox: sinon.SinonSandbox;
    let iconsDisabledStub: sinon.SinonStub;

    beforeEach(function () {
      sandbox = sinon.createSandbox();

      iconsDisabledStub = sandbox.stub(ManifestReader, 'iconsDisabled');
      vsicons.presets.foldersAllDefaultIcon = false;
      vsicons.presets.hideFolders = false;
    });

    afterEach(function () {
      vsicons.presets.foldersAllDefaultIcon = false;
      vsicons.presets.hideFolders = false;
      sandbox.restore();
    });

    context(`'Angular' icons can be`, function () {
      const regex = /^ng_.*\D$/;
      it('enabled and disabled', async function () {
        const toggle = async (enable: boolean): Promise<FileExtension[]> => {
          vsicons.presets.angular = enable;
          const mergedCollection = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
          );
          return mergedCollection.files.supported.filter(
            (file: FileExtension) => regex.test(file.icon),
          );
        };

        // Set Angular icons as enabled
        let defs = await toggle(true);

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.false);

        // Set Angular icons as disabled
        defs = await toggle(false);

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.true);
      });

      it(`preserved, if enabled by PAD, when toggling any preset`, async function () {
        const toggle = async (
          enable: boolean,
          padResults: ProjectDetectionResult[],
          affectPresets?: Presets,
        ): Promise<Record<string, FileExtension[]>> => {
          vsicons.presets.jsOfficial = enable;
          const { files } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
            padResults,
            affectPresets,
          );

          return {
            ngDefs: files.supported.filter((file: FileExtension) =>
              regex.test(file.icon),
            ),
            jsDefs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.js.toString(),
            ),
            officialJSDefs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.jsOfficial.toString(),
            ),
          };
        };

        // Angular icons get enabled by PAD
        let icons = await toggle(false, [
          {
            apply: true,
            project: enums.Projects.angular,
            value: true,
          },
        ]);

        icons.jsDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.officialJSDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.ngDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );

        // Angular icons are enabled
        iconsDisabledStub.resolves(false);

        // User toggles to enable JS Official icons
        icons = await toggle(true, undefined, { angular: false } as Presets);

        icons.jsDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.officialJSDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.ngDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );

        // User toggles to disable JS Official icons
        icons = await toggle(false, undefined, { angular: false } as Presets);

        icons.jsDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.officialJSDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.ngDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
      });

      it(`disabled, when no 'Angular' project is detected by PAD`, async function () {
        const defs = (
          await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
            [
              {
                apply: false,
              },
            ],
          )
        ).files.supported.filter((file: FileExtension) =>
          regex.test(file.icon),
        );

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.true);
      });

      it(`enabled, when an 'Angular' project is detected by PAD`, async function () {
        const defs = (
          await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
            [
              {
                apply: true,
                project: enums.Projects.angular,
                value: true,
              },
            ],
          )
        ).files.supported.filter((file: FileExtension) =>
          regex.test(file.icon),
        );

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.false);
      });
    });

    context(`'NestJS' icons can be`, function () {
      const regex = /^nest_.*\D$/;
      it('enabled and disabled', async function () {
        const toggle = async (enable: boolean): Promise<FileExtension[]> => {
          vsicons.presets.nestjs = enable;
          const mergedCollection = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
          );
          return mergedCollection.files.supported.filter(
            (file: FileExtension) => regex.test(file.icon),
          );
        };

        // Set Angular icons as enabled
        let defs = await toggle(true);

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.false);

        // Set Angular icons as disabled
        defs = await toggle(false);

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.true);
      });

      it(`preserved, if enabled by PAD, when toggling any preset`, async function () {
        const toggle = async (
          enable: boolean,
          padResult: ProjectDetectionResult[],
          affectPresets?: Presets,
        ): Promise<Record<string, FileExtension[]>> => {
          vsicons.presets.jsOfficial = enable;
          const { files } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
            padResult,
            affectPresets,
          );

          return {
            ngDefs: files.supported.filter((file: FileExtension) =>
              regex.test(file.icon),
            ),
            jsDefs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.js.toString(),
            ),
            officialJSDefs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.jsOfficial.toString(),
            ),
          };
        };

        // NestJS icons get enabled by PAD
        let icons = await toggle(false, [
          {
            apply: true,
            project: enums.Projects.nestjs,
            value: true,
          },
        ]);

        icons.jsDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.officialJSDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.ngDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );

        // Angular icons are enabled
        iconsDisabledStub.resolves(false);

        // User toggles to enable JS Official icons
        icons = await toggle(true, undefined, { nestjs: false } as Presets);

        icons.jsDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.officialJSDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.ngDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );

        // User toggles to disable JS Official icons
        icons = await toggle(false, undefined, { nestjs: false } as Presets);

        icons.jsDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.officialJSDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.ngDefs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
      });

      it(`disabled, when no 'NestJS' project is detected by PAD`, async function () {
        const defs = (
          await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
            [
              {
                apply: false,
              },
            ],
          )
        ).files.supported.filter((file: FileExtension) =>
          regex.test(file.icon),
        );

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.true);
      });

      it(`enabled, when an 'NestJS' project is detected by PAD`, async function () {
        const defs = (
          await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
            [
              {
                apply: true,
                project: enums.Projects.nestjs,
                value: true,
              },
            ],
          )
        ).files.supported.filter((file: FileExtension) =>
          regex.test(file.icon),
        );

        defs.forEach((def: FileExtension) => expect(def.disabled).to.be.false);
      });
    });

    context(`'Javascript' official icons can be`, function () {
      it('enabled and disabled', async function () {
        const toggle = async (
          enable: boolean,
        ): Promise<Record<string, FileExtension[]>> => {
          vsicons.presets.jsOfficial = enable;
          const { files } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
          );

          return {
            defs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.js.toString(),
            ),
            officialDefs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.jsOfficial.toString(),
            ),
          };
        };

        // Set JS Official icon as enabled
        let icons = await toggle(true);

        icons.defs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.officialDefs.forEach(
          (officialDef: FileExtension) =>
            expect(officialDef.disabled).to.be.false,
        );

        // Set JS Official icon as disabled
        icons = await toggle(false);

        icons.defs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.officialDefs.forEach(
          (officialDef: FileExtension) =>
            expect(officialDef.disabled).to.be.true,
        );
      });
    });

    context(
      `'Typescript', 'Config' and 'Definition' official icons can be`,
      function () {
        it('enabled and disabled', async function () {
          const toggle = async (
            enable: boolean,
          ): Promise<Record<string, FileExtension[]>> => {
            vsicons.presets.tsOfficial = enable;
            const { files } = await CustomsMerger.merge(
              null,
              extFiles,
              null,
              extFolders,
              vsicons.presets,
            );

            return {
              tsDefs: files.supported.filter(
                (file: FileExtension) =>
                  file.icon === enums.IconNames.ts.toString(),
              ),
              officialTsDefs: files.supported.filter(
                (file: FileExtension) =>
                  file.icon === enums.IconNames.tsOfficial.toString(),
              ),
              tsConfig: files.supported.filter(
                (file: FileExtension) =>
                  file.icon === enums.IconNames.tsConfig.toString(),
              ),
              tsConfigOfficial: files.supported.filter(
                (file: FileExtension) =>
                  file.icon === enums.IconNames.tsConfigOfficial.toString(),
              ),
              typesDefs: files.supported.filter(
                (file: FileExtension) =>
                  file.icon === enums.IconNames.tsDef.toString(),
              ),
              officialTypesDefs: files.supported.filter(
                (file: FileExtension) =>
                  file.icon === enums.IconNames.tsDefOfficial.toString(),
              ),
            };
          };

          // Set TS Official icon as enabled
          let icons = await toggle(true);

          icons.tsDefs.forEach(
            (def: FileExtension) => expect(def.disabled).to.be.true,
          );
          icons.officialTsDefs.forEach(
            (officialDef: FileExtension) =>
              expect(officialDef.disabled).to.be.false,
          );

          icons.typesDefs.forEach(
            (def: FileExtension) => expect(def.disabled).to.be.true,
          );
          icons.officialTypesDefs.forEach(
            (officialDef: FileExtension) =>
              expect(officialDef.disabled).to.be.false,
          );

          // Set TS Official icon as disabled
          icons = await toggle(false);

          icons.tsDefs.forEach(
            (def: FileExtension) => expect(def.disabled).to.be.false,
          );
          icons.officialTsDefs.forEach(
            (officialDef: FileExtension) =>
              expect(officialDef.disabled).to.be.true,
          );

          icons.typesDefs.forEach(
            (def: FileExtension) => expect(def.disabled).to.be.false,
          );
          icons.officialTypesDefs.forEach(
            (officialDef: FileExtension) =>
              expect(officialDef.disabled).to.be.true,
          );
        });
      },
    );

    context(`'JSON' official icons can be`, function () {
      it('enabled and disabled', async function () {
        const toggle = async (
          enable: boolean,
        ): Promise<Record<string, FileExtension[]>> => {
          vsicons.presets.jsonOfficial = enable;
          const { files } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
          );

          return {
            defs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.json.toString(),
            ),
            officialDefs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.jsonOfficial.toString(),
            ),
          };
        };

        // Set JSON Official icon as enabled
        let icons = await toggle(true);

        icons.defs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.officialDefs.forEach(
          (officialDef: FileExtension) =>
            expect(officialDef.disabled).to.be.false,
        );

        // Set JSON Official icon as disabled
        icons = await toggle(false);

        icons.defs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.officialDefs.forEach(
          (officialDef: FileExtension) =>
            expect(officialDef.disabled).to.be.true,
        );
      });
    });

    context(`'YAML' official icons can be`, function () {
      it('enabled and disabled', async function () {
        const toggle = async (
          enable: boolean,
        ): Promise<Record<string, FileExtension[]>> => {
          vsicons.presets.yamlOfficial = enable;
          const { files } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
          );

          return {
            defs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.yaml.toString(),
            ),
            officialDefs: files.supported.filter(
              (file: FileExtension) =>
                file.icon === enums.IconNames.yamlOfficial.toString(),
            ),
          };
        };

        // Set YAML Official icon as enabled
        let icons = await toggle(true);

        icons.defs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );
        icons.officialDefs.forEach(
          (officialDef: FileExtension) =>
            expect(officialDef.disabled).to.be.false,
        );

        // Set YAML Official icon as disabled
        icons = await toggle(false);

        icons.defs.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.false,
        );
        icons.officialDefs.forEach(
          (officialDef: FileExtension) =>
            expect(officialDef.disabled).to.be.true,
        );
      });
    });

    context('all specific folders icons can be', function () {
      it('disabled and enabled', async function () {
        const toggle = async (enabled: boolean): Promise<FolderCollection> => {
          vsicons.presets.foldersAllDefaultIcon = enabled;
          const { folders } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
          );
          return folders;
        };

        // Disable icons
        let defs = await toggle(true);
        expect(
          defs.default.folder.disabled,
          'Default folder should not be disabled',
        ).to.be.false;
        expect(
          defs.default.root_folder.disabled,
          'Root folder should not be disabled',
        ).to.be.false;
        defs.supported.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );

        // Enable icons
        defs = await toggle(false);
        expect(defs.default.folder.disabled).to.be.false;
        expect(defs.default.root_folder.disabled).to.be.false;
        expect(
          defs.supported.find((def: { icon: string }) => def.icon === 'aws')
            .disabled,
        ).to.be.false;
        expect(
          defs.supported.find((def: { icon: string }) => def.icon === 'aws2')
            .disabled,
        ).to.be.true;
      });

      it('preserves light folder defaults when toggling folder presets', async function () {
        const toggle = async (
          defaultDisabled: boolean,
          foldersAllDefaultIcon: boolean,
          hideFolders: boolean,
          rootFolderIcon: boolean,
        ): Promise<FolderCollection> => {
          vsicons.presets.foldersAllDefaultIcon = foldersAllDefaultIcon;
          vsicons.presets.hideFolders = hideFolders;
          vsicons.presets.rootFolderIcon = rootFolderIcon;
          const foldersWithLightDefaults: FolderCollection = {
            default: {
              folder: { icon: 'folder', disabled: defaultDisabled },
              folder_light: {
                icon: 'folder_light',
                disabled: defaultDisabled,
              },
              root_folder: { icon: 'root_folder', disabled: defaultDisabled },
              root_folder_light: {
                icon: 'root_folder_light',
                disabled: defaultDisabled,
              },
            },
            supported: extFolders.supported,
          };
          const { folders } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            foldersWithLightDefaults,
            vsicons.presets,
          );
          return folders;
        };

        const expectDefaultDisabled = (
          folders: FolderCollection,
          disabled: boolean,
        ): void => {
          expect(
            folders.default.folder.disabled,
            'Folder should have correct disabled state',
          ).to.equal(disabled);
          expect(
            folders.default.folder_light.disabled,
            'Folder light should have correct disabled state',
          ).to.equal(disabled);
          expect(
            folders.default.root_folder.disabled,
            'Root folder should have correct disabled state',
          ).to.equal(disabled);
          expect(
            folders.default.root_folder_light.disabled,
            'Root folder light should have correct disabled state',
          ).to.equal(disabled);
        };

        expectDefaultDisabled(await toggle(true, false, false, true), true);
        expectDefaultDisabled(await toggle(false, true, false, true), false);
        expectDefaultDisabled(await toggle(false, false, true, true), true);
        expectDefaultDisabled(await toggle(false, true, true, true), true);
      });

      it(`custom folder associations are merged after presets`, async function () {
        vsicons.presets.foldersAllDefaultIcon = true;
        const customFolders = {
          default: {
            folder: { icon: 'folder', format: 'svg', disabled: true },
            root_folder: { icon: 'root_folder', format: 'svg', disabled: true },
          },
          supported: [
            {
              icon: 'aws3',
              extensions: ['aws', '.aws'],
              format: 'svg',
              overrides: 'aws',
            },
          ],
        };
        const { folders } = await CustomsMerger.merge(
          null,
          extFiles,
          customFolders,
          extFolders,
          vsicons.presets,
        );

        expect(folders.default.folder.disabled).to.be.true;
        expect(folders.default.root_folder.disabled).to.be.true;
        expect(
          folders.supported.find((def: FileExtension) => def.icon === 'aws3')
            .disabled,
        ).to.be.undefined;
        folders.supported
          .filter((def: FileExtension) => def.icon !== 'aws3')
          .forEach((def: FileExtension) => expect(def.disabled).to.be.true);
      });
    });

    context('all folder icons can be', function () {
      it('hidden and shown', async function () {
        const toggle = async (enabled: boolean): Promise<FolderCollection> => {
          vsicons.presets.hideFolders = enabled;
          const { folders } = await CustomsMerger.merge(
            null,
            extFiles,
            null,
            extFolders,
            vsicons.presets,
          );
          return folders;
        };

        // Hide icons
        let defs = await toggle(true);
        expect(defs.default.folder.disabled).to.be.true;
        expect(defs.default.root_folder.disabled).to.be.true;
        defs.supported.forEach(
          (def: FileExtension) => expect(def.disabled).to.be.true,
        );

        // Show icons
        defs = await toggle(false);
        expect(defs.default.folder.disabled).to.be.false;
        expect(defs.default.root_folder.disabled).to.be.false;
        expect(
          defs.supported.find((def: { icon: string }) => def.icon === 'aws')
            .disabled,
        ).to.be.false;
        expect(
          defs.supported.find((def: { icon: string }) => def.icon === 'aws2')
            .disabled,
        ).to.be.true;
      });

      it(`custom folder associations are merged after presets`, async function () {
        vsicons.presets.hideFolders = true;
        const customFolders = {
          default: {
            folder: { icon: 'folder', format: 'svg' },
            root_folder: { icon: 'root_folder', format: 'svg' },
          },
          supported: [
            {
              icon: 'aws3',
              extensions: ['aws', '.aws'],
              format: 'svg',
              overrides: 'aws',
            },
          ],
        };
        const { folders } = await CustomsMerger.merge(
          null,
          extFiles,
          customFolders,
          extFolders,
          vsicons.presets,
        );

        expect(folders.default.folder.disabled).to.be.undefined;
        expect(folders.default.root_folder.disabled).to.be.undefined;
        expect(
          folders.supported.find((def: FileExtension) => def.icon === 'aws3')
            .disabled,
        ).to.be.undefined;
        folders.supported
          .filter((def: FileExtension) => def.icon !== 'aws3')
          .forEach((def: FileExtension) => expect(def.disabled).to.be.true);
      });
    });
  });
});
