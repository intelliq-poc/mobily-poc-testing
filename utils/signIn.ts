import { fetchOtp } from './otp';
import { appId, closeKeyboard, mobile, tapRepeatedly, tapUntil, waitForAppStart } from './apps ';

// Locators captured from the Mobily Android app (com.mobily.activity), Pre-Prod 5.7.
const ANDROID = {
  // The floating build badge shows "PROD - 5.7 (6047)", or only its version ("5.7") until it widens.
  badge: "(//android.widget.TextView[contains(@text,'PROD - ')] | "
    + "//android.widget.TextView[contains(@text,'.') and translate(@text,'0123456789.','')=''])[1]",
  environmentUrls: "//*[@resource-id='com.mobily.activity:id/cardEnvironmentUrl']",
  selectedEnvironment: "//*[@resource-id='com.mobily.activity:id/txtSelectedEnvironment']",
  preProd: "//android.widget.RadioButton[starts-with(@text,'PRE_PROD')]",
  done: "//*[@resource-id='com.mobily.activity:id/tvDone']",
  forceQuit: "//*[@resource-id='com.mobily.activity:id/txtForceQuite']",
  configurations: "//*[@resource-id='com.mobily.activity:id/lblConfiguration']",
  disableFda: "//*[@resource-id='com.mobily.activity:id/toggleDisableFda']",
  configurationsBack: "//*[@resource-id='com.mobily.activity:id/txtBack']",
  closeAlphaKit: "//*[@resource-id='com.mobily.activity:id/rlFooter']",
  english: "//*[@resource-id='com.mobily.activity:id/englishLnBtn']",
  skip: "//*[@resource-id='com.mobily.activity:id/btnSkip']",
  start: "(//*[@content-desc='Start']/ancestor::*[@clickable='true'])[last()]",
  login: "(//*[@text='LOGIN']/ancestor::*[@clickable='true'])[last()]",
  username: "(//*[@text='Username']/following-sibling::*[1]/descendant-or-self::android.widget.EditText)[1]",
  password: "(//*[@text='Password']/following-sibling::*[1]/descendant-or-self::android.widget.EditText)[1]",
  codeField: '//android.widget.EditText',
  // The iPhone code screen has no text field to type into: its number keyboard is up, and each digit is a key.
  iosDigitKey: (digit: string) => `//XCUIElementTypeKey[@name='${digit}']`,
  progress: "//*[@resource-id='com.mobily.activity:id/progress_bar']",
  close: "//android.widget.ImageView[@content-desc='Close']",
  verifyEmailPrompt: "//*[contains(@text,'locked out')]", // its Close icon is the one to tap; the code screen has a Close too
  // Signed in: any of the dashboard's own texts. The bill's PAY button alone was not enough - it is not there when no bill is
  // due, and the dashboard showed with only "Hala," and the package card (Galaxy S26, 2026-11-28).
  dashboard: "//*[@text='PAY' or starts-with(@text,'Hala') or starts-with(@text,'MOBILY FIBER') or contains(@text,'PACKAGE')]",
};

// The same steps on the Mobily iPhone app (5.7.1), from its captured screens: the Android ids above find nothing there.
const IOS: typeof ANDROID = {
  // The floating badge reads "📍PROD, v5.7.1 (2487)📍" or "📍PreProd, ...".
  badge: "//XCUIElementTypeButton[contains(@name,'📍')]",
  environmentUrls: "//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label='Environment URLs']]",
  selectedEnvironment: '(//XCUIElementTypeTextField)[1]',
  preProd: "//XCUIElementTypeCell[.//XCUIElementTypeStaticText[starts-with(@label,'PreProd - ')]]",
  done: "//XCUIElementTypeButton[@name='Done']",
  forceQuit: "//XCUIElementTypeButton[@name='Force quit now']",
  configurations: "//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label='Configurations']]",
  disableFda: "//XCUIElementTypeSwitch[contains(@name,'FDA')]",
  configurationsBack: "//XCUIElementTypeButton[@name='BACK' or @name='Back']",
  closeAlphaKit: "//XCUIElementTypeButton[contains(@name,'Close AlphaKit')]",
  english: "//XCUIElementTypeButton[@name='English']",
  skip: "//XCUIElementTypeButton[@name='SKIP']",
  start: "//XCUIElementTypeButton[@name='Start']",
  // A button on the Start screen, a text inside the button on the login form.
  login: "(//XCUIElementTypeButton[@name='LOGIN'] | //XCUIElementTypeStaticText[@name='LOGIN'])[last()]",
  username: "//XCUIElementTypeTextField[@placeholderValue='Username']",
  password: "//XCUIElementTypeSecureTextField[@placeholderValue='Password']",
  codeField: '//XCUIElementTypeTextField',
  iosDigitKey: ANDROID.iosDigitKey,
  progress: '//XCUIElementTypeActivityIndicator',
  close: "//XCUIElementTypeButton[@name='Close' or @name='close']",
  verifyEmailPrompt: "//*[contains(@name,'locked out')]",
  dashboard: "//*[@name='PAY' or starts-with(@name,'Hala') or starts-with(@name,'MOBILY FIBER')]",
};

// The locators of the platform the session runs on.
const L = new Proxy(ANDROID, { get: (_target, key: keyof typeof ANDROID) => (mobile().isIOS ? IOS : ANDROID)[key] });

const STEP_MS = Number(process.env.SIGN_IN_STEP_MS) || 15000;

async function shown(xpath: string, ms = 1500): Promise<boolean> {
  try {
    await mobile().$(xpath).waitForDisplayed({ timeout: ms });
    return true;
  } catch {
    return false;
  }
}

async function tap(xpath: string, ms = STEP_MS): Promise<void> {
  const element = mobile().$(xpath);
  await element.waitForDisplayed({ timeout: ms });
  await element.click();
}

async function tapIfShown(xpath: string, ms = 1500): Promise<boolean> {
  if (!(await shown(xpath, ms))) return false;
  await mobile().$(xpath).click();
  return true;
}

/** A fresh install opens on PROD, which the test phone cannot reach: choose PRE_PROD and restart the app. */
export async function ensurePreProd(): Promise<void> {
  const badge = mobile().$(L.badge);
  if (!(await shown(L.badge, 5000))) return;
  const shows = mobile().isIOS ? String(await badge.getAttribute('name')) : await badge.getText();
  if (shows.startsWith('PRE_PROD') || shows.includes('PreProd')) {
    await ensureFdaDisabled();
    return;
  }
  // A badge showing only its version does not say which environment the build is on: the switch below is safe to repeat.
  // The floating badge can swallow its first tap, so each tap that opens a screen is repeated until it opens.
  await tapRepeatedly(badge, mobile().$(L.environmentUrls));
  await tapUntil(mobile().$(L.environmentUrls), mobile().$(L.selectedEnvironment));
  await tapUntil(mobile().$(L.selectedEnvironment), mobile().$(L.preProd));
  await tap(L.preProd);
  await tap(L.done);
  await tap(L.forceQuit);
  const id = await appId();
  await mobile().activateApp(id);
  await waitForAppStart();
  await ensureFdaDisabled();
}

/** Pre-Prod signs a customer in only with AlphaKit's "Disable FDA" on (off on a fresh install); without it the code is
 * accepted and the app answers "Digital dashboard is not available for this account". Turns it on and closes AlphaKit. */
async function ensureFdaDisabled(): Promise<void> {
  const badge = mobile().$(L.badge);
  if (!(await shown(L.badge, 15000))) return;
  await tapRepeatedly(badge, mobile().$(L.configurations));
  await tapUntil(mobile().$(L.configurations), mobile().$(L.disableFda));
  const toggle = mobile().$(L.disableFda);
  const on = mobile().isIOS ? String(await toggle.getAttribute('value')) === '1' : (await toggle.getAttribute('checked')) === 'true';
  if (!on) await toggle.click();
  await tapUntil(mobile().$(L.configurationsBack), mobile().$(L.closeAlphaKit));
  await tapUntil(mobile().$(L.closeAlphaKit), badge);
}

/** Waits for the code screen after LOGIN. Pre-Prod can take well over 20 s to answer a login, and the screen then arrived a
 * moment after a short wait had given up (Galaxy S26, 2026-11-28). A progress dialog can also sit over the code screen and
 * hide it from the device: after a few seconds of it, Back closes the dialog - once. */
async function waitForCodeField(): Promise<void> {
  const app = mobile();
  const started = Date.now();
  let closedProgress = false;
  await app.waitUntil(
    async () => {
      if (await shown(app.isIOS ? L.iosDigitKey('1') : L.codeField, 1000)) return true;
      if (!closedProgress && Date.now() - started > 6000 && (await shown(L.progress, 500))) {
        closedProgress = true;
        await app.back();
      }
      return false;
    },
    { timeout: Number(process.env.CODE_SCREEN_WAIT_MS) || 60000, timeoutMsg: 'The app did not show its code screen after LOGIN.' },
  );
}

/** Signs the customer in: Pre-Prod, login, the code from the QA portal, then the prompts up to the dashboard. */
export async function signInWithOtp(): Promise<void> {
  const username = process.env.APP_USERNAME ?? '';
  const password = process.env.APP_PASSWORD ?? '';
  const msisdn = process.env.APP_MSISDN ?? '';
  if (!username || !password || !msisdn) {
    throw new Error('Set APP_USERNAME, APP_PASSWORD and APP_MSISDN in .env: the sign-in needs them.');
  }
  const app = mobile();
  if (await shown(L.dashboard, 3000)) return; // already signed in
  await ensurePreProd();
  // The app takes a while to show its first screen after a restart: handle whatever screen comes (language,
  // notifications, home, start) until the login form shows, or the customer turns out to be signed in already.
  let signedIn = false;
  await app.waitUntil(
    async () => {
      if (await shown(L.dashboard, 300)) {
        signedIn = true;
        return true;
      }
      if (await shown(L.username, 300)) return true;
      if (await tapIfShown(L.english, 300)) return false;
      if (await tapIfShown(L.skip, 300)) return false;
      if (await tapIfShown(L.login, 300)) return false; // on the Start screen this opens the login form
      await tapIfShown(L.start, 300);
      return false;
    },
    { timeout: 120000, timeoutMsg: 'The app did not reach its login form.' },
  );
  if (signedIn) return;
  await app.$(L.username).waitForDisplayed({ timeout: STEP_MS });
  await app.$(L.username).setValue(username);
  await app.$(L.password).setValue(password);
  await closeKeyboard();
  await tap(L.login); // submits: the app texts the code now
  await enterLoginOtp();
  await closePostLoginPrompts();
}

/** The code step alone, after the tap that makes the app text the code: reads it from the QA portal and types it into the
 * code screen's input. The "Enter the 4-digits sent to ..." text above the boxes takes no input, and the app submits the
 * code itself after the last digit. */
export async function enterLoginOtp(): Promise<void> {
  const msisdn = process.env.APP_MSISDN ?? '';
  if (!msisdn) throw new Error('Set APP_MSISDN in .env: the code is read for that number.');
  // Read the code from the portal while the app moves to its code screen; it is valid for one minute.
  const code = fetchOtp(msisdn);
  code.catch(() => undefined); // a failure is reported where the code is awaited
  await waitForCodeField();
  await typeCode(await code);
}

async function typeCode(code: string): Promise<void> {
  if (!mobile().isIOS) {
    await mobile().$(L.codeField).setValue(code);
    return;
  }
  for (const digit of code) await tap(L.iosDigitKey(digit));
}

/** After a valid code the app shows, a moment later and in no fixed order, a notifications prompt and a "verify your
 * email" prompt before the dashboard. Closes each as it comes and returns when the dashboard shows: a one-shot "close it
 * if it is shown" would run before the prompt has appeared. */
export async function closePostLoginPrompts(): Promise<void> {
  // The dashboard counts only once it has stayed clear of prompts for a moment: on the iPhone the notifications prompt
  // came a few seconds after the dashboard, over it, and the dashboard's texts behind it still read as shown.
  const settleMs = Number(process.env.PROMPT_SETTLE_MS) || 4000;
  let clearSince = 0;
  await mobile().waitUntil(
    async () => {
      // A prompt is answered before the dashboard behind it counts: the dashboard shows through the "verify your email" one.
      if (await tapIfShown(L.skip, 500)) {
        clearSince = 0;
        return false;
      }
      if (await shown(L.verifyEmailPrompt, 500)) {
        await tapIfShown(L.close, 500);
        clearSince = 0;
        return false;
      }
      if (!(await shown(L.dashboard, 1000))) {
        clearSince = 0;
        return false;
      }
      clearSince = clearSince || Date.now();
      return Date.now() - clearSince >= settleMs;
    },
    { timeout: 60000, timeoutMsg: 'The dashboard did not show after the code was entered.' },
  );
}
