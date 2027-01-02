import type { FileExtension } from '../../src/types';

import { join } from 'path';

import { expect } from 'chai';

import { existsAsync } from '../../src/common/fsAsync';
import { ConfigManager } from '../../src/configuration/configManager';
import { constants } from '../../src/constants';
import { extensions as files } from '../../src/iconsManifest/supportedExtensions';
import * as enums from '../../src/types/enums';
import { Utils } from '../../src/utils';

describe('Specifications of supported extensions: tests', function () {
  context('ensures that', function () {
    const supportedFiles = structuredClone(files.supported);
    let testFiles: FileExtension[];

    beforeEach(function () {
      testFiles = structuredClone(supportedFiles);
    });

    it(`an 'extension' declaration should NOT have a leading dot`, function () {
      testFiles
        .filter(
          (file: FileExtension) =>
            !!file.extensions && !!file.extensions.length && !file.filename,
        )
        .forEach((file: FileExtension) =>
          file.extensions.forEach(
            (extension: string) =>
              expect(
                extension.startsWith('.'),
                `Offender extension: ${extension}`,
              ).to.be.false,
          ),
        );
    });

    it('uses the Git LFS icon for .lfsconfig by default', function () {
      const icons = testFiles
        .filter(
          file =>
            !file.disabled &&
            file.filename &&
            file.extensions?.includes('.lfsconfig'),
        )
        .map(file => file.icon);

      expect(icons).to.deep.equal(['gitlfs']);
    });

    it('all Angular icons are disabled by default', function () {
      const ngIcons = testFiles.filter((file: FileExtension) =>
        file.icon.startsWith('ng_'),
      );

      expect(ngIcons).to.not.be.empty;
      ngIcons.forEach((file: FileExtension) => {
        expect(file.disabled).to.be.true;
      });
    });

    it('all Nest icons are disabled by default', function () {
      const nestIcons = testFiles.filter((file: FileExtension) =>
        file.icon.startsWith('nest_'),
      );

      expect(nestIcons).to.not.be.empty;
      nestIcons.forEach((file: FileExtension) => {
        expect(file.disabled).to.be.true;
      });
    });

    context('each supported', function () {
      const iconsDirPath = ConfigManager.iconsDir;

      context('extension', function () {
        it('defaults a missing format to svg', function () {
          const file = { icon: 'example' } as FileExtension;
          file.format = Utils.fileFormatToString(file.format);

          expect(
            file.format,
            `File format not defaulted to svg: ${file.format}`,
          ).to.equal(`.${enums.FileFormat[enums.FileFormat.svg]}`);
        });

        it('preserves an explicit format', function () {
          const file = {
            icon: 'example',
            format: enums.FileFormat.svg,
          } as FileExtension;
          file.format = Utils.fileFormatToString(file.format);

          expect(file.format).to.equal(
            `.${enums.FileFormat[enums.FileFormat.svg]}`,
          );
        });

        it('has an associated icon file', async function () {
          for (const supportedFile of testFiles) {
            supportedFile.format = Utils.fileFormatToString(
              supportedFile.format,
            );
            const filename =
              `${constants.iconsManifest.fileTypePrefix}${supportedFile.icon}` +
              `${constants.iconsManifest.iconSuffix}${supportedFile.format}`;
            const iconFilePath = join(iconsDirPath, filename);

            const pathExists = await existsAsync(iconFilePath);

            expect(pathExists, `${iconFilePath} does not exist`).to.be.true;
          }
        });

        context('does NOT have', function () {
          it('icon-only declaration', function () {
            testFiles.forEach((file: FileExtension) => {
              expect(
                Object.keys(file),
                `Icon-only declaration for ${file.icon}`,
              ).to.have.length.greaterThan(1);
            });
          });

          it(`duplicate declaration`, function () {
            const unique = new Set(
              testFiles.map((file: FileExtension): string =>
                JSON.stringify(file),
              ),
            );

            expect(unique.size).to.equal(testFiles.length);
          });

          it(`filename extensions that can be expressed with glob declarations`, function () {
            function getGlobExpressibleFilenameExtensions(
              fileDeclarations: FileExtension[],
            ): string[] {
              const offenders: string[] = [];

              fileDeclarations
                .filter(
                  (file: FileExtension) =>
                    file.filename &&
                    file.extensions &&
                    file.extensions.length > 1,
                )
                .forEach((file: FileExtension) => {
                  const groups = new Map<string, Set<string>>();

                  file.extensions.forEach((extension: string) => {
                    const separatorIndex = extension.lastIndexOf('.');

                    if (
                      separatorIndex <= 0 ||
                      separatorIndex === extension.length - 1
                    ) {
                      return;
                    }

                    const filename = extension.slice(0, separatorIndex);
                    if (!groups.has(filename)) {
                      groups.set(filename, new Set());
                    }
                    groups.get(filename).add(extension);
                  });

                  groups.forEach((group, filename) => {
                    if (group.size <= 1) {
                      return;
                    }

                    if (
                      file.filenamesGlob?.length &&
                      file.extensionsGlob?.length
                    ) {
                      const declared = new Set([
                        ...file.extensions,
                        ...Utils.combine(
                          file.filenamesGlob,
                          file.extensionsGlob,
                        ),
                      ]);
                      const suffixes = [...group].map(extension =>
                        extension.slice(filename.length + 1),
                      );
                      const combined = Utils.combine(
                        [...file.filenamesGlob, filename],
                        [...file.extensionsGlob, ...suffixes],
                      );
                      if (
                        combined.some(extension => !declared.has(extension))
                      ) {
                        return;
                      }
                    }

                    offenders.push(`${file.icon}: ${[...group].join(', ')}`);
                  });
                });

              return offenders;
            }

            const exampleOffenders = getGlobExpressibleFilenameExtensions([
              {
                icon: 'matrix',
                filename: true,
                extensions: ['babel.js', 'babel.cjs'],
              },
              {
                icon: 'partial',
                filename: true,
                extensions: [
                  '.env',
                  'cypress.json',
                  'cypress.env.json',
                  'cypress.config.js',
                  'cypress.config.ts',
                ],
              },
              {
                icon: 'unrelated',
                filename: true,
                extensions: ['alpha.js', 'beta.js', '.env', 'alpha.js'],
              },
              {
                icon: 'extra-suffixes',
                filename: true,
                extensions: ['bundlemon.config.js', 'bundlemon.config.mjs'],
                filenamesGlob: ['.bundlemonrc'],
                extensionsGlob: ['js', 'mjs', 'json'],
              },
              {
                icon: 'extra-stems',
                filename: true,
                extensions: ['config.js', 'config.ts'],
                filenamesGlob: ['.rc'],
                extensionsGlob: ['js'],
              },
              {
                icon: 'missing-extensions-glob',
                filename: true,
                extensions: ['config.js', 'config.ts'],
                filenamesGlob: ['.rc'],
              },
              {
                icon: 'safe-merge',
                filename: true,
                extensions: ['config.js', 'config.ts', '.rc.ts'],
                filenamesGlob: ['.rc'],
                extensionsGlob: ['js'],
              },
            ]);

            expect(exampleOffenders).to.deep.equal([
              'matrix: babel.js, babel.cjs',
              'partial: cypress.config.js, cypress.config.ts',
              'missing-extensions-glob: config.js, config.ts',
              'safe-merge: config.js, config.ts',
            ]);

            const offenders = getGlobExpressibleFilenameExtensions(testFiles);

            expect(
              offenders,
              `Filename extensions can be expressed with glob declarations: ${offenders.join('; ')}`,
            ).to.be.empty;
          });

          it(`same declaration with different 'extensions'`, function () {
            const checker = (
              _file: FileExtension,
              file: FileExtension,
            ): boolean =>
              (!Reflect.has(_file, 'disabled') ||
                _file.disabled !== file.disabled) &&
              !Reflect.has(_file, 'filename') &&
              !Reflect.has(file, 'filename') &&
              JSON.stringify(_file.extensions) !==
                JSON.stringify(file.extensions) &&
              !_file.checked &&
              _file.icon === file.icon;

            testFiles.forEach((file: FileExtension) => {
              file.checked = true;
              const otherDeclarations: FileExtension[] = testFiles.filter(
                (_file: FileExtension) => checker(_file, file),
              );

              expect(otherDeclarations).to.be.empty;
            });
          });

          context(`empty association declaration`, function () {
            it(`with 'filename' declaration`, function () {
              const testCase = (_file: FileExtension): boolean =>
                (!!_file.filename || !!_file.light) &&
                Utils.isEmpty(_file.filenamesGlob) &&
                Utils.isEmpty(_file.extensionsGlob) &&
                Utils.isEmpty(_file.languages) &&
                Utils.isEmpty(_file.extensions);

              testFiles.forEach((file: FileExtension) => {
                expect(testCase(file)).to.be.false;
              });

              expect(testCase({ icon: 'example', filename: true })).to.be.true;
            });

            it(`does NOT declare empty 'extensions'`, function () {
              files.supported
                .filter((file: FileExtension) => file.extensions !== undefined)
                .forEach((file: FileExtension) => {
                  expect(
                    file.extensions,
                    `Empty 'extensions' declaration for ${file.icon}`,
                  ).to.not.be.empty;
                });
            });

            it(`does NOT declare empty 'filenamesGlob'`, function () {
              files.supported
                .filter(
                  (file: FileExtension) => file.filenamesGlob !== undefined,
                )
                .forEach((file: FileExtension) => {
                  expect(
                    file.filenamesGlob,
                    `Empty 'filenamesGlob' declaration for ${file.icon}`,
                  ).to.not.be.empty;
                });
            });

            it(`does NOT declare empty 'extensionsGlob'`, function () {
              files.supported
                .filter(
                  (file: FileExtension) => file.extensionsGlob !== undefined,
                )
                .forEach((file: FileExtension) => {
                  expect(
                    file.extensionsGlob,
                    `Empty 'extensionsGlob' declaration for ${file.icon}`,
                  ).to.not.be.empty;
                });
            });

            it(`does NOT declare empty 'languages'`, function () {
              files.supported
                .filter((file: FileExtension) => file.languages !== undefined)
                .forEach((file: FileExtension) => {
                  expect(
                    file.languages,
                    `Empty 'languages' declaration for ${file.icon}`,
                  ).to.not.be.empty;
                });
            });
          });
        });

        context('that has a light theme version', function () {
          it('has an associated icon file', async function () {
            for (const supportedFile of testFiles.filter(
              (file: FileExtension) => file.light,
            )) {
              supportedFile.format = Utils.fileFormatToString(
                supportedFile.format,
              );
              const filename = `${constants.iconsManifest.fileTypeLightPrefix}${
                supportedFile.icon
              }${constants.iconsManifest.iconSuffix}${supportedFile.format}`;
              const iconFilePath = join(iconsDirPath, filename);

              const pathExists = await existsAsync(iconFilePath);

              expect(pathExists).to.be.true;
            }
          });
        });
      });
    });
  });
});
