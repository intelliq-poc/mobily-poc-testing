// Test case: XQlfO2j32dHkcdmRBnA_W - Customer selects the active primary Postpaid FTTH subscription for Freeze
// Generated using:
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management

import { expect } from '@wdio/globals';
import { ReachMobilyAppLoginScreenSetup } from '../pages/setup/ReachMobilyAppLoginScreenSetup';
import { CustomerDashboardScreen } from '../pages/CustomerDashboardScreen';
import { MyLineLineManagementScreen } from '../pages/MyLineLineManagementScreen';
import { tapUntil } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { signInWithOtp } from '../utils/signIn';
// edited in GitHub to test the Intelli-Q review flow

describe('TC-003 Select the active primary Postpaid FTTH subscription for Freeze', () => {
  before(async () => {
    await new ReachMobilyAppLoginScreenSetup().prepare();
    await signInWithOtp();
  });

  it('TC-003 Customer selects the active primary Postpaid FTTH subscription for Freeze', async () => {
    const dashboard = new CustomerDashboardScreen();
    const lineManagement = new MyLineLineManagementScreen();

    // step 1
    await tapUntil(dashboard.myLineButton, lineManagement.freezeAccountButton);
    await expect(lineManagement.lineManagementLabel).toBeDisplayed();
    await expect(lineManagement.lineManagementLabel).toHaveText('Line Management');
    await expectLabel(lineManagement.freezeAccountButton, 'Freeze Account');
    await expect(lineManagement.activeLabel).toBeDisplayed();

    // step 2
    await expect(lineManagement.packageName).toBeDisplayed();
    await expect(lineManagement.statusLabel).toBeDisplayed();
    await expect(lineManagement.activeLabel).toBeDisplayed();
    await expect(lineManagement.activeLabel).toHaveText('Active');
  });
});
