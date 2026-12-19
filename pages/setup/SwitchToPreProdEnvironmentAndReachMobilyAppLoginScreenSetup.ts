import {
  appId, dismissAppError, mobile, tapRepeatedly, tapUntil, waitForAppStart, waitPastAppErrors, walkRoute,
} from '../../utils/apps';

/** Written by Intelli-Q from the captured screens and the taps recorded during capture - not by the script
 * writer. Do not edit: recapture the screens and generate again to change it. */
export class SwitchToPreProdEnvironmentAndReachMobilyAppLoginScreenSetup {
  /** Run first in the test (before()). */
  async prepare(): Promise<void> {
    await this.selectEnvironment();
    await this.reachStartScreen();
  }

  /** Switches the app to the Pre-Prod environment and opens it again. */
  async selectEnvironment(): Promise<void> {
    const id = await appId();
    // A fresh install shows an error pop-up when it cannot reach its first environment (setup only).
    await dismissAppError();
    await waitPastAppErrors(mobile().$("//android.widget.TextView[@text='5.7' or contains(@text,'5.7 (') or (contains(@text,'5.7') and string-length(@text) <= 11)]"));
    await tapRepeatedly(mobile().$("//android.widget.TextView[@text='5.7' or contains(@text,'5.7 (') or (contains(@text,'5.7') and string-length(@text) <= 11)]"), mobile().$("id=com.mobily.activity:id/lblEnvironmentUrls"));
    await waitPastAppErrors(mobile().$("id=com.mobily.activity:id/lblEnvironmentUrls"));
    await tapUntil(mobile().$("id=com.mobily.activity:id/lblEnvironmentUrls"), mobile().$("id=com.mobily.activity:id/txtSelectedEnvironment"));
    await waitPastAppErrors(mobile().$("id=com.mobily.activity:id/txtSelectedEnvironment"));
    await tapUntil(mobile().$("id=com.mobily.activity:id/txtSelectedEnvironment"), mobile().$("android=new UiSelector().text(\"PRE_PROD - https://apipreprod.mobily.com.sa/\")"));
    await waitPastAppErrors(mobile().$("android=new UiSelector().text(\"PRE_PROD - https://apipreprod.mobily.com.sa/\")"));
    await tapUntil(mobile().$("android=new UiSelector().text(\"PRE_PROD - https://apipreprod.mobily.com.sa/\")"), mobile().$("id=com.mobily.activity:id/tvDone"));
    await waitPastAppErrors(mobile().$("id=com.mobily.activity:id/tvDone"));
    await mobile().$("id=com.mobily.activity:id/tvDone").waitForDisplayed();
    await mobile().$("id=com.mobily.activity:id/tvDone").click();
    await mobile().$("//*[contains(@text,'https://apipreprod.mobily.com.sa/') or contains(@value,'https://apipreprod.mobily.com.sa/') or contains(@label,'https://apipreprod.mobily.com.sa/')][not(contains(@text,' - ')) and not(contains(@label,' - '))]").waitForDisplayed({ timeout: 20000 });
    await mobile().$("id=com.mobily.activity:id/txtForceQuite").waitForDisplayed();
    await mobile().$("id=com.mobily.activity:id/txtForceQuite").click();
    await mobile().terminateApp(id);
    await mobile().activateApp(id);
    await waitForAppStart();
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