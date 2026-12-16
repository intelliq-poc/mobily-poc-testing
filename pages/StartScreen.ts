import { driver } from '@wdio/globals';
import { tapUntil } from '../utils/apps';

type Next = Parameters<typeof tapUntil>[1];

export class StartScreen {
  get loginButton() {
    return driver.$("(//*[@text='LOGIN']/ancestor::*[@clickable='true'])[last()]");
  }

  async openLogin(next: Next): Promise<void> {
    await tapUntil(this.loginButton, next);
  }
}