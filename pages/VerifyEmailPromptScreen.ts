import { driver } from '@wdio/globals';

export class VerifyEmailPromptScreen {
  get verifyButton() {
    return driver.$("(//*[@text='VERIFY']/ancestor::*[@clickable='true'])[last()]");
  }

  get closeIcon() {
    return driver.$('~Close');
  }
}