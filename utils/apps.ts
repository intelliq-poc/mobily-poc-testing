import { driver, multiRemoteBrowser } from '@wdio/globals';
import type { ChainablePromiseElement } from 'webdriverio';

/** True when wdio.conf.ts runs the mobile app and a browser together (WEB_BROWSER set). */
export function isMobileAndWeb(): boolean {
  return Boolean((driver as unknown as { isMultiremote?: boolean }).isMultiremote);
}

// getInstance may be typed as possibly undefined (it is in newer WebdriverIO): checked here
// so the project compiles under strict mode on any version.
function instance(name: 'mobile' | 'web'): WebdriverIO.Browser {
  const found = multiRemoteBrowser.getInstance(name) as WebdriverIO.Browser | undefined;
  if (!found) {
    throw new Error(`No "${name}" instance in this session: check WEB_BROWSER and wdio.conf.ts.`);
  }
  return found;
}

/** The mobile app (Appium): the only session, or the "mobile" instance of a mobile + web test. */
export function mobile(): WebdriverIO.Browser {
  return isMobileAndWeb() ? instance('mobile') : driver;
}

/** The web browser of a mobile + web test. */
export function web(): WebdriverIO.Browser {
  if (!isMobileAndWeb()) {
    throw new Error('This test also drives a web application: set WEB_BROWSER=chrome in .env.');
  }
  return instance('web');
}

/** How long the app may take to show its first screen after it starts or is relaunched: a fresh install's splash
 * screen can wait 40-60 s on servers the test phone cannot reach (Mobily on a BrowserStack Galaxy, 2026-11-25), far
 * longer than any later screen. Use it only for that first wait: waitForDisplayed({ timeout: APP_START_TIMEOUT }). */
export const APP_START_TIMEOUT = Number(process.env.APP_START_TIMEOUT_MS) || 90000;

/** The id of the app under test, to close it and open it again (terminateApp / activateApp). Android reads the
 * package from the session first: BrowserStack's Android driver has no getCurrentPackage. */
export async function appId(app: WebdriverIO.Browser = mobile()): Promise<string> {
  if (app.isIOS) {
    const info = (await app.execute('mobile: activeAppInfo')) as { bundleId: string };
    return info.bundleId;
  }
  const caps = app.capabilities as Record<string, unknown>;
  const fromSession = caps['appPackage'] ?? caps['appium:appPackage'] ?? process.env.APP_PACKAGE;
  if (fromSession) {
    return String(fromSession);
  }
  return app.getCurrentPackage();
}

/** Closes the iPhone keyboard after typing: it covers the buttons below the fields (Mobily's LOGIN was never displayed
 * while it was up). Presses its Done/Return key, else taps above it. Nothing to do on Android. */
export async function closeKeyboard(app: WebdriverIO.Browser = mobile()): Promise<void> {
  if (!app.isIOS || !(await app.isKeyboardShown())) {
    return;
  }
  try {
    // Tried once: BrowserStack's iPhone has no hideKeyboard and each retry cost about 5 s (2026-11-25).
    await app.execute('mobile: hideKeyboard', { keys: ['Done', 'done', 'Return', 'return', 'Go', 'Next'] });
  } catch {
    // Not offered by this driver: the tap below closes it.
  }
  if (await app.isKeyboardShown()) {
    const { width, height } = await app.getWindowSize();
    // perform(true): BrowserStack's iPhone refuses the release of actions (DELETE /actions) after the tap.
    await app.action('pointer', { parameters: { pointerType: 'touch' } })
      .move({ x: Math.round(width / 2), y: Math.round(height * 0.12) }).down().up().perform(true);
  }
}

/** Waits until the app has started and its screen has settled: a tappable control is shown (a splash screen has none)
 * and the screen stops changing for about a second. A fresh install's splash can wait 40-60 s on servers the test phone
 * cannot reach, and a tap made while the first screen is still animating in is lost (Mobily on a BrowserStack Galaxy,
 * 2026-11-25). Called before every test (wdio.conf.ts) - call it after driver.activateApp too. */
/** Sets the orientation again (Android): setting it stops the device turning by itself, and an app that was restarted
 * can come back sideways. Best effort; iOS turns by its own rules. */
export async function keepOrientation(app: WebdriverIO.Browser = mobile()): Promise<void> {
  if (app.isIOS) return;
  const want = (process.env.ORIENTATION ?? 'PORTRAIT').toUpperCase() === 'LANDSCAPE' ? 'LANDSCAPE' : 'PORTRAIT';
  try {
    await app.setOrientation(want);
  } catch {
    // a device or provider that refuses it keeps the orientation it has
  }
}

/** Taps `control` again and again, at a short polling interval, until `next` is displayed: for a control that opens its
 * screen only in one of its states (the app's floating build badge alternates between a long and a short text and opens its
 * menu in one of them). tapUntil waits a long time after each tap, so it cannot catch such a control in the right state.
 * Never taps once `next` is showing. */
export async function tapRepeatedly(
  control: ChainablePromiseElement, next: ChainablePromiseElement, timeoutMs = 30000, intervalMs = 1000,
): Promise<void> {
  await mobile().waitUntil(
    async () => {
      if (await next.isDisplayed()) return true;
      if (await control.isDisplayed()) await clickAvoidingNavigationBar(control);
      return false;
    },
    { timeout: timeoutMs, interval: intervalMs, timeoutMsg: 'The screen did not open after repeated taps on the control.' },
  );
}

/** A floating control that sits on the bottom edge (the app's build badge, a few pixels above the system navigation bar)
 * is not opened by a click on its centre: the navigation bar's touch area takes it. It is clicked on its upper part
 * instead; any other control is clicked as usual. */
async function clickAvoidingNavigationBar(control: ChainablePromiseElement): Promise<void> {
  const app = mobile();
  if (app.isIOS) {
    await control.click();
    return;
  }
  const { x, y } = await control.getLocation();
  const size = await control.getSize();
  const { height } = await app.getWindowSize();
  if (y + size.height <= height - 140) {
    await control.click();
    return;
  }
  // A touch tap at a point. perform(true) skips the "release actions" request that device clouds answer with "unknown
  // command"; the older Appium of some clouds has no mobile: clickGesture either.
  await app
    .action('pointer', { parameters: { pointerType: 'touch' } })
    .move({ x: Math.round(x + size.width / 2), y: Math.round(y + size.height * 0.25) })
    .down()
    .up()
    .perform(true);
}

/** Scrolls the screen until `element` is displayed (down the page first, then back), and returns at once when it already is. A long screen (a dashboard,
 * a list) shows only its first screenful: a capture reads the whole screen, so an element captured near the bottom is
 * not displayed until the screen has been scrolled to it. A card that loads late can appear above where the swipes have
 * got to, so the way back is searched too. Gives up after `maxSwipes` swipes each way with the usual not-displayed
 * failure of waitForDisplayed. */
export async function scrollIntoView(element: ChainablePromiseElement, maxSwipes = 8): Promise<void> {
  const app = mobile();
  for (let swipe = 0; swipe < maxSwipes * 2; swipe += 1) {
    if (await element.isDisplayed()) return;
    const direction = swipe < maxSwipes ? 'up' : 'down';
    const { width, height } = await app.getWindowSize();
    // The device's own swipe command: the W3C actions API ends with a "release actions" request that some device clouds
    // (BrowserStack) answer with "unknown command".
    if (app.isIOS) {
      await app.execute('mobile: swipe', { direction });
    } else {
      await app.execute('mobile: swipeGesture', {
        left: Math.round(width * 0.1), top: Math.round(height * 0.3),
        width: Math.round(width * 0.8), height: Math.round(height * 0.5), direction, percent: 0.8,
      });
    }
  }
  await element.waitForDisplayed();
}

export async function waitForAppStart(app: WebdriverIO.Browser = mobile()): Promise<void> {
  const control = app.isIOS ? '//XCUIElementTypeButton' : "//*[@clickable='true']";
  buildTexts.clear();
  await app.$(control).waitForExist({ timeout: APP_START_TIMEOUT, interval: 1000 });
  // Android: another app in front instead of the app under test. After a close and reopen, Mobily on a BrowserStack
  // Galaxy ended on Gmail's welcome screen (2026-11-27) and on BrowserStack's own empty app (2026-11-28: the app's
  // "Force quit" was still closing it when it was opened again, so it was closed a second time; opening it twice at
  // once did not help). The app must be in front on two looks 1.5 s apart; until then it is opened again, for at most
  // 60 s. An app that never stays in front is reported as that, not as a missing control a minute later.
  if (app.isAndroid) {
    const caps = app.capabilities as Record<string, unknown>;
    const expected = String(caps['appPackage'] ?? caps['appium:appPackage'] ?? process.env.APP_PACKAGE ?? '');
    const inFront = async (): Promise<boolean> => {
      const source = await app.getPageSource();
      return !source.includes('package="') || source.includes(`package="${expected}"`);
    };
    const until = Date.now() + 60000;
    let steady = expected === '';
    let opened = 0;
    while (!steady && Date.now() < until) {
      if (await inFront()) {
        await app.pause(1500);
        steady = await inFront();
        if (steady) {
          break;
        }
      }
      opened += 1;
      console.log(`Another app was in front after the start; opening ${expected} again (${opened}).`);
      await app.activateApp(expected);
      await app.pause(2000);
      await app.$(control).waitForExist({ timeout: APP_START_TIMEOUT, interval: 1000 });
    }
    if (!steady) {
      throw new Error(`The app ${expected} did not stay in front after it was started (opened again ${opened} times in 60 s): another app covers it on this device.`);
    }
  }
  // Portrait, unless ORIENTATION says otherwise: in landscape a field tap opens Android's full-screen keyboard and the
  // app's screen is not in the page source at all (Q-Telecom demo on a BrowserStack Galaxy, 2026-11-26).
  const wanted = (process.env.ORIENTATION ?? 'PORTRAIT').toUpperCase() as 'PORTRAIT' | 'LANDSCAPE';
  try {
    if ((await app.getOrientation()).toUpperCase() !== wanted) {
      await app.setOrientation(wanted);
    }
  } catch {
    // a device that cannot turn keeps its orientation
  }
  await settled(app);
  // A pop-up already in front (the app could not fetch its data while starting, so its first screen never came up -
  // Mobily on a BrowserStack Galaxy, TC-001, 2026-11-26) is asked to try again: one look, no waiting, at most 3 times.
  // A pop-up that comes up later, while a setup step waits for its control, is answered by waitPastAppErrors.
  for (let asked = 0; asked < 3 && (await dismissAppError(app)); asked += 1) {
    await settled(app);
  }
  if (await cancelSystemPasswordRequest(app)) {
    await settled(app);
  }
}

/** Settled = the screen read twice in a row the same; given at most 10 s (reading it takes seconds on an iPhone). */
async function settled(app: WebdriverIO.Browser): Promise<void> {
  let previous = '';
  const until = Date.now() + 10000;
  while (Date.now() < until) {
    const source = await app.getPageSource();
    rememberBuildTexts(source);
    if (source === previous) {
      return;
    }
    previous = source;
    await app.pause(500);
  }
}

/** Texts holding a version number ("PRE_PROD - 5.7 (6047)", "5.7") seen since the app last started. */
const buildTexts = new Set<string>();

function rememberBuildTexts(source: string): void {
  for (const match of source.matchAll(/(?:text|label|name|value)="([^"]{0,60}[0-9]+[.][0-9]+[^"]{0,30})"/g)) {
    buildTexts.add(match[1]);
  }
}

/** True when the app's build badge names the environment `part` ("PRE_PROD", "PreProd") - now, or at any moment since the
 * app last started. The badge shows its long text ("PRE_PROD - 5.7 (6047)") only for the first seconds after a start
 * and then only the version ("5.7"), so its text cannot be asserted at a later moment (Galaxy, 2026-11-27: a test read
 * "5.7" for 30 s). Compared by whole words without punctuation: "PROD" is not found in "PRE_PROD". */
export async function badgeShowed(part: string, timeoutMs = 15000, app: WebdriverIO.Browser = mobile()): Promise<boolean> {
  const plain = (text: string) => text.toLowerCase().split(/[^a-z0-9_]+/).map((word) => word.split('_').join(''));
  const wanted = plain(part).join('');
  const seen = () => [...buildTexts].some((text) => plain(text).includes(wanted));
  const until = Date.now() + timeoutMs;
  while (!seen() && Date.now() < until) {
    rememberBuildTexts(await app.getPageSource());
    if (!seen()) {
      await app.pause(500);
    }
  }
  return seen();
}

/** Answers an app error pop-up (a title "Error") if one is in front, and says whether it did - for setup steps and app
 * starts only: a fresh install on an environment the test phone cannot reach shows one over the first screen and
 * swallows every tap (Mobily on BrowserStack, 2026-11-25). "Try again" is tapped when the pop-up offers it: Cancel on
 * Mobily's "Unable to fetch data" closed the app itself (Galaxy, 2026-11-26). Else Cancel / Okay / OK. Inside a test's
 * own steps a pop-up stays a failure. */
export async function dismissAppError(app: WebdriverIO.Browser = mobile()): Promise<boolean> {
  const title = app.isIOS ? '~Error' : "//*[@text='Error']";
  if (!(await app.$(title).isExisting())) {
    return false;
  }
  const retry = app.isIOS
    ? '-ios predicate string:type == "XCUIElementTypeButton" AND (label == "Try again" OR label == "Retry")'
    : "//*[@text='Try again' or @text='TRY AGAIN' or @text='Retry' or @text='RETRY']";
  const close = app.isIOS
    ? '-ios predicate string:type == "XCUIElementTypeButton" AND (label == "Cancel" OR label == "Okay" OR label == "OK")'
    : "//*[@text='Cancel' or @text='Okay' or @text='OK' or @text='CANCEL' or @text='OKAY']";
  for (const [selector, what] of [[retry, 'asked an app error pop-up to try again'], [close, 'closed an app error pop-up']]) {
    const button = app.$(selector);
    if (await button.isExisting()) {
      console.log(`Setup ${what} before continuing.`);
      await button.click();
      return true;
    }
  }
  return false;
}

const ERROR_TITLE_ANDROID = "//*[@text='Error' or @text='error' or @text='ERROR']";
const RETRY_ANDROID = "//*[@text='Try again' or @text='Try Again' or @text='TRY AGAIN' or @text='Retry' or @text='RETRY']";
const RETRY_IOS = '-ios predicate string:type == "XCUIElementTypeButton" AND (label ==[c] "Try again" OR label ==[c] "Retry")';

/** Setup, and a case's first check on a screen the app opens on: waits for `control` to be displayed, closing any app error pop-up that comes up meanwhile - "Try again"
 * first (the app re-reads what it could not fetch), Cancel / Okay after a few tries. The pop-up can come at any moment
 * after the app opens (Mobily "Unable to fetch data" on Pre-Prod, 2026-11-26), not only right at start. */
/** iOS can put its own password request over the app while a setup step waits ("Enter Password for ..." with Cancel
 * and OK, and the keyboard up - seen on a BrowserStack iPhone 15, 2026-11-27: the setup then waited 60 s for a control
 * that was behind it). It is not the app's: Cancel is pressed. Says whether it did. */
export async function cancelSystemPasswordRequest(app: WebdriverIO.Browser = mobile()): Promise<boolean> {
  if (!app.isIOS) {
    return false;
  }
  const request = app.$('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Enter Password for"');
  if (!(await request.isExisting())) {
    return false;
  }
  const cancel = app.$('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cancel"');
  if (await cancel.isExisting()) {
    console.log('Setup cancelled an iOS password request that covered the app.');
    await cancel.click();
    return true;
  }
  return false;
}

/** True when the screen shows no text of its own: only layout containers and the build badge ("5.7"). An app that did not
 *  draw its first screen after a start looks like this (Mobily after an environment restart, Galaxy S26, 2026-11-28). */
async function screenIsBlank(app: WebdriverIO.Browser): Promise<boolean> {
  const source = await app.getPageSource();
  const texts = [...source.matchAll(/(?:text|label|content-desc|value)="([^"]+)"/g)].map((match) => match[1].trim()).filter(Boolean);
  // Text in another script (Arabic) is content; only a version-like text (the build badge) is not.
  return texts.every((text) => /^[A-Za-z_ ,-]{0,14}v?\d+[.]\d+([.]\d+)?( ?\(\d+\))?$/.test(text.replace(/[^ -~]/g, '').trim()) && /[ -~]/.test(text));
}

export async function waitPastAppErrors(
  control: ChainablePromiseElement, timeoutMs = 60000, app: WebdriverIO.Browser = mobile(),
): Promise<void> {
  const title = app.isIOS ? '~Error' : ERROR_TITLE_ANDROID;
  const blankMs = Number(process.env.BLANK_SCREEN_RESTART_MS) || 25000;
  let retries = 0;
  let restarts = 0;
  let blankSince = 0;
  await app.waitUntil(async () => {
    if (await control.isDisplayed()) {
      return true;
    }
    if (await cancelSystemPasswordRequest(app)) {
      return false;
    }
    if (await app.$(title).isExisting()) {
      const retry = app.$(app.isIOS ? RETRY_IOS : RETRY_ANDROID);
      if (retries < 3 && (await retry.isExisting())) {
        retries += 1;
        console.log(`Setup pressed "Try again" on an app error pop-up (${retries}).`);
        await retry.click();
      } else {
        await dismissAppError(app);
      }
      blankSince = 0;
      return false;
    }
    // Nothing drawn for a while (no pop-up either): the app did not start properly, so it is started again, twice at most.
    if (restarts < 2 && (await screenIsBlank(app))) {
      blankSince ||= Date.now();
      if (Date.now() - blankSince > blankMs) {
        restarts += 1;
        blankSince = 0;
        console.log(`Setup started the app again: its screen stayed blank (${restarts}).`);
        const id = await appId();
        await app.terminateApp(id);
        await app.activateApp(id);
        await waitForAppStart(app);
      }
    } else {
      blankSince = 0;
    }
    return false;
  }, { timeout: timeoutMs + 40000, interval: 1000, timeoutMsg: `Setup control not displayed after ${timeoutMs} ms` });
}

const OK_BUTTON = (app: WebdriverIO.Browser): string => (app.isIOS
  ? '-ios predicate string:type == "XCUIElementTypeButton" AND (label == "OK" OR label == "Okay")'
  : "//*[@text='OK' or @text='Okay' or @text='OKAY']");

/** For a step whose expected result is an error without quoting its wording ("an authentication error is shown"): waits
 * until one of `messages` shows or the app's own error pop-up comes up, whatever it says, and returns the text shown.
 * The pop-up is closed so the next checks see the screen behind it. When the case quotes the message, assert that text
 * instead of calling this. */
export async function waitForErrorMessage(
  messages: ChainablePromiseElement[] = [], timeoutMs = 30000, app: WebdriverIO.Browser = mobile(),
): Promise<string> {
  const title = app.isIOS ? '~Error' : ERROR_TITLE_ANDROID;
  let shown = '';
  await app.waitUntil(async () => {
    for (const message of messages) {
      if (await message.isDisplayed()) {
        shown = await message.getText();
        return true;
      }
    }
    if (await app.$(title).isExisting()) {
      // The texts of the screen in order, the one after the title is the message: an XPath "following::" axis breaks the
      // phones' XPath engine on BrowserStack (ClassCastException, TC-007 2026-11-26).
      const texts: string[] = [];
      for (const view of await app.$$(app.isIOS ? '-ios class chain:**/XCUIElementTypeStaticText' : 'android.widget.TextView')) {
        texts.push(await view.getText());
      }
      const at = texts.findIndex((text) => text.trim().toLowerCase() === 'error');
      shown = at >= 0 && at + 1 < texts.length ? texts[at + 1] : 'Error';
      await dismissAppError(app);
      return true;
    }
    // The app's own pop-up with only a message and OK, under another wording than the one captured (the iPhone showed
    // "Username or Password not correct." where the capture read "Oops! Your username or password is incorrect.", so
    // the test waited 30 s in front of the very error it was waiting for - Somya's TC-007, 2026-11-28).
    if (await app.$(OK_BUTTON(app)).isDisplayed()) {
      const texts: string[] = [];
      for (const view of await app.$$(app.isIOS ? '-ios class chain:**/XCUIElementTypeStaticText' : 'android.widget.TextView')) {
        texts.push((await view.getText()).trim());
      }
      const said = texts.filter((text) => /\b(not|no|incorrect|invalid|wrong|error|fail\w*|sorry|unable|oops|try again|denied|expired|blocked)\b/i.test(text));
      const at = texts.findIndex((text) => /^ok(ay)?$/i.test(text));
      shown = said.length > 0 ? said[said.length - 1] : (at > 0 ? texts[at - 1] : 'a pop-up with OK');
      return true;
    }
    return false;
  }, { timeout: timeoutMs, interval: 500, timeoutMsg: `No error message shown after ${timeoutMs} ms` });
  console.log(`The app showed the error: ${shown}`);
  // The message can sit on the app's own pop-up with an OK button and no "Error" title (the iPhone's wrong-login
  // message): closed too, or the checks that follow see the pop-up, not the screen (TC-007 on the iPhone, 2026-11-27).
  // Only a pop-up's OK: a screen's own close button (the OTP screen has one) would leave the screen whose staying the
  // case goes on to check, after an error shown on the screen itself.
  const ok = app.$(OK_BUTTON(app));
  if (await ok.isDisplayed()) {
    await ok.click();
  }
  return shown;
}

/** Waits until one of the elements is displayed: a screen is recognised by any of several of its controls, because its
 * content can differ between environments and accounts (iPhone Home on Pre-Prod, 2026-11-26). */
export async function waitForAny(elements: ChainablePromiseElement[], timeout = 30000): Promise<void> {
  const selectors = await Promise.all(elements.map(async (element) => String(await element.selector)));
  await mobile().waitUntil(async () => {
    for (const element of elements) {
      if (await element.isDisplayed()) {
        return true;
      }
    }
    return false;
  }, { timeout, interval: 500, timeoutMsg: `none of these was displayed after ${timeout}ms: ${selectors.join(' | ')}` });
}

/** Taps `control` and waits for `next` (one element, or any of a list) to be displayed, tapping again (up to `tries`
 * times) when the tap was lost. An app error pop-up that came up meanwhile is answered before the next try. For the
 * app's floating build badge use tapRepeatedly instead. */
export async function tapUntil(
  control: ChainablePromiseElement, next: ChainablePromiseElement | ChainablePromiseElement[], tries = 3, waitMs = 15000,
): Promise<void> {
  const app = mobile();
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    await control.waitForDisplayed();
    await control.click();
    try {
      await (Array.isArray(next) ? waitForAny(next, waitMs) : next.waitForDisplayed({ timeout: waitMs }));
      return;
    } catch (error) {
      if (attempt === tries) throw error;
      if (await dismissAppError(app)) continue;
      // The tap worked and the screen moved on, but `next` is not on it (a renamed id): that is the failure to report,
      // not "control not displayed" from a second tap (Q-Telecom app v2). An animated control (a flipping badge) is
      // briefly not displayed: it gets 5 s to show again before the screen counts as moved on.
      try {
        await control.waitForDisplayed({ timeout: 5000 });
      } catch {
        // The screen moved on, so the tap was taken: a slow server (a login that answers after 20 s) gets one more
        // wait for `next` instead of a failure a moment before the screen arrives (iPhone TC-006, 2026-11-27).
        try {
          await (Array.isArray(next) ? waitForAny(next, waitMs) : next.waitForDisplayed({ timeout: waitMs }));
          return;
        } catch {
          throw error;
        }
      }
    }
  }
}

/** One tap of a route: `repeat` for a control that must be tapped again and again (the floating build badge). */
export interface RouteStep {
  control: () => ChainablePromiseElement;
  repeat?: boolean;
}

/** How long a route's control may stay away before a later control that IS on the screen is taken instead. */
const ROUTE_SKIP_AFTER_MS = Number(process.env.ROUTE_SKIP_AFTER_MS) || 6000;

/** Where the app is on a route: 0 when the first control is displayed; the number of taps to skip when the first stays
 * away and a later one is displayed; `rest.length` when only a sign of the destination is. App error pop-ups that come
 * up meanwhile are answered like in waitPastAppErrors. */
async function routePosition(
  rest: RouteStep[], signs: ChainablePromiseElement[], timeoutMs = 60000, app: WebdriverIO.Browser = mobile(),
): Promise<number> {
  const title = app.isIOS ? '~Error' : ERROR_TITLE_ANDROID;
  const started = Date.now();
  let retries = 0;
  let position = 0;
  await app.waitUntil(async () => {
    if (await rest[0].control().isDisplayed()) {
      position = 0;
      return true;
    }
    if (await cancelSystemPasswordRequest(app)) {
      return false;
    }
    if (await app.$(title).isExisting()) {
      const retry = app.$(app.isIOS ? RETRY_IOS : RETRY_ANDROID);
      if (retries < 3 && (await retry.isExisting())) {
        retries += 1;
        console.log(`Setup pressed "Try again" on an app error pop-up (${retries}).`);
        await retry.click();
      } else {
        await dismissAppError(app);
      }
      return false;
    }
    if (Date.now() - started < ROUTE_SKIP_AFTER_MS) {
      return false;
    }
    for (let later = 1; later < rest.length; later += 1) {
      if (await rest[later].control().isDisplayed()) {
        position = later;
        return true;
      }
    }
    for (const sign of signs) {
      if (await sign.isDisplayed()) {
        position = rest.length;
        return true;
      }
    }
    return false;
  }, { timeout: timeoutMs, interval: 1000, timeoutMsg: `Setup control not displayed after ${timeoutMs} ms: ${String(await rest[0].control().selector)}` });
  return position;
}

/** Walks the taps recorded when a screen was captured, ending on that screen (`signs`: controls only it shows; any one
 * of them is enough). An app does not show every screen of the recorded walk every time - a language already chosen is
 * not asked again after the app restarts itself - so a tap whose control stays away while a later tap's control is on
 * the screen is skipped, and a tap counts as taken when ANY later control (or a sign) that was not there before shows. */
export async function walkRoute(steps: RouteStep[], signs: ChainablePromiseElement[] = []): Promise<void> {
  let index = 0;
  while (index < steps.length) {
    const skipped = await routePosition(steps.slice(index), signs);
    if (skipped > 0) {
      console.log(`Setup skipped ${Math.min(skipped, steps.length - index)} recorded tap(s) the app did not ask for.`);
    }
    index += skipped;
    if (index >= steps.length) {
      break;
    }
    const control = steps[index].control();
    const targets: ChainablePromiseElement[] = [];
    for (const element of [...steps.slice(index + 1).map((step) => step.control()), ...signs]) {
      if (!(await element.isDisplayed())) {
        targets.push(element);
      }
    }
    if (steps[index].repeat && index + 1 < steps.length) {
      await tapRepeatedly(control, steps[index + 1].control());
    } else if (targets.length > 0) {
      await tapUntil(control, targets);
    } else {
      await control.waitForDisplayed();
      await control.click();
    }
    index += 1;
  }
  if (signs.length > 0) {
    await waitForAny(signs);
  }
}
