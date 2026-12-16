// Test case: kYlCmCzSlomm0auXQyzvq - Eligible Postpaid FTTH subscription shows an enabled "Freeze Account" option
// Generated using:
//   - [locator] live:android:mobily-app-customer-dashboard
//   - [locator] live:android:mobily-app-my-line-line-management

import { expect } from '@wdio/globals';
import { ReachMobilyAppLoginScreenSetup } from '../pages/setup/ReachMobilyAppLoginScreenSetup';
import { signInWithOtp } from '../utils/signIn';
import { scrollIntoView } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';
import { CustomerDashboardScreen } from '../pages/CustomerDashboardScreen';
import { LineManagementScreen } from '../pages/LineManagementScreen';

describe('TC-002 Freeze Account option', () => {
  before(async () => {
    await new ReachMobilyAppLoginScreenSetup().prepare();
    await signInWithOtp();
  });

  it('TC-002 Eligible Postpaid FTTH subscription shows an enabled "Freeze Account" option', async () => {
    const dashboard = new CustomerDashboardScreen();
    const lineManagement = new LineManagementScreen();

    // step 1
    await dashboard.openMyLine(lineManagement.myRequestsButton);
    await expect(lineManagement.title).toBeDisplayed();
    await expect(lineManagement.title).toHaveText('Line Management');
    await expectLabel(lineManagement.myRequestsButton, 'My Requests');
    await scrollIntoView(lineManagement.freezeAccountButton);
    await expectLabel(lineManagement.freezeAccountButton, 'Freeze Account');

    // step 2
    await expectLabel(lineManagement.freezeAccountButton, 'Freeze Account');
    await expect(lineManagement.freezeAccountButton).toBeEnabled();
    await scrollIntoView(lineManagement.statusLabel);
    await expect(lineManagement.statusLabel).toBeDisplayed();
    await expect(lineManagement.activeStatus).toHaveText('Active');
  });
});