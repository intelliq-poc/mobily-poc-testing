import { driver } from '@wdio/globals';

export class MyLineLineManagementScreen {
  get lineManagementLabel() {
    return driver.$('android=new UiSelector().text("Line Management")');
  }

  get myRequestsButton() {
    return driver.$("(//*[@content-desc='My Requests']/ancestor::*[@clickable='true'])[last()]");
  }

  get freezeAccountButton() {
    return driver.$("(//*[@content-desc='Freeze Account']/ancestor::*[@clickable='true'])[last()]");
  }

  get activeLabel() {
    return driver.$('android=new UiSelector().text("Active")');
  }

  get statusLabel() {
    return driver.$('android=new UiSelector().text("Status")');
  }

  get packageName() {
    return driver.$('android=new UiSelector().text("Mobily Fiber")');
  }
}