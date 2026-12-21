import { driver } from '@wdio/globals';

export class DashboardScreen {
  get qatestLabel() {
    return driver.$('android=new UiSelector().text("QATEST QATEST 👋")');
  }

  get verifyButton() {
    return driver.$('android=new UiSelector().text("VERIFY")');
  }

  async waitForDashboard() {
    await this.qatestLabel.waitForDisplayed({ timeout: 45000 });
  }
}