// Test case: bxz7KHgLgMk6LhY4WJI-o - Valid MAPP credentials sign the customer in and Line Management opens from the Mobily Fiber package
// Generated using:
//   - [locator] live:android:mobily-app-start-screen
//   - [locator] live:android:mobily-app-login-screen
//   - [locator] live:android:mobily-app-otp-screen
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management

import { expect } from '@wdio/globals';
import { ReachMobilyAppStartScreenSetup } from '../pages/setup/ReachMobilyAppStartScreenSetup';
import { StartScreen } from '../pages/StartScreen';
import { LoginScreen } from '../pages/LoginScreen';
import { OtpScreen } from '../pages/OtpScreen';
import { DashboardScreen } from '../pages/DashboardScreen';
import { LineManagementScreen } from '../pages/LineManagementScreen';
import { closeKeyboard, scrollIntoView, tapUntil } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { closePostLoginPrompts, enterLoginOtp } from '../utils/signIn';
import { testData } from '../utils/testData';

describe('TC-001 Valid MAPP credentials sign the customer in and open Line Management', () => {
  before(async () => {
    await new ReachMobilyAppStartScreenSetup().prepare();
  });

  it('TC-001 Valid MAPP credentials sign the customer in and Line Management opens from the Mobily Fiber package', async () => {
    const start = new StartScreen();
    const login = new LoginScreen();
    const otp = new OtpScreen();
    const dashboard = new DashboardScreen();
    const lineManagement = new LineManagementScreen();

    // step 1
    await tapUntil(start.loginButton, login.usernameField);
    await expect(login.usernameField).toBeDisplayed();
    await expect(login.usernameField).toHaveText(testData.get('tc_001_username'));
    await expect(login.passwordField).toBeDisplayed();
    await expect(login.passwordField).toHaveText('Password field');
    await expectLabel(login.loginButton, 'LOGIN');

    // Not verified: 'FTTHNSQA11' is named in the expected result and nothing checks it.
    // step 2
    await login.enterUsername(testData.get('tc_001_username'));
    await expect(login.usernameField).toBeDisplayed();
    await expect(login.usernameField).toHaveText(testData.get('tc_001_username'));

    // step 3
    await login.enterPassword(process.env.APP_PASSWORD ?? '');
    await closeKeyboard();
    await expect(login.passwordField).toBeDisplayed();
    await expect(login.passwordField).toHaveText('Password field');
    await expect(login.showButton).toBeDisplayed();
    await expect(login.showButton).toHaveText('SHOW');

    // step 4
    await login.tapLogin();
    await otp.instructionText.waitForDisplayed({ timeout: 45000 });
    await expect(otp.instructionText).toBeDisplayed();
    await expect(otp.instructionText).toHaveText('Enter the 4-digits sent to 9665*****8768 field');
    await expect(otp.codeInput).toBeDisplayed();
    await expectLabel(otp.closeButton, 'Close');

    // step 5
    await enterLoginOtp();
    await closePostLoginPrompts();
    await scrollIntoView(dashboard.mobilyFiberPackage);
    await expect(dashboard.mobilyFiberPackage).toBeDisplayed();
    await expect(dashboard.mobilyFiberPackage).toHaveText('MOBILY FIBER PACKAGE');
    await scrollIntoView(dashboard.payButton);
    await expectLabel(dashboard.payButton, 'PAY');

    // step 6
    await scrollIntoView(dashboard.mobilyFiberPackage);
    await tapUntil(dashboard.mobilyFiberPackage, lineManagement.changePackageButton);
    await expect(lineManagement.title).toBeDisplayed();
    await expect(lineManagement.title).toHaveText('Line Management');
    await expectLabel(lineManagement.myRequestsButton, 'My Requests');
    await expectLabel(lineManagement.changePackageButton, 'Change package');
  });
});