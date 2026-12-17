import { driver } from '@wdio/globals';

export class CustomerDashboardScreen {
  get halaLabel() {
    return driver.$('android=new UiSelector().text("Hala,")');
  }

  get payButton() {
    return driver.$("(//*[@text='PAY']/ancestor::*[@clickable='true'])[last()]");
  }

  get myLineButton() {
    return driver.$("(//*[@content-desc='My Line']/ancestor::*[@clickable='true'])[last()]");
  }
}