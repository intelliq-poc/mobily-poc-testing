import { driver } from '@wdio/globals';

export class StartScreen {
  get loginButton() {
    return driver.$("(//*[@text='LOGIN']/ancestor::*[@clickable='true'])[last()]");
  }
}