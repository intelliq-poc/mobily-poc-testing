import { driver } from '@wdio/globals';

export class LineManagementScreen {
  get title() {
    return driver.$('android=new UiSelector().text("Line Management")');
  }

  get myRequestsButton() {
    return driver.$("(//*[@content-desc='My Requests']/ancestor::*[@clickable='true'])[last()]");
  }

  get changePackageButton() {
    return driver.$("(//*[@content-desc='Change package']/ancestor::*[@clickable='true'])[last()]");
  }

  get subscriptionNumber() {
    return driver.$("(//*[@text='808001880792']/ancestor::*[@clickable='true'])[last()]");
  }

  get mobilyFiber() {
    return driver.$('android=new UiSelector().text("Mobily Fiber")');
  }

  get freezeAccount() {
    return driver.$("(//*[@content-desc='Freeze Account']/ancestor::*[@clickable='true'])[last()]");
  }

  get status() {
    return driver.$('android=new UiSelector().text("Status")');
  }

  get activeStatus() {
    return driver.$('android=new UiSelector().text("Active")');
  }
}