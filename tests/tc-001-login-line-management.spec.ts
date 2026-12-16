// Test case: S67HgWxHnaTZ2eCvSiOi- - Customer with valid MAPP credentials logs in, reaches the dashboard and opens Line Management
// Generated using:
//   - [locator] live:android:mobily-app-start-screen
//   - [locator] live:android:mobily-app-login-screen
//   - [locator] live:android:mobily-app-notifications-prompt-after-login
//   - [locator] live:android:mobily-app-verify-email-prompt
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management

import { expect } from '@wdio/globals';
import { closeKeyboard } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { testData } from '../utils/testData';
import { ReachMobilyAppStartScreenSetup } from '../pages/setup/ReachMobilyAppStartScreenSetup';
import { StartScreen } from '../pages/StartScreen';
import { LoginScreen } from '../pages/LoginScreen';
import { NotificationsPromptScreen } from '../pages/NotificationsPromptScreen';
import { VerifyEmailPromptScreen } from '../pages/VerifyEmailPromptScreen';
import { CustomerDashboardScreen } from '../pages/CustomerDashboardScreen';
import { LineManagementScreen } from '../pages/LineManagementScreen';

describe('TC-001 Login and open Line Management', () => {
  const start = new StartScreen();
  const login = new LoginScreen();
  const notifications = new NotificationsPromptScreen();
  const verifyEmail = new VerifyEmailPromptScreen();
  const dashboard = new CustomerDashboardScreen();
  const lineManagement = new LineManagementScreen();

  before(async () => {
    await new ReachMobilyAppStartScreenSetup().prepare();
  });

  it('TC-001 Customer with valid MAPP credentials logs in, reaches the dashboard and opens Line Management', async () => {
    // step 1
    await start.openLogin(login.usernameField);
    await expect(login.usernameField).toBeDisplayed();
    await expect(login.usernameField).toHaveText(testData.get('tc_001_username'));
    await expect(login.passwordField).toBeDisplayed();
    await expectLabel(login.loginButton, 'LOGIN', { ignoreCase: false });

    // step 2
    await login.enterUsername(process.env.APP_USERNAME ?? '');
    await expect(login.usernameField).toBeDisplayed();
    await expect(login.usernameField).toHaveText(testData.get('tc_001_username'));

    // step 3
    const password = process.env.APP_PASSWORD ?? '';
    await login.enterPassword(password);
    await expect(login.passwordField).toBeDisplayed();
    expect(await login.passwordField.getText()).not.toBe(password);

    // step 4
    await closeKeyboard();
    await login.submit();
    await notifications.waitUntilShown();
    await expectLabel(notifications.enableButton, 'ENABLE', { ignoreCase: false });
    await expectLabel(notifications.skipButton, 'SKIP', { ignoreCase: false });

    // step 5
    await notifications.skip(verifyEmail.verifyButton);
    await expectLabel(verifyEmail.message, "Don't get locked out if you forget your login details. Verify your email as a backup.", { ignoreCase: true });
    await expectLabel(verifyEmail.verifyButton, 'VERIFY', { ignoreCase: false });

    // step 6
    await verifyEmail.close(dashboard.greeting);
    await expect(dashboard.greeting).toBeDisplayed();
    await expect(dashboard.greeting).toHaveText('Hala,');
    await expectLabel(dashboard.payButton, 'PAY', { ignoreCase: false });

    // step 7
    await dashboard.openMyLine(lineManagement.title);
    await expect(lineManagement.title).toBeDisplayed();
    await expect(lineManagement.title).toHaveText('Line Management');
    await expectLabel(lineManagement.myRequestsButton, 'My Requests', { ignoreCase: false });
  });
});