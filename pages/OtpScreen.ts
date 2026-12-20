import { driver } from '@wdio/globals';

export class OtpScreen {
    get otpField() {
        return driver.$("//*[starts-with(@text,'Enter the 4-digits sent to')]");
    }
}