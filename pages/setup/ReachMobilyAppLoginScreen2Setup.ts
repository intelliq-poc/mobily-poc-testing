import {
  appId, dismissAppError, mobile, tapRepeatedly, tapUntil, waitForAppStart, waitPastAppErrors, walkRoute,
} from '../../utils/apps';

/** Written by Intelli-Q from the captured screens and the taps recorded during capture - not by the script
 * writer. Do not edit: recapture the screens and generate again to change it. */
export class ReachMobilyAppLoginScreen2Setup {
  /** Run first in the test (before()). */
  async prepare(): Promise<void> {
    await this.reachStartScreen();
  }

  /** Reaches the 'Mobily App: Login Screen' screen by the taps recorded when it was captured. */
  async reachStartScreen(): Promise<void> {
    await walkRoute([
      { control: () => mobile().$("id=com.mobily.activity:id/englishLnBtn") },
      { control: () => mobile().$("id=com.mobily.activity:id/btnSkip") },
      { control: () => mobile().$("(//*[@content-desc='Start']/ancestor::*[@clickable='true'])[last()]") },
      { control: () => mobile().$("(//*[@text='LOGIN']/ancestor::*[@clickable='true'])[last()]") },
    ], [mobile().$("(//*[@text='Username']/following-sibling::*[1]/descendant-or-self::android.widget.EditText)[1]"), mobile().$("(//*[@text='Password']/following-sibling::*[1]/descendant-or-self::android.widget.EditText)[1]"), mobile().$("android=new UiSelector().text(\"Hey friend,\")")]);
  }
}