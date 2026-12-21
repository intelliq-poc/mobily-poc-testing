// Test case: 3L3z1F9hsA_NQeJB_OOiY - Customer selects the active primary Postpaid FTTH subscription for Freeze
// Generated using:
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management

import { expect } from '@wdio/globals';
import { scrollIntoView, tapUntil } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { signInWithOtp } from '../utils/signIn';
import { DashboardScreen } from '../pages/DashboardScreen';
import { LineManagementScreen } from '../pages/LineManagementScreen';
import { ReachMobilyAppLoginScreen2Setup } from '../pages/setup/ReachMobilyAppLoginScreen2Setup';

describe('TC-003 Freeze subscription selection', () => {
  const dashboard = new DashboardScreen();
  const lineManagement = new LineManagementScreen();

  before(async () => {
    await new ReachMobilyAppLoginScreen2Setup().prepare();
    await signInWithOtp();
  });

  it('TC-003 Customer selects the active primary Postpaid FTTH subscription for Freeze', async () => {
    // step 1
    await scrollIntoView(dashboard.mobilyFiberPackage);
    await tapUntil(dashboard.mobilyFiberPackage, lineManagement.freezeAccount);
    await expect(lineManagement.title).toBeDisplayed();
    await expectLabel(lineManagement.subscriptionNumber, '808001880792');
    await expectLabel(lineManagement.mobilyFiber, 'Mobily Fiber');
    await expectLabel(lineManagement.freezeAccount, 'Freeze Account');

    // step 2
    await scrollIntoView(lineManagement.status);
    await expectLabel(lineManagement.status, 'Status');
    await expectLabel(lineManagement.activeStatus, 'Active');
  });
});