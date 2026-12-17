import { driver } from '@wdio/globals';
import { tapUntil } from '../utils/apps';
import { expectLabel } from '../utils/intelliqAssertions';

export class NotificationsPromptAfterLoginScreen {
  get enableButton() {
    return driver.$('id=com.mobily.activity:id/btnEnable');
  }

  get skipButton() {
    return driver.$('id=com.mobily.activity:id/btnSkip');
  }

  async skip(nextScreenElement: ReturnType<typeof driver.$>): Promise<void> {
    await expectLabel(this.skipButton, 'SKIP');
    await tapUntil(this.skipButton, nextScreenElement);
  }
}