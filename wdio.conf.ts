import 'dotenv/config';
import { driver, multiRemoteBrowser } from '@wdio/globals';

// Platform, device, app and BrowserStack access come from the environment
// (see .env.example), so the same tests run on Android and iOS.
const platform = (process.env.PLATFORM ?? 'android').toLowerCase();
const onBrowserStack = Boolean(process.env.BROWSERSTACK_USERNAME);
// Parallel sessions: MAX_INSTANCES, else 2 on BrowserStack and 1 on a local
// Appium server (one device).
const maxInstances = Number(process.env.MAX_INSTANCES) || (onBrowserStack ? 2 : 1);

const capability: Record<string, unknown> = platform === 'ios'
  ? { platformName: 'iOS', 'appium:automationName': 'XCUITest' }
  : { platformName: 'Android', 'appium:automationName': 'UiAutomator2' };
// Portrait unless ORIENTATION says otherwise: a device that starts in landscape opens Android's full-screen keyboard on a
// field tap, which hides the whole screen from the test (Q-Telecom demo on a BrowserStack Galaxy, 2026-11-26).
capability['appium:orientation'] = (process.env.ORIENTATION ?? 'PORTRAIT').toUpperCase();
capability['appium:deviceName'] = process.env.DEVICE_NAME;
capability['appium:platformVersion'] = process.env.PLATFORM_VERSION;
// Two ways to reach the app under test: APP_PACKAGE + APP_ACTIVITY attaches
// to an app already on the device (a system app, or one already installed)
// without reinstalling or resetting it; APP installs and launches a build
// (a local .apk/.ipa path, or a BrowserStack app id, bs://...).
if (process.env.APP_PACKAGE && process.env.APP_ACTIVITY) {
  capability['appium:appPackage'] = process.env.APP_PACKAGE;
  capability['appium:appActivity'] = process.env.APP_ACTIVITY;
  capability['appium:noReset'] = true;
  // noReset leaves the app exactly where the previous session's test left
  // it (mid-navigation, not its home screen) - forceAppLaunch makes each
  // new session actually restart the app at appActivity's entry point,
  // instead of just bringing whatever screen it was last on to the front.
  capability['appium:forceAppLaunch'] = true;
} else if (platform !== 'ios' && process.env.APP_PACKAGE && !process.env.APP) {
  // An installed Android app by its package alone: UiAutomator2 finds its launch activity.
  capability['appium:appPackage'] = process.env.APP_PACKAGE;
  capability['appium:noReset'] = true;
  capability['appium:forceAppLaunch'] = true;
} else if (platform === 'ios' && process.env.BUNDLE_ID && !process.env.APP) {
  // An iOS app already on the device, opened by its bundle id.
  capability['appium:bundleId'] = process.env.BUNDLE_ID;
} else {
  capability['appium:app'] = process.env.APP;
}
// System pop-ups (iOS notification / permission alerts, Android runtime permissions) are handled here, never by the
// tests: an iPhone alert covered the app's first screen. AUTO_HANDLE_ALERTS=false turns this off.
// On iOS only the system's permission alerts are answered (see the before hook): appium:autoDismissAlerts would also
// close the app's own alerts ("Invalid username or password") before a test could check them.
const handleAlerts = process.env.AUTO_HANDLE_ALERTS !== 'false';
if (handleAlerts && platform !== 'ios') capability['appium:autoGrantPermissions'] = true;
// Every iOS permission request has a "Don't Allow" button; an app's own alert ("Invalid password", "Not now") has not.
// "Don't Allow" (any apostrophe), "Ask App Not to Track", Arabic - never the app's own "Done".
const SYSTEM_PASSWORD_REQUEST = 'type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Enter Password for"';
const SYSTEM_DENY = '**/XCUIElementTypeAlert/**/XCUIElementTypeButton[`(label BEGINSWITH[c] "Don" AND NOT label BEGINSWITH[c] "Done") OR label == "Ask App Not to Track" OR label BEGINSWITH "عدم السماح"`]';

/** Answers "Don't Allow" to iOS system permission alerts that come up within `waitMs` (the app starting, a tap on an
 * app button such as ENABLE notifications); the app's own alerts stay for the test to check. */
let answering = false; // the "Don't Allow" tap is a click too: not checked again after itself
async function dismissSystemAlerts(app: WebdriverIO.Browser, waitMs: number): Promise<void> {
  if (answering) return;
  answering = true;
  try {
    await answerSystemAlerts(app, Date.now() + waitMs);
  } finally {
    answering = false;
  }
}

async function answerSystemAlerts(app: WebdriverIO.Browser, end: number): Promise<void> {
  do {
    // An empty list, never an error, when no request is in front.
    const deny = (await app.findElements('-ios class chain', SYSTEM_DENY)) as unknown as Record<string, string>[];
    if (deny.length > 0) {
      const id = Object.values(deny[0])[0];
      console.log('Answered an iOS permission request: ' + (await app.getElementAttribute(id, 'label')));
      await app.elementClick(id);
      continue;
    }
    // iOS's own password request over the app ("Enter Password for ..." with Cancel and OK - a BrowserStack iPhone 15,
    // 2026-11-27 and 28: the first screen stayed hidden behind it and the test waited in vain): Cancel is pressed.
    const asked = (await app.findElements('-ios predicate string', SYSTEM_PASSWORD_REQUEST)) as unknown as Record<string, string>[];
    if (asked.length > 0) {
      const cancel = (await app.findElements('-ios predicate string', 'type == "XCUIElementTypeButton" AND label == "Cancel"')) as unknown as Record<string, string>[];
      if (cancel.length > 0) {
        console.log('Cancelled an iOS password request that covered the app.');
        await app.elementClick(Object.values(cancel[0])[0]);
        continue;
      }
    }
    await app.pause(400);
  } while (Date.now() < end);
}
if (onBrowserStack) {
  // BrowserStack reads the orientation from its own option, not appium:orientation (the Galaxy ran in landscape).
  capability['bstack:options'] = {
    projectName: 'IntelliQ Mobily POC', buildName: process.env.BUILD_NAME ?? 'local',
    deviceOrientation: (process.env.ORIENTATION ?? 'PORTRAIT').toLowerCase(),
  };
}

// Mobile + web in one test (a journey across the app and a web application,
// e.g. an OTP portal): WEB_BROWSER=chrome runs a WebdriverIO multiremote
// session with two instances, "mobile" (Appium) and "web" (the browser).
// Tests reach them through utils/apps.ts (mobile(), web()).
const webBrowser = (process.env.WEB_BROWSER ?? '').trim();
const appiumPort = Number(process.env.APPIUM_PORT) || 4723;
const webCapability: Record<string, unknown> = { browserName: webBrowser };
// Testing only: IGNORE_HTTPS_ERRORS=true opens a web application whose certificate the browser does not trust.
if (process.env.IGNORE_HTTPS_ERRORS === 'true') webCapability['acceptInsecureCerts'] = true;
if (process.env.WEB_HEADLESS === 'true' && webBrowser === 'chrome') {
  webCapability['goog:chromeOptions'] = { args: ['--headless=new', '--window-size=1366,900'] };
}
const multiremote = webBrowser !== '' && !onBrowserStack;

/** setValue on a control that is not itself editable fails with "invalid element state": a code screen's field is often
 *  captured by the label that names it ("Enter the 4 digits sent to ... field"), and the box that takes the digits is
 *  another element (Mobily's OTP screen, Galaxy S26, 2026-11-28). The text goes to the one editable field the screen shows
 *  instead; with none or several, the original error is raised as before. */
function useTheScreensEditableFieldWhenTheNamedControlIsNotEditable(app: WebdriverIO.Browser) {
  let retrying = false;
  type Command = (original: (...args: unknown[]) => Promise<unknown>, ...args: unknown[]) => Promise<unknown>;
  const register = app as unknown as { overwriteCommand: (name: string, command: Command, element: boolean) => void };
  register.overwriteCommand('setValue', async (original, ...args) => {
    try {
      return await original(...args);
    } catch (error) {
      if (retrying || !/invalid element state/i.test(String(error))) throw error;
      const fields = await app.$$(app.isIOS
        ? '-ios predicate string:type == "XCUIElementTypeTextField" OR type == "XCUIElementTypeSecureTextField"'
        : '//android.widget.EditText');
      const shown: WebdriverIO.Element[] = [];
      for (const field of fields) {
        if (await field.isDisplayed()) shown.push(field);
      }
      if (shown.length !== 1) throw error;
      retrying = true;
      try {
        return await shown[0].setValue(args[0] as string);
      } finally {
        retrying = false;
      }
    }
  }, true);
}

/** The screen and page source at a failure, also in the Allure results: the uploaded results then show Intelli-Q
 * what the phone showed. A failure here never hides the files already saved under screenshots/. */
async function attachToAllure(png: Buffer, source: string): Promise<void> {
  try {
    const allure = (await import('@wdio/allure-reporter')).default;
    await allure.addAttachment('screen-at-failure', png, 'image/png');
    await allure.addAttachment('page-source-at-failure', source, 'application/xml');
  } catch (error) {
    console.log('Could not add the failure screenshot to the Allure results: ' + String(error));
  }
}

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./tests/**/*.spec.ts'],
  maxInstances: multiremote ? 1 : maxInstances,
  // In multiremote the Appium port belongs to the mobile instance only - the
  // browser's own driver is started by WebdriverIO.
  capabilities: (multiremote
    ? {
        mobile: { hostname: '127.0.0.1', port: appiumPort, capabilities: capability },
        web: { capabilities: webCapability },
      }
    : [capability]) as WebdriverIO.Config['capabilities'],
  ...(multiremote
    ? { services: process.env.USE_RUNNING_APPIUM_SERVER === 'true' ? [] : [['appium', { command: 'appium', args: { port: appiumPort } }]] }
    : onBrowserStack
    ? {
        user: process.env.BROWSERSTACK_USERNAME,
        key: process.env.BROWSERSTACK_ACCESS_KEY,
        services: ['browserstack'],
      }
    // USE_RUNNING_APPIUM_SERVER=true connects to a server you already
    // started yourself, instead of this service spawning its own; a spawned
    // one uses the Appium already installed on your PATH (not a project
    // dependency - see the Prerequisites section of the README), so this
    // still needs nothing beyond that to run locally.
    : process.env.USE_RUNNING_APPIUM_SERVER === 'true'
      ? { port: Number(process.env.APPIUM_PORT) || 4723, services: [] }
      : { port: Number(process.env.APPIUM_PORT) || 4723, services: [['appium', { command: 'appium' }]] }),
  // 'info' writes every command with its arguments - typed usernames and passwords in clear in the run log (Fable,
  // 2026-11-25). WDIO_LOG_LEVEL=info brings the full log back for debugging.
  logLevel: (process.env.WDIO_LOG_LEVEL ?? 'warn') as 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'silent',
  framework: 'mocha',
  // A case's setup (environment switch, relaunch, route) plus its steps can pass two minutes on a BrowserStack phone.
  mochaOpts: { ui: 'bdd', timeout: Number(process.env.TEST_TIMEOUT_MS) || 300000 },
  // Also the wait of every expect(...). A BrowserStack phone can take more than 15 s to show the app's first screen
  // (Somya's TC-008 on a Galaxy S26, 2026-11-25); WAIT_TIMEOUT_MS overrides it.
  waitforTimeout: Number(process.env.WAIT_TIMEOUT_MS) || 30000,
  reporters: ['spec', ['allure', { outputDir: 'allure-results' }]],
  // A failed test saves what the phone showed (screenshots/<test>.png and its page source): "the first screen did not
  // appear in 30 s" could not be told apart from a pop-up covering it (BrowserStack Galaxy S26, 2026-11-25).
  afterTest: async function (test: { title: string }, _context: unknown, result: { passed: boolean }) {
    if (result.passed) return;
    const app = multiremote ? multiRemoteBrowser.getInstance('mobile') : driver;
    if (!app) return;
    try {
      const fs = await import('fs');
      fs.mkdirSync('screenshots', { recursive: true });
      const name = test.title.replace(/[^A-Za-z0-9-]+/g, '_').slice(0, 80);
      const png = Buffer.from(await app.takeScreenshot(), 'base64');
      const source = await app.getPageSource();
      fs.writeFileSync(`screenshots/${name}.png`, png);
      fs.writeFileSync(`screenshots/${name}.xml`, source);
      await attachToAllure(png, source);
    } catch (error) {
      console.log('Could not save the failure screenshot: ' + String(error));
    }
  },
  // A failed "before" hook (the setup Intelli-Q wrote: environment switch, way to the start screen) saves the screen too:
  // "Setup control not displayed after 60000 ms" on an iPhone said nothing about what the phone showed (2026-11-27).
  afterHook: async function (
    test: { title?: string; parent?: string }, _context: unknown, result: { passed?: boolean; error?: unknown },
  ) {
    if (!result || result.passed !== false && !result.error) return;
    const app = multiremote ? multiRemoteBrowser.getInstance('mobile') : driver;
    if (!app) return;
    try {
      const fs = await import('fs');
      fs.mkdirSync('screenshots', { recursive: true });
      const name = ('setup_' + String(test.parent || test.title || 'hook')).replace(/[^A-Za-z0-9-]+/g, '_').slice(0, 80);
      const png = Buffer.from(await app.takeScreenshot(), 'base64');
      const source = await app.getPageSource();
      fs.writeFileSync(`screenshots/${name}.png`, png);
      fs.writeFileSync(`screenshots/${name}.xml`, source);
      await attachToAllure(png, source);
    } catch (error) {
      console.log('Could not save the setup failure screenshot: ' + String(error));
    }
  },
  before: async function () {
    // expect(...).toBeDisplayed() waits only 3 s by default: too short for an app that loads its screen after a
    // login or a tap. It now waits as long as the waits in the framework (WAIT_TIMEOUT_MS), re-checking twice a second.
    const { setOptions } = await import('expect-webdriverio');
    setOptions({ wait: Number(process.env.EXPECT_TIMEOUT_MS) || Number(process.env.WAIT_TIMEOUT_MS) || 30000, interval: 500 });
    const app = multiremote ? multiRemoteBrowser.getInstance('mobile') : driver;
    if (!app) return;
    if (!multiremote) useTheScreensEditableFieldWhenTheNamedControlIsNotEditable(app);
    if (handleAlerts && platform === 'ios') await dismissSystemAlerts(app, Number(process.env.SYSTEM_ALERT_WAIT_MS) || 6000);
    // Every test starts once the app has started and its first screen has settled (see utils/apps.ts).
    const { waitForAppStart } = await import('./utils/apps');
    await waitForAppStart(app);
  },
  // A tap can make iOS ask for a permission (ENABLE notifications): answered after each tap, like at the start.
  afterCommand: async function (commandName: string) {
    if (!handleAlerts || platform !== 'ios' || commandName !== 'elementClick') return;
    const app = multiremote ? multiRemoteBrowser.getInstance('mobile') : driver;
    if (app) await dismissSystemAlerts(app, Number(process.env.SYSTEM_ALERT_AFTER_TAP_MS) || 1000);
  },
  // Closes the app itself after the test, not the Appium session - the
  // runner still owns ending that (see the framework guide). Without this,
  // an app attached to via APP_PACKAGE is left open on whatever screen the
  // test ended on; forceAppLaunch cleans that up for the *next* run, but
  // nothing closes it if this is the last (or only) run.
  after: async function () {
    // Same condition as capability selection above - a stale/partial
    // APP_PACKAGE with no APP_ACTIVITY runs in APP mode, not attached-app
    // mode, and must not be used to terminate some unrelated app by name.
    if (process.env.APP_PACKAGE && process.env.APP_ACTIVITY) {
      // getInstance is typed as possibly undefined; with strict mode an unguarded call
      // did not compile (TS18048), so every generated Appium project failed tsc.
      const app = multiremote ? multiRemoteBrowser.getInstance('mobile') : driver;
      if (app) {
        await app.terminateApp(process.env.APP_PACKAGE);
      }
    }
  },
};
