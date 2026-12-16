// Test case: XQlfO2j32dHkcdmRBnA_W - Customer selects the active primary Postpaid FTTH subscription for Freeze
// Generated using:
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management

import { expect } from '@wdio/globals';
import { scrollIntoView } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { signInWithOtp } from '../utils/signIn';
import { ReachMobilyAppLoginScreen2Setup } from '../pages/setup/ReachMobilyAppLoginScreen2Setup';
import { CustomerDashboardScreen } from '../pages/CustomerDashboardScreen';
import { LineManagementScreen } from '../pages/LineManagementScreen';

describe('TC-003 Freeze - select active primary FTTH subscription', () => {
  const dashboard = new CustomerDashboardScreen();
  const lineManagement = new LineManagementScreen();

  before(async () => {
    await new ReachMobilyAppLoginScreen2Setup().prepare();
    await signInWithOtp();
  });

  it('TC-003 Customer selects the active primary Postpaid FTTH subscription for Freeze', async () => {
    // step 1
    await scrollIntoView(dashboard.myLineButton);
    await dashboard.openMyLine(lineManagement.freezeAccountButton);
    await expect(lineManagement.title).toBeDisplayed();
    await expect(lineManagement.title).toHaveText('Line Management');
    await scrollIntoView(lineManagement.activeStatus);
    await expect(lineManagement.activeStatus).toBeDisplayed();
    await scrollIntoView(lineManagement.freezeAccountButton);
    await expectLabel(lineManagement.freezeAccountButton, 'Freeze Account');

    // Not verified: No captured element was matched to 'status shown as active'.
    // step 2
    await scrollIntoView(lineManagement.statusLabel);
    await expect(lineManagement.statusLabel).toBeDisplayed();
    await expect(lineManagement.activeStatus).toBeDisplayed();
  });
});