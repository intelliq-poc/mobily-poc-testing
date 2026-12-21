// Test case: jUVBAkMr77Oi7Wf-P1heL - Valid MAPP login reaches the account dashboard
// Generated using:
//   - [locator] live:android:invalid-login
//   - [locator] live:android:dashboard

import { expect, driver } from '@wdio/globals';
import { LoginScreen } from '../pages/LoginScreen';
import { DashboardScreen } from '../pages/DashboardScreen';

// step 0
const loginScreen = new LoginScreen();
const dashboardScreen = new DashboardScreen();

describe('TC-001 Valid MAPP login reaches the account dashboard', () => {
  it('TC-001 Valid MAPP login reaches the account dashboard', async () => {
    // step 1
    await loginScreen.waitForLoginScreen();
    await loginScreen.enterUsername(process.env.APP_USERNAME ?? '');
    await loginScreen.enterPassword(process.env.APP_PASSWORD ?? '');
    await loginScreen.tapLogin();

    // step 2
    await dashboardScreen.waitForDashboard();
    await expect(dashboardScreen.qatestLabel).toBeDisplayed();
    await expect(dashboardScreen.verifyButton).toBeDisplayed();
  });
});