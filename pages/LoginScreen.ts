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

  async enterUsername(username: string): Promise<void> {
    await this.usernameField.waitForDisplayed();
    await this.usernameField.setValue(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.passwordField.waitForDisplayed();
    await this.passwordField.setValue(password);
  }

  async submit(): Promise<void> {
    await this.loginButton.waitForDisplayed();
    await this.loginButton.click();
  }
}