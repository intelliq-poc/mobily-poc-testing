// Test case: manual-qnF-9AbjEQnu63jKd2r3b - TC-006 - Login succeeds with valid credentials and navigates to OTP screen
// Generated using:
//   - [locator] live:android:mobily-app-login-screen
//   - [locator] live:android:mobily-app-otp-screen

import { expect } from '@wdio/globals';
import { SwitchToPreProdEnvironmentAndReachMobilyAppLoginScreenSetup } from '../pages/setup/SwitchToPreProdEnvironmentAndReachMobilyAppLoginScreenSetup';
import { LoginScreen } from '../pages/LoginScreen';
import { OtpScreen } from '../pages/OtpScreen';
import { closeKeyboard, waitForAppStart } from '../utils/apps';
import { signInWithOtp } from '../utils/signIn';
import { expectLabel } from '../utils/intelliqAssertions';

describe('TC-006', () => {
    const setup = new SwitchToPreProdEnvironmentAndReachMobilyAppLoginScreenSetup();
    const loginScreen = new LoginScreen();
    const otpScreen = new OtpScreen();

    before(async () => {
        await setup.prepare();
    });

    it('TC-006 Login succeeds with valid credentials and navigates to OTP screen', async () => {
        // step 1
        await expect(loginScreen.usernameField).toBeDisplayed();
        await expect(loginScreen.passwordField).toBeDisplayed();
        await expect(loginScreen.loginButton).toBeDisplayed();
        await expectLabel(loginScreen.loginButton, 'LOGIN', { ignoreCase: true });

        // step 2
        await signInWithOtp();
        await closeKeyboard();
        await loginScreen.loginButton.click();
        await otpScreen.otpField.waitForDisplayed({ timeout: 45000 });
        await expect(otpScreen.otpField).toBeDisplayed();
    });
});