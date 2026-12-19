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
}