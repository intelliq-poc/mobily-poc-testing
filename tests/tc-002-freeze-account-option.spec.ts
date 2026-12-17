// Test case: kYlCmCzSlomm0auXQyzvq - Eligible Postpaid FTTH subscription shows an enabled "Freeze Account" option
// Generated using:
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management

import { expect } from '@wdio/globals';
import { ReachMobilyAppLoginScreen2Setup } from '../pages/setup/ReachMobilyAppLoginScreen2Setup';
import { CustomerDashboardScreen } from '../pages/CustomerDashboardScreen';
import { MyLineLineManagementScreen } from '../pages/MyLineLineManagementScreen';
import { scrollIntoView, tapUntil } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { signInWithOtp } from '../utils/signIn';
// edited in GitHub to test the Review check button

describe('TC-002 Freeze Account option', () => {
  const dashboard = new CustomerDashboardScreen();
  const lineManagement = new MyLineLineManagementScreen();

  before(async () => {
    await new ReachMobilyAppLoginScreen2Setup().prepare();
    await signInWithOtp();
  });

  it('TC-002 Eligible Postpaid FTTH subscription shows an enabled "Freeze Account" option', async () => {
    // step 1
    await tapUntil(dashboard.myLineButton, lineManagement.lineManagementLabel);
    await expect(lineManagement.lineManagementLabel).toBeDisplayed();
    await expect(lineManagement.lineManagementLabel).toHaveText('Line Management');
    await expectLabel(lineManagement.myRequestsButton, 'My Requests');
    await expectLabel(lineManagement.freezeAccountButton, 'Freeze Account');

    // Not verified: No captured element was matched to 'enabled ('.
    // step 2
    await expectLabel(lineManagement.freezeAccountButton, 'Freeze Account');
    await expect(lineManagement.freezeAccountButton).toBeEnabled();
    await scrollIntoView(lineManagement.statusLabel);
    await expect(lineManagement.statusLabel).toBeDisplayed();
    await expect(lineManagement.activeLabel).toHaveText('Active');
  });
});
