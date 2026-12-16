import { driver } from '@wdio/globals';

export class LineManagementScreen {
  get title() {
    return driver.$('android=new UiSelector().text("Line Management")');
  }

  get myRequestsButton() {
    return driver.$("(//*[@content-desc='My Requests']/ancestor::*[@clickable='true'])[last()]");
  }

  get freezeAccountButton() {
    return driver.$("(//*[@content-desc='Freeze Account']/ancestor::*[@clickable='true'])[last()]");
  }

  get statusLabel() {
    return driver.$('android=new UiSelector().text("Status")');
  }

  get activeStatus() {
    return driver.$('android=new UiSelector().text("Active")');
  }
}