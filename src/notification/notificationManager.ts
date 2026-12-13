import type {
  LangResourceLike,
  LanguageResourceManagerContract,
  NotificationManagerContract,
  VSCodeManagerContract,
} from '../types';

import { format } from 'util';

export class NotificationManager implements NotificationManagerContract {
  constructor(
    private vscodeManager: VSCodeManagerContract,
    private i18nManager: LanguageResourceManagerContract,
  ) {}

  public async notifyInfo(
    message: LangResourceLike,
    ...items: LangResourceLike[]
  ): Promise<LangResourceLike> {
    const { msg, args } = this.getLocalizedMessage(message, ...items);
    const result = await this.vscodeManager.window.showInformationMessage(
      msg,
      ...args,
    );
    return this.i18nManager.getLangResourceKey(result) || result;
  }

  public async notifyWarning(
    message: LangResourceLike,
    ...items: LangResourceLike[]
  ): Promise<LangResourceLike> {
    const { msg, args } = this.getLocalizedMessage(message, ...items);
    const result = await this.vscodeManager.window.showWarningMessage(
      msg,
      ...args,
    );
    return this.i18nManager.getLangResourceKey(result) || result;
  }

  public async notifyError(
    message: LangResourceLike,
    ...items: LangResourceLike[]
  ): Promise<LangResourceLike> {
    const { msg, args } = this.getLocalizedMessage(message, ...items);
    const result = await this.vscodeManager.window.showErrorMessage(
      msg,
      ...args,
    );
    return this.i18nManager.getLangResourceKey(result) || result;
  }

  private getLocalizedMessage(
    message: LangResourceLike,
    ...items: LangResourceLike[]
  ): { msg: string; args: string[] } {
    let msg: string = this.i18nManager.localize(message);
    const args: string[] = items.map((item: LangResourceLike): string =>
      this.i18nManager.localize(item),
    );
    if (msg.includes('%s')) {
      const count: number = msg.match(/%s/g)?.length ?? 0;
      msg = format(msg, ...args.splice(0, count));
    }
    return { msg, args };
  }
}
