// Test case: S67HgWxHnaTZ2eCvSiOi- - Customer with valid MAPP credentials logs in, reaches the dashboard and opens Line Management
// Generated using:
//   - [locator] live:android:mobily-app-start-screen
//   - [locator] live:android:mobily-app-login-screen
//   - [locator] live:android:mobily-app-notifications-prompt-after-login
//   - [locator] live:android:mobily-app-verify-email-prompt
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management
//   - [locator] live:android:mobily-app-login-error-invalid-credentials

import { expect } from '@wdio/globals';
import { closeKeyboard, scrollIntoView, tapUntil } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { ReachMobilyAppStartScreenSetup } from '../pages/setup/ReachMobilyAppStartScreenSetup';
import { StartScreen } from '../pages/StartScreen';
import { LoginScreen } from '../pages/LoginScreen';
import { LoginErrorScreen } from '../pages/LoginErrorScreen';
import { NotificationsPromptAfterLoginScreen } from '../pages/NotificationsPromptAfterLoginScreen';
import { VerifyEmailPromptScreen } from '../pages/VerifyEmailPromptScreen';
import { CustomerDashboardScreen } from '../pages/CustomerDashboardScreen';
import { MyLineLineManagementScreen } from '../pages/MyLineLineManagementScreen';

describe('TC-001 Customer login', () => {
  before(async () => {
    await new ReachMobilyAppStartScreenSetup().prepare();
  });

  it('TC-001 Customer with valid MAPP credentials logs in, reaches the dashboard and opens Line Management', async () => {
    const username = process.env.APP_USERNAME ?? '';
    const password = process.env.APP_PASSWORD ?? '';
    const startScreen = new StartScreen();
    const loginScreen = new LoginScreen();
    const loginError = new LoginErrorScreen();
    const notifications = new NotificationsPromptAfterLoginScreen();
    const verifyEmail = new VerifyEmailPromptScreen();
    const dashboard = new CustomerDashboardScreen();
    const lineManagement = new MyLineLineManagementScreen();

    // step 1
    await tapUntil(startScreen.loginButton, loginScreen.usernameField);
    await expect(loginScreen.usernameField).toBeDisplayed();
    await expect(loginScreen.passwordField).toBeDisplayed();
    await expectLabel(loginScreen.loginButton, 'LOGIN');

    // step 2
    await loginScreen.enterUsername(username);
    await expect(loginScreen.usernameField).toBeDisplayed();
    await expect(loginScreen.usernameField).toHaveText(username);

    // step 3
    await loginScreen.enterPassword(password);
    await expect(loginScreen.passwordField).toBeDisplayed();
    await closeKeyboard();

    // step 4
    await loginScreen.submit();
    await notifications.enableButton.waitForDisplayed({ timeout: 45000 });
    await expectLabel(notifications.enableButton, 'ENABLE');
    await expectLabel(notifications.skipButton, 'SKIP');

    // step 5
    await notifications.skip(verifyEmail.verifyButton);
    await expectLabel(verifyEmail.verifyButton, 'VERIFY');

    // step 6
    await tapUntil(verifyEmail.closeIcon, dashboard.halaLabel);
    await expect(dashboard.halaLabel).toBeDisplayed();
    await expect(dashboard.halaLabel).toHaveText('Hala,');
    await scrollIntoView(dashboard.payButton);
    await expectLabel(dashboard.payButton, 'PAY');

    // step 7
    await scrollIntoView(dashboard.myLineButton);
    await tapUntil(dashboard.myLineButton, lineManagement.lineManagementLabel);
    await expect(lineManagement.lineManagementLabel).toBeDisplayed();
    await expect(lineManagement.lineManagementLabel).toHaveText('Line Management');
    await expect(lineManagement.myRequestsButton).toBeDisplayed();
    await expect(loginError.incorrectCredentialsMessage).not.toBeDisplayed();
  });
});