import type * as types from '../types';
import type * as enums from '../types/enums';

import langResources from '../../../lang.nls.bundle.json';
import { ErrorHandler } from '../common';
import { constants } from '../constants';

export class LanguageResourceManager
  implements types.LanguageResourceManagerContract
{
  private defaultLangResource: string[];
  private currentLangResource: string[];

  constructor(private locale: string) {
    const languages = langResources as Record<string, string[]>;
    this.defaultLangResource = languages.en;
    this.currentLangResource =
      (this.locale && languages[this.locale]) || this.defaultLangResource;
  }

  public localize(...keys: types.LangResourceLike[]): string {
    let msg = '';
    keys
      .filter(
        (key: types.LangResourceLike): boolean =>
          key !== null && key !== undefined,
      )
      .forEach((resourceKey: types.LangResourceLike): void => {
        if (typeof resourceKey === 'number') {
          if (this.currentLangResource.length > resourceKey) {
            // If no message is found fallback to english message
            let message: string | types.OSSpecific =
              this.currentLangResource[resourceKey] ||
              this.defaultLangResource[resourceKey];

            // If not a string then it's of type OSSpecific
            if (typeof message !== 'string') {
              if (Reflect.has(message, process.platform)) {
                message = message[process.platform];
              } else {
                this.handle_error(
                  `Not supported platform: ${process.platform}`,
                );
                return;
              }
            }
            msg += message;
            return;
          }
          this.handle_error(
            `Language resource key '${resourceKey}' is not valid`,
          );
          msg += '[invalid resource key]';
          return;
        }

        if (this.isLangResourcePath(resourceKey)) {
          msg += resourceKey.path;
          return;
        }

        if (typeof resourceKey === 'object') {
          this.handle_error(
            `Invalid resource key: ${JSON.stringify(resourceKey)}`,
          );
          msg += '[invalid resource key]';
          return;
        }

        resourceKey.split('').forEach((char: string): void => {
          if (char.match(/[#^*|\\/{}+=]/g)) {
            throw new Error(`${char} is not valid`);
          }
          msg += char;
        });
      });

    return msg.replace(/%extensionName%/gi, constants.extension.name).trim();
  }

  public getLangResourceKey(
    message?: string,
  ): enums.LangResourceKeys | undefined {
    if (!message) {
      return undefined;
    }
    const key = this.currentLangResource.findIndex(
      (res: string): boolean => res === message,
    );
    return key > -1 ? key : undefined;
  }

  private handle_error(error_msg: string): void {
    ErrorHandler.logError(new Error(error_msg), true);
  }

  private isLangResourcePath(
    resourceKey: types.LangResourceLike,
  ): resourceKey is types.LangResourcePath {
    return (
      typeof resourceKey === 'object' &&
      'path' in resourceKey &&
      typeof resourceKey.path === 'string'
    );
  }
}
