import { driver } from '@wdio/globals';
import { tapUntil } from '../utils/apps';

type Next = Parameters<typeof tapUntil>[1];

export class VerifyEmailPromptScreen {
  get message() {
    return driver.$('//android.widget.TextView[@text="Don\'t get locked out if you forget your login details. Verify your email as a backup."]');
  }

  get verifyButton() {
    return driver.$("(//*[@text='VERIFY']/ancestor::*[@clickable='true'])[last()]");
  }

  get closeIcon() {
    return driver.$('~Close');
  }

  async close(next: Next): Promise<void> {
    await tapUntil(this.closeIcon, next);
  }
}