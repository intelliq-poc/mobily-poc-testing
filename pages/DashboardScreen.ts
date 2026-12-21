import { driver } from '@wdio/globals';

export class DashboardScreen {
  get mobilyFiberPackage() {
    return driver.$('android=new UiSelector().text("MOBILY FIBER PACKAGE")');
  }

  get payButton() {
    return driver.$("(//*[@text='PAY']/ancestor::*[@clickable='true'])[last()]");
  }
}