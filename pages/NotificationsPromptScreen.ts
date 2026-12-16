import { driver } from '@wdio/globals';
import { tapUntil } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';

type Next = Parameters<typeof tapUntil>[1];

export class NotificationsPromptScreen {
  get enableButton() {
    return driver.$('id=com.mobily.activity:id/btnEnable');
  }

  get skipButton() {
    return driver.$('id=com.mobily.activity:id/btnSkip');
  }

  async waitUntilShown(): Promise<void> {
    await this.enableButton.waitForDisplayed({ timeout: 45000 });
  }

  async skip(next: Next): Promise<void> {
    await expectLabel(this.skipButton, 'SKIP', { ignoreCase: true });
    await tapUntil(this.skipButton, next);
  }
}