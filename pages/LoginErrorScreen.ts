import { driver } from '@wdio/globals';

export class LoginErrorScreen {
  get incorrectCredentialsMessage() {
    return driver.$("//android.widget.TextView[@text='Incorrect Username or Password']");
  }
}