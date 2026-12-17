import { driver } from '@wdio/globals';

export class LoginScreen {
  get usernameField() {
    return driver.$("(//*[@text='Username']/following-sibling::*[1]/descendant-or-self::android.widget.EditText)[1]");
  }

  get passwordField() {
    return driver.$("(//*[@text='Password']/following-sibling::*[1]/descendant-or-self::android.widget.EditText)[1]");
  }

  get loginButton() {
    return driver.$("(//*[@text='LOGIN']/ancestor::*[@clickable='true'])[last()]");
  }

  async enterUsername(value: string): Promise<void> {
    await this.usernameField.waitForDisplayed();
    await this.usernameField.setValue(value);
  }

  async enterPassword(value: string): Promise<void> {
    await this.passwordField.waitForDisplayed();
    await this.passwordField.setValue(value);
  }

  async submit(): Promise<void> {
    await this.loginButton.waitForDisplayed();
    await this.loginButton.click();
  }
}