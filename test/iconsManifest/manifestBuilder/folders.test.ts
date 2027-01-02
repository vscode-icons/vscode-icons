import type {
  FileCollection,
  FolderExtension,
  IconAssociation,
} from '../../../src/types';

import { expect } from 'chai';
import * as sinon from 'sinon';

import * as fsAsync from '../../../src/common/fsAsync';
import { constants } from '../../../src/constants';
import { ManifestBuilder } from '../../../src/iconsManifest';
import * as enums from '../../../src/types/enums';
import { Utils } from '../../../src/utils';
import { extensions as fixtFolders } from '../../fixtures/supportedFolders';

describe('ManifestBuilder: folders icons test', function () {
  context('ensures that', function () {
    let sandbox: sinon.SinonSandbox;
    let pathUnixJoinStub: sinon.SinonStub;
    let emptyFileCollection: FileCollection;
    let fileFormatToStringStub: sinon.SinonStub;

    const iconsDirRelativeBasePath = '../../path/to/icons/dir';

    beforeEach(function () {
      sandbox = sinon.createSandbox();

      fileFormatToStringStub = sandbox
        .stub(Utils, 'fileFormatToString')
        .returns('.svg');

      sandbox.stub(Utils, 'getRelativePath').resolves(iconsDirRelativeBasePath);
      pathUnixJoinStub = sandbox
        .stub(Utils, 'pathUnixJoin')
        .callsFake((fpath: string, file: string) => `${fpath}/${file}`);

      emptyFileCollection = {
        default: { file: { icon: 'file', format: 'svg' } },
        supported: [],
      };
      sandbox.stub(constants.environment, 'production').value(false);
    });

    afterEach(function () {
      sandbox.restore();
    });

    it('uses a supported folder format when provided', async function () {
      const folders = structuredClone(fixtFolders);
      const folder = folders.supported.find(({ icon }) => icon === 'api');

      folder.format = enums.FileFormat.png;
      fileFormatToStringStub.withArgs(enums.FileFormat.png).returns('.png');

      const manifest = await ManifestBuilder.buildManifest(
        emptyFileCollection,
        folders,
      );
      const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
      const icon = manifest.vscode.iconDefinitions[
        definition
      ] as IconAssociation;

      expect(fileFormatToStringStub.calledWith(enums.FileFormat.png)).to.be
        .true;
      expect(icon.iconPath).to.equal(
        `${iconsDirRelativeBasePath}/${constants.iconsManifest.folderTypePrefix}${folder.icon}${constants.iconsManifest.iconSuffix}.png`,
      );
    });

    it('creates a definition without mappings when extensions are undefined', async function () {
      const folders = structuredClone(fixtFolders);
      const folder = folders.supported.find(({ icon }) => icon === 'api');
      folders.supported = [folder];
      folder.extensions = undefined;

      const manifest = await ManifestBuilder.buildManifest(
        emptyFileCollection,
        folders,
      );
      const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

      expect(manifest.vscode.iconDefinitions[definition]).to.exist;
      expect(manifest.vscode.folderNames).to.be.empty;
      expect(manifest.vscode.folderNamesExpanded).to.be.empty;
    });

    context('production', function () {
      it('builds only the VS Code manifest', async function () {
        const devManifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        sandbox.stub(constants.environment, 'production').value(true);

        const prodManifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(prodManifest.vscode).to.deep.equal(devManifest.vscode);
        expect(prodManifest.api.files.extensions).to.be.empty;
        expect(prodManifest.api.files.filenames).to.be.empty;
        expect(prodManifest.api.files._default).to.equal('');
        expect(prodManifest.api.folders._default.closed).to.equal('');
        expect(prodManifest.api.folders._default.opened).to.equal('');
        expect(prodManifest.api.folders).to.not.have.property('root');
        expect(prodManifest.api.light.files._default).to.equal('');
        expect(prodManifest.api.light.folders._default.closed).to.equal('');
        expect(prodManifest.api.light.folders._default.opened).to.equal('');
        expect(prodManifest.api.light.folders).to.not.have.property('root');
        for (const theme of prodManifest.zed.themes) {
          expect(theme.directory_icons.collapsed).to.equal('');
          expect(theme.directory_icons.expanded).to.equal('');
        }
      });
    });

    context('API schema', function () {
      it('maps default and named folders to closed and opened icon paths', async function () {
        sandbox.stub(constants.environment, 'production').value(false);

        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.api.folders._default.closed).to.equal(
          `${iconsDirRelativeBasePath}/${constants.iconsManifest.defaultPrefix}folder.svg`,
        );
        expect(manifest.api.folders._default.opened).to.equal(
          `${iconsDirRelativeBasePath}/${constants.iconsManifest.defaultPrefix}folder_opened.svg`,
        );
        expect(manifest.api.folders.api.closed).to.equal(
          `${iconsDirRelativeBasePath}/${constants.iconsManifest.folderTypePrefix}api.svg`,
        );
        expect(manifest.api.folders.api.opened).to.equal(
          `${iconsDirRelativeBasePath}/${constants.iconsManifest.folderTypePrefix}api_opened.svg`,
        );
        expect(manifest.api.light.folders.fonts.closed).to.equal(
          `${iconsDirRelativeBasePath}/${constants.iconsManifest.folderTypeLightPrefix}fonts.svg`,
        );
        expect(manifest.api.light.folders.fonts.opened).to.equal(
          `${iconsDirRelativeBasePath}/${constants.iconsManifest.folderTypeLightPrefix}fonts_opened.svg`,
        );
      });
    });

    context('Zed theme', function () {
      it('includes collapsed and expanded icons for every directory', async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        manifest.zed.themes.forEach(
          ({ directory_icons, named_directory_icons }) => {
            expect(directory_icons.collapsed).not.to.be.empty;
            expect(directory_icons.expanded).not.to.be.empty;

            Object.values(named_directory_icons).forEach(
              ({ collapsed, expanded }) => {
                expect(collapsed).not.to.be.empty;
                expect(expanded).not.to.be.empty;
              },
            );
          },
        );
      });
    });

    context(`if a default 'light' icon is NOT defined`, function () {
      context('and useBundledIcon is enabled', function () {
        it(`the 'default' folder icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.folderTypePrefix}${
            fixtFolders.default.folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.folder.format,
          )}`;

          const folders = structuredClone(fixtFolders);

          folders.default.folder.useBundledIcon = true;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            folders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
            `${iconsDirRelativeBasePath}/${filename}`,
          );
        });

        it(`the 'default' open folder icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.folderTypePrefix}${
            fixtFolders.default.folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.folder.format)}`;

          const folders = structuredClone(fixtFolders);

          folders.default.folder.useBundledIcon = true;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            folders,
          );

          expect(
            manifest.vscode.iconDefinitions._folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'default' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).not.to.be
            .empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.folder.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
            `${iconsDirRelativeBasePath}/${filename}`,
          );
        });
      });

      context(`the 'default' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder_open.iconPath).not.to
            .be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.folder.format)}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      it(`the 'default' 'light' folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._folder_light.iconPath).to.be
          .empty;
      });

      it(`the 'default' 'light' open folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._folder_light_open.iconPath).to
          .be.empty;
      });

      context(`the 'root' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._root_folder.iconPath).not.to
            .be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.root_folder.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'root' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._root_folder_open.iconPath).not
            .to.be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.root_folder.format)}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      it(`the 'root' 'light' folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._root_folder_light.iconPath).to
          .be.empty;
      });

      it(`the 'root' 'light' open folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._root_folder_light_open.iconPath)
          .to.be.empty;
      });

      context(`when the default folder is disabled`, function () {
        it(`folder mapping references in vscode schema are empty`, async function () {
          const folders = structuredClone(fixtFolders);
          const disabled = true;
          folders.default.folder.disabled = disabled;
          folders.default.root_folder.disabled = disabled;
          folders.supported.forEach(folder => (folder.disabled = disabled));

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            folders,
          );

          expect(manifest.vscode.folder).to.be.empty;
          expect(manifest.vscode.folderExpanded).to.be.empty;
          expect(manifest.vscode.rootFolder).to.be.empty;
          expect(manifest.vscode.rootFolderExpanded).to.be.empty;
          expect(manifest.vscode.folderNames).to.be.empty;
          expect(manifest.vscode.folderNamesExpanded).to.be.empty;
          expect(manifest.vscode.light.folder).to.be.empty;
          expect(manifest.vscode.light.folderExpanded).to.be.empty;
          expect(manifest.vscode.light.rootFolder).to.be.empty;
          expect(manifest.vscode.light.rootFolderExpanded).to.be.empty;
          expect(manifest.vscode.light.folderNames).to.be.empty;
          expect(manifest.vscode.light.folderNamesExpanded).to.be.empty;
        });
      });

      context('each supported', function () {
        context('folder', function () {
          it('has a definition', async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                expect(manifest.vscode.iconDefinitions[definition]).to.exist;
              });
          });

          it(`has an 'open' definition`, async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );

            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                expect(manifest.vscode.iconDefinitions[definition]).to.exist;
              });
          });

          it('has an icon path', async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                const def = manifest.vscode.iconDefinitions[
                  definition
                ] as IconAssociation;

                expect(def.iconPath).not.to.be.empty;
              });
          });

          it(`has an 'opened' icon path`, async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                const def = manifest.vscode.iconDefinitions[
                  definition
                ] as IconAssociation;

                expect(def.iconPath).not.to.be.empty;
              });
          });

          context('icon path has the correct structure', function () {
            it(`for closed folder`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter((folder: FolderExtension) => !folder.disabled)
                .forEach((folder: FolderExtension) => {
                  const filename = `${
                    constants.iconsManifest.folderTypePrefix
                  }${folder.icon}${
                    constants.iconsManifest.iconSuffix
                  }${Utils.fileFormatToString(folder.format)}`;

                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).to.equal(
                    `${iconsDirRelativeBasePath}/${filename}`,
                  );
                });
            });

            it(`for opened folder`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter((folder: FolderExtension) => !folder.disabled)
                .forEach((folder: FolderExtension) => {
                  const filename = `${
                    constants.iconsManifest.folderTypePrefix
                  }${folder.icon}_opened${
                    constants.iconsManifest.iconSuffix
                  }${Utils.fileFormatToString(folder.format)}`;

                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).to.equal(
                    `${iconsDirRelativeBasePath}/${filename}`,
                  );
                });
            });
          });

          context('that has NOT a light theme version', function () {
            it('has a definition', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it(`has an 'open' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it('has an icon path', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            it(`has an 'opened' icon path`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            context('icon path has the correct structure', function () {
              it(`for closed folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypePrefix
                    }${folder.icon}${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });

              it(`for opened folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypePrefix
                    }${folder.icon}_opened${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });
            });
          });

          context('that has a light theme version', function () {
            it(`has a 'light' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it(`has a 'light' 'open' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it('has an icon path', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            it(`has an 'opened' icon path`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            context('icon path has the correct structure', function () {
              it(`for closed folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypeLightPrefix
                    }${folder.icon}${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });

              it(`for opened folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypeLightPrefix
                    }${folder.icon}_opened${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });
            });
          });

          context('for a dark color theme', function () {
            context('and has NOT a light theme version', function () {
              it(`has a 'folderNames' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(manifest.vscode.folderNames[extension]).to.equal(
                        definition,
                      ),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });

            context('and has a light theme version', function () {
              it(`has a 'folderNames' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(manifest.vscode.folderNames[extension]).to.equal(
                        definition,
                      ),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });
          });

          context('for a light color theme', function () {
            context('and has NOT a light theme version', function () {
              it(`has a 'folderNames' extension referencing its 'dark' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNames[extension],
                      ).to.equal(definition),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its 'dark' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });

            context('and has a light theme version', function () {
              it(`has a 'folderNames' extension referencing its 'light' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNames[extension],
                      ).to.equal(definition),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its 'light' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });
          });
        });
      });
    });

    context(`if a default 'light' icon is defined`, function () {
      beforeEach(function () {
        fixtFolders.default.folder_light = {
          icon: 'folder_light',
          format: 'svg',
        };
      });

      afterEach(function () {
        fixtFolders.default.folder_light = undefined;
      });

      context('and useBundledIcon is enabled', function () {
        it(`the 'default' folder icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.folderTypePrefix}${
            fixtFolders.default.folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.folder.format,
          )}`;

          const folders = structuredClone(fixtFolders);

          folders.default.folder.useBundledIcon = true;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            folders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
            `${iconsDirRelativeBasePath}/${filename}`,
          );
        });

        it(`the 'default' open folder icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.folderTypePrefix}${
            fixtFolders.default.folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.folder.format)}`;

          const folders = structuredClone(fixtFolders);

          folders.default.folder.useBundledIcon = true;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            folders,
          );

          expect(
            manifest.vscode.iconDefinitions._folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'default' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).not.to.be
            .empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.folder.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
            `${iconsDirRelativeBasePath}/${filename}`,
          );
        });
      });

      context(`the 'default' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder_open.iconPath).not.to
            .be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.folder.format)}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'default' 'light' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder_light.iconPath).not.to
            .be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder_light.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.folder_light.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._folder_light.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'default' 'light' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder_light_open.iconPath)
            .not.to.be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder_light.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(
            fixtFolders.default.folder_light.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._folder_light_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'root' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._root_folder.iconPath).not.to
            .be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.root_folder.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'root' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._root_folder_open.iconPath).not
            .to.be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.root_folder.format)}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      it(`the 'root' 'light' folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._root_folder_light.iconPath).to
          .be.empty;
      });

      it(`the 'root' 'light' open folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._root_folder_light_open.iconPath)
          .to.be.empty;
      });

      context('each supported', function () {
        context('folder', function () {
          it('has a definition', async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                expect(manifest.vscode.iconDefinitions[definition]).to.exist;
              });
          });

          it(`has an 'open' definition`, async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );

            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                expect(manifest.vscode.iconDefinitions[definition]).to.exist;
              });
          });

          it('has an icon path', async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                const def = manifest.vscode.iconDefinitions[
                  definition
                ] as IconAssociation;

                expect(def.iconPath).not.to.be.empty;
              });
          });

          it(`has an 'opened' icon path`, async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                const def = manifest.vscode.iconDefinitions[
                  definition
                ] as IconAssociation;

                expect(def.iconPath).not.to.be.empty;
              });
          });

          context('icon path has the correct structure', function () {
            it(`for closed folder`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter((folder: FolderExtension) => !folder.disabled)
                .forEach((folder: FolderExtension) => {
                  const filename = `${
                    constants.iconsManifest.folderTypePrefix
                  }${folder.icon}${
                    constants.iconsManifest.iconSuffix
                  }${Utils.fileFormatToString(folder.format)}`;

                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).to.equal(
                    `${iconsDirRelativeBasePath}/${filename}`,
                  );
                });
            });

            it(`for opened folder`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter((folder: FolderExtension) => !folder.disabled)
                .forEach((folder: FolderExtension) => {
                  const filename = `${
                    constants.iconsManifest.folderTypePrefix
                  }${folder.icon}_opened${
                    constants.iconsManifest.iconSuffix
                  }${Utils.fileFormatToString(folder.format)}`;

                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).to.equal(
                    `${iconsDirRelativeBasePath}/${filename}`,
                  );
                });
            });
          });

          context('that has NOT a light theme version', function () {
            it('has a definition', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it(`has an 'open' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it('has an icon path', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            it(`has an 'opened' icon path`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            context('icon path has the correct structure', function () {
              it(`for closed folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypePrefix
                    }${folder.icon}${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });

              it(`for opened folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypePrefix
                    }${folder.icon}_opened${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });
            });
          });

          context('that has a light theme version', function () {
            it(`has a 'light' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it(`has a 'light' 'open' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it('has an icon path', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            it(`has an 'opened' icon path`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            context('icon path has the correct structure', function () {
              it(`for closed folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypeLightPrefix
                    }${folder.icon}${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });

              it(`for opened folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypeLightPrefix
                    }${folder.icon}_opened${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });
            });
          });

          context('for a dark color theme', function () {
            context('and has NOT a light theme version', function () {
              it(`has a 'folderNames' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(manifest.vscode.folderNames[extension]).to.equal(
                        definition,
                      ),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });

            context('and has a light theme version', function () {
              it(`has a 'folderNames' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(manifest.vscode.folderNames[extension]).to.equal(
                        definition,
                      ),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });
          });

          context('for a light color theme', function () {
            context('and has NOT a light theme version', function () {
              it(`has a 'folderNames' extension referencing its 'dark' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNames[extension],
                      ).to.equal(definition),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its 'dark' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });

            context('and has a light theme version', function () {
              it(`has a 'folderNames' extension referencing its 'light' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNames[extension],
                      ).to.equal(definition),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its 'light' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });
          });
        });
      });
    });

    context(`if a default 'root' 'light' icon is defined`, function () {
      beforeEach(function () {
        fixtFolders.default.root_folder_light = {
          icon: 'root_file_light',
          format: 'svg',
        };
      });

      afterEach(function () {
        fixtFolders.default.root_folder_light = undefined;
      });

      context(`the 'default' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).not.to.be
            .empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.folder.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
            `${iconsDirRelativeBasePath}/${filename}`,
          );
        });
      });

      context(`the 'default' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._folder_open.iconPath).not.to
            .be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.folder.format)}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      it(`the 'default' 'light' folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._folder_light.iconPath).to.be
          .empty;
      });

      it(`the 'default' 'light' open folder has NOT an icon path`, async function () {
        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
        );

        expect(manifest.vscode.iconDefinitions._folder_light_open.iconPath).to
          .be.empty;
      });

      context(`the 'root' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._root_folder.iconPath).not.to
            .be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.root_folder.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'root' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._root_folder_open.iconPath).not
            .to.be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(fixtFolders.default.root_folder.format)}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'root' 'light' folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(manifest.vscode.iconDefinitions._root_folder_light.iconPath)
            .not.to.be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder_light.icon
          }${constants.iconsManifest.iconSuffix}${Utils.fileFormatToString(
            fixtFolders.default.root_folder_light.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder_light.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context(`the 'root' 'light' open folder`, function () {
        it(`has an icon path`, async function () {
          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder_light_open.iconPath,
          ).not.to.be.empty;
        });

        it(`icon path has the correct structure`, async function () {
          const filename = `${constants.iconsManifest.defaultPrefix}${
            fixtFolders.default.root_folder_light.icon
          }_opened${
            constants.iconsManifest.iconSuffix
          }${Utils.fileFormatToString(
            fixtFolders.default.root_folder_light.format,
          )}`;

          const manifest = await ManifestBuilder.buildManifest(
            emptyFileCollection,
            fixtFolders,
          );

          expect(
            manifest.vscode.iconDefinitions._root_folder_light_open.iconPath,
          ).to.equal(`${iconsDirRelativeBasePath}/${filename}`);
        });
      });

      context('each supported', function () {
        context('folder', function () {
          it('has a definition', async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                expect(manifest.vscode.iconDefinitions[definition]).to.exist;
              });
          });

          it(`has an 'open' definition`, async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );

            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                expect(manifest.vscode.iconDefinitions[definition]).to.exist;
              });
          });

          it('has an icon path', async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                const def = manifest.vscode.iconDefinitions[
                  definition
                ] as IconAssociation;

                expect(def.iconPath).not.to.be.empty;
              });
          });

          it(`has an 'opened' icon path`, async function () {
            const manifest = await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
            );
            fixtFolders.supported
              .filter((folder: FolderExtension) => !folder.disabled)
              .forEach((folder: FolderExtension) => {
                const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                const def = manifest.vscode.iconDefinitions[
                  definition
                ] as IconAssociation;

                expect(def.iconPath).not.to.be.empty;
              });
          });

          context('icon path has the correct structure', function () {
            it(`for closed folder`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter((folder: FolderExtension) => !folder.disabled)
                .forEach((folder: FolderExtension) => {
                  const filename = `${
                    constants.iconsManifest.folderTypePrefix
                  }${folder.icon}${
                    constants.iconsManifest.iconSuffix
                  }${Utils.fileFormatToString(folder.format)}`;

                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).to.equal(
                    `${iconsDirRelativeBasePath}/${filename}`,
                  );
                });
            });

            it(`for opened folder`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter((folder: FolderExtension) => !folder.disabled)
                .forEach((folder: FolderExtension) => {
                  const filename = `${
                    constants.iconsManifest.folderTypePrefix
                  }${folder.icon}_opened${
                    constants.iconsManifest.iconSuffix
                  }${Utils.fileFormatToString(folder.format)}`;

                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).to.equal(
                    `${iconsDirRelativeBasePath}/${filename}`,
                  );
                });
            });
          });

          context('that has NOT a light theme version', function () {
            it('has a definition', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it(`has an 'open' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );

              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it('has an icon path', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            it(`has an 'opened' icon path`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) =>
                    !folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            context('icon path has the correct structure', function () {
              it(`for closed folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypePrefix
                    }${folder.icon}${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });

              it(`for opened folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypePrefix
                    }${folder.icon}_opened${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });
            });
          });

          context('that has a light theme version', function () {
            it(`has a 'light' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it(`has a 'light' 'open' definition`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;

                  expect(manifest.vscode.iconDefinitions[definition]).to.exist;
                });
            });

            it('has an icon path', async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            it(`has an 'opened' icon path`, async function () {
              const manifest = await ManifestBuilder.buildManifest(
                emptyFileCollection,
                fixtFolders,
              );
              fixtFolders.supported
                .filter(
                  (folder: FolderExtension) => folder.light && !folder.disabled,
                )
                .forEach((folder: FolderExtension) => {
                  const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;
                  const def = manifest.vscode.iconDefinitions[
                    definition
                  ] as IconAssociation;

                  expect(def.iconPath).not.to.be.empty;
                });
            });

            context('icon path has the correct structure', function () {
              it(`for closed folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypeLightPrefix
                    }${folder.icon}${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });

              it(`for opened folder`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );

                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const filename = `${
                      constants.iconsManifest.folderTypeLightPrefix
                    }${folder.icon}_opened${
                      constants.iconsManifest.iconSuffix
                    }${Utils.fileFormatToString(folder.format)}`;

                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;
                    const def = manifest.vscode.iconDefinitions[
                      definition
                    ] as IconAssociation;

                    expect(def.iconPath).to.equal(
                      `${iconsDirRelativeBasePath}/${filename}`,
                    );
                  });
              });
            });
          });

          context('for a dark color theme', function () {
            context('and has NOT a light theme version', function () {
              it(`has a 'folderNames' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(manifest.vscode.folderNames[extension]).to.equal(
                        definition,
                      ),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });

            context('and has a light theme version', function () {
              it(`has a 'folderNames' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(manifest.vscode.folderNames[extension]).to.equal(
                        definition,
                      ),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });
          });

          context('for a light color theme', function () {
            context('and has NOT a light theme version', function () {
              it(`has a 'folderNames' extension referencing its 'dark' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNames[extension],
                      ).to.equal(definition),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its 'dark' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      !folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });

            context('and has a light theme version', function () {
              it(`has a 'folderNames' extension referencing its 'light' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNames[extension],
                      ).to.equal(definition),
                    );
                  });
              });

              it(`has a 'folderNamesExpanded' extension referencing its 'light' definition`, async function () {
                const manifest = await ManifestBuilder.buildManifest(
                  emptyFileCollection,
                  fixtFolders,
                );
                fixtFolders.supported
                  .filter(
                    (folder: FolderExtension) =>
                      folder.light && !folder.disabled,
                  )
                  .forEach((folder: FolderExtension) => {
                    const definition = `${constants.iconsManifest.definitionFolderLightPrefix}${folder.icon}_open`;

                    folder.extensions.forEach((extension: string) =>
                      expect(
                        manifest.vscode.light.folderNamesExpanded[extension],
                      ).to.equal(definition),
                    );
                  });
              });
            });
          });
        });
      });
    });

    context(`when a custom icons directory path is provided`, function () {
      let existsAsyncStub: sinon.SinonStub;
      let belongToSameDriveStub: sinon.SinonStub;
      let overwriteDriveStub: sinon.SinonStub;

      const customIconDirPath = 'path/to/custom/icons/dir';

      beforeEach(function () {
        existsAsyncStub = sandbox.stub(fsAsync, 'existsAsync').resolves(true);
        belongToSameDriveStub = sandbox
          .stub(Utils, 'belongToSameDrive')
          .returns(true);
        overwriteDriveStub = sandbox.stub(Utils, 'overwriteDrive');
      });

      context(`an Error gets thrown`, function () {
        it(`if the closed and opened icons are NOT in the same directory`, async function () {
          sandbox
            .stub(
              ManifestBuilder as unknown as {
                getIconPath(filename: string): Promise<string>;
              },
              'getIconPath',
            )
            .callsFake((file: string) =>
              Promise.resolve(
                /opened/g.test(file) ? '' : iconsDirRelativeBasePath,
              ),
            );

          try {
            await ManifestBuilder.buildManifest(
              emptyFileCollection,
              fixtFolders,
              customIconDirPath,
            );
          } catch (error) {
            expect(error).to.match(
              /Folder icons for '.*' must be placed in the same directory/,
            );
          }
        });
      });

      it(`that path is used, when it has a custom icon`, async function () {
        pathUnixJoinStub.returns(
          `${customIconDirPath}/${constants.extension.customIconFolderName}`,
        );

        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
          customIconDirPath,
        );

        expect(manifest.vscode.iconDefinitions._folder.iconPath).not.to.be
          .empty;
        expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
          `${customIconDirPath}/${constants.extension.customIconFolderName}`,
        );
      });

      it(`that path is NOT used, when it has NOT a custom icon`, async function () {
        existsAsyncStub.resolves(false);
        pathUnixJoinStub.returns(
          `${iconsDirRelativeBasePath}/${constants.extension.customIconFolderName}`,
        );

        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
          customIconDirPath,
        );
        expect(manifest.vscode.iconDefinitions._folder.iconPath).not.to.be
          .empty;
        expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
          `${iconsDirRelativeBasePath}/${constants.extension.customIconFolderName}`,
        );
      });

      it(`that path gets sanitized, when it's NOT on the same drive`, async function () {
        belongToSameDriveStub.returns(false);

        const manifest = await ManifestBuilder.buildManifest(
          emptyFileCollection,
          fixtFolders,
          customIconDirPath,
        );

        expect(manifest.vscode.iconDefinitions._folder.iconPath).not.to.be
          .empty;
        expect(manifest.vscode.iconDefinitions._folder.iconPath).to.equal(
          `${iconsDirRelativeBasePath}/${constants.iconsManifest.defaultPrefix}folder.svg`,
        );
        expect(
          overwriteDriveStub.calledWith(
            `${customIconDirPath}/${constants.extension.customIconFolderName}`,
          ),
        ).to.be.true;
      });
    });
  });
});
