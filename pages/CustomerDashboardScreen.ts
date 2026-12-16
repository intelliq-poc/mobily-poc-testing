import { driver } from '@wdio/globals';
import { tapUntil } from '../utils/apps';

type Next = Parameters<typeof tapUntil>[1];

export class CustomerDashboardScreen {
  get greeting() {
    return driver.$('android=new UiSelector().text("Hala,")');
  }

  get payButton() {
    return driver.$("(//*[@text='PAY']/ancestor::*[@clickable='true'])[last()]");
  }

  get myLineButton() {
    return driver.$("(//*[@content-desc='My Line']/ancestor::*[@clickable='true'])[last()]");
  }

  async openMyLine(next: Next): Promise<void> {
    await tapUntil(this.myLineButton, next);
  }
}