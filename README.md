# IntelliQ Generated Appium Tests

3 generated mobile test script(s), one test per test case, named with the test case id.
The same tests run on Android and iOS.

## Prerequisites

- Node.js 18+
- BrowserStack credentials (real devices), or a local Appium 2 server with the UiAutomator2 / XCUITest driver

## Project Structure

```
tests/        # One spec per test case (TC id in the file name and it() title)
pages/        # Screen objects; all locators live here
utils/testData.ts  # Reads test-data/test-data.json; TEST_DATA_<KEY> overrides any value
test-data/    # test-data.json: the values the test cases supply (see Test Data below)
wdio.conf.ts  # Platform, device and app from the environment; spec + Allure reporters
.env.example  # PLATFORM, DEVICE_NAME, APP, BrowserStack user; secrets are never included; IGNORE_HTTPS_ERRORS=true (testing only) opens a web application whose certificate the browser does not trust
```

## Running Tests

```bash
npm install
export PLATFORM=android DEVICE_NAME='Samsung Galaxy S23' PLATFORM_VERSION=13.0 APP='bs://...'
export BROWSERSTACK_USERNAME='...' BROWSERSTACK_ACCESS_KEY='...' APP_USERNAME='...' APP_PASSWORD='...'
npx wdio run ./wdio.conf.ts
```

A `.env` file (never committed - see `.gitignore`) works the same as exporting
these in your shell; `wdio.conf.ts` loads it automatically.

Set `PLATFORM=ios` (and an iOS device and app) to run the same tests on iOS.
Set `MAX_INSTANCES` to the number of parallel BrowserStack sessions your plan allows (default 2; 1 locally).
Every run writes Allure results to `allure-results/`.

### Mobile app and a web application in one test

A test that also uses a web application (for example an OTP portal) runs
the app and a browser together: set `WEB_BROWSER=chrome` and the web
application's `APP_URL_<KEY>` / `APP_USERNAME_<KEY>` / `APP_PASSWORD_<KEY>`.
Chrome must be installed; WebdriverIO fetches its driver on the first run.
`WEB_HEADLESS=true` runs Chrome without a window. Tests reach the two through
`utils/apps.ts` (`mobile()` and `web()`). This runs on a local device; it is
not supported on BrowserStack yet.

### Testing an app already on the device

For a system app (e.g. Android Settings) or one you installed yourself,
leave `APP` blank and set `APP_PACKAGE`/`APP_ACTIVITY` instead - the app is
attached to as it already is, never reinstalled or reset:

```bash
export APP_PACKAGE=com.android.settings APP_ACTIVITY=.Settings
```

### Using a local Appium server you already started

By default this project starts its own Appium server, using the Appium
already installed on your machine's `PATH` (install it once with
`npm install -g appium`, plus `appium driver install uiautomator2` /
`xcuitest` - nothing project-specific). If you would rather point at a
server you started yourself (`appium --port 4723`), set:

```bash
export USE_RUNNING_APPIUM_SERVER=true APPIUM_PORT=4723
```

## Installing Without Internet

On a machine with internet, fill a package cache with Intelli-Q's
`python -m scripts.prefill_npm_cache --cache <folder>` (or run `npm install --cache <folder>` in this
project), copy the folder across, then install from it only:

```bash
npm install --offline --cache <folder>
```

## Test Data

The tests never contain the values the test cases supply: they read them from
`test-data/test-data.json` through `utils/testData.ts` (`testData.get('key')`).

- **Edit a value**: change it in `test-data/test-data.json`. Keys starting with `_` are notes
  (`_sources` names the case, step and field of each key) and are not read.
- **Override for one run**: set `TEST_DATA_<KEY>` (the key in capitals), for example
  `TEST_DATA_TC_001_CUSTOMER_NAME='Another Name'`. The environment always wins over the file.
  A JSON list in the variable (`'["a","b"]'`) replaces a pool.
- **Pools**: write a list instead of one value, for example
  `"tc_005_msisdn": ["0551000001", "0551000002", "0551000003"]`. The test code does not change:
  each run picks one value. `TEST_DATA_TC_005_MSISDN_INDEX=2` picks the third; without it, each
  parallel worker takes a different value (Playwright's worker slot, WebdriverIO's worker number),
  shifted by `TEST_DATA_POOL_OFFSET`.
- **Reset lines**: a test that changes a line's state (suspend, resume, order) leaves it changed.
  Before running again either put the line back in the application, or move the run on to the next
  value with `TEST_DATA_POOL_OFFSET=1` (2, 3...), or edit the pool to hold only lines in the state the
  test expects.
- **Hidden values** (passwords, OTP bypass codes, card numbers, ID numbers): never written to the
  project. Set each `TEST_DATA_<KEY>` listed in `.env.example` in your shell, `.env` or CI secrets;
  a test that needs one stops with a message naming the variable when it is not set.
- The file is read from `TEST_DATA_FILE` when that is set, so one project can switch between data
  sets (for example a staging and a UAT file).

| Key | Test case | Step | Field | Kind |
| --- | --- | --- | --- | --- |
| `tc_001_username` | TC-001 | 2 | Username | value |
