import { chromium, type Browser, type Page } from 'playwright';

/**
 * The one-time code the app sent to `msisdn`, read from the QA Test Portal. Call it right after the app has asked for
 * the code (the screen shows its code field), then type the result into that field. The code is valid for one minute.
 * Settings (project .env): QA_PORTAL_URL, QA_PORTAL_USERNAME, QA_PORTAL_PASSWORD, QA_PORTAL_ENVIRONMENT,
 * QA_PORTAL_SYSTEM, QA_PORTAL_VERIFY_TLS, OTP_WAIT_MS, OTP_PORTAL_STEP_MS, OTP_PREWARM.
 */
const POLL_MS = 3000;

// The portal shows Saudi time (UTC+3). A code is valid for a minute; one a little older may still be the one on screen.
const PORTAL_UTC_OFFSET_HOURS = 3;
const MAX_AGE_SECONDS = 75;
const TIME = '(\\d{4})-(\\d{2})-(\\d{2})[ T](\\d{2}):(\\d{2}):(\\d{2})(?:\\.\\d+)?';
// A record begins with its channel and creation time ("MAPP 2026-11-26 12:50:18.91"); the Key / Value layout begins at
// CREATED_TIME. Each record also says whether its code was already used and which platform's login asked for it
// (the correlation id starts ANDC_ for the Android app, IOSC_ for the iPhone app).
const RECORD_START = new RegExp(`\\b[A-Z][A-Z0-9_]{1,19}\\s+${TIME}`, 'g');
const ROW_AFTER_TIME = /^\s+\S+\s+\S+\s+(\d{4,8})\b/;
const PAIR_CODE = /\bOTP\s+(\d{4,8})\b/;
const STATUS = /\b(PENDING|CONSUMED|USED|VERIFIED|EXPIRED)\b/;
const SPENT = new Set(['CONSUMED', 'USED', 'VERIFIED', 'EXPIRED']);
const PLATFORM_TAG = /\b(ANDC|IOSC)_\d/;

interface OtpRecord {
  created: number;
  code: string;
  spent: boolean;
  tag: string;
}

function records(text: string): OtpRecord[] {
  const starts = [...text.matchAll(RECORD_START)];
  const found: OtpRecord[] = [];
  starts.forEach((start, index) => {
    const from = (start.index ?? 0) + start[0].length;
    const to = index + 1 < starts.length ? (starts[index + 1].index ?? text.length) : text.length;
    const body = text.slice(from, to);
    const code = ROW_AFTER_TIME.exec(body) ?? PAIR_CODE.exec(body);
    if (!code) return;
    const created = Date.UTC(+start[1], +start[2] - 1, +start[3], +start[4] - PORTAL_UTC_OFFSET_HOURS, +start[5], +start[6]);
    const status = STATUS.exec(body);
    found.push({ created, code: code[1], spent: !!status && SPENT.has(status[1]), tag: PLATFORM_TAG.exec(body)?.[1] ?? '' });
  });
  return found;
}

/** The newest code of the app's own login in the text the portal shows after Submit. The same number can be logged in
 *  from another phone at the same moment: a code already used, or one asked for by the other platform's app, is never
 *  ours. A code recorded more than a minute or so before `now` is not the one just sent, so it is skipped when
 *  `maxAgeSeconds` is given. */
export function parseOtp(
  text: string, msisdn: string, maxAgeSeconds?: number, now = Date.now(), platform = 'android',
): string | undefined {
  if (!text || /no\s+record/i.test(text)) return undefined;
  const all = records(text);
  if (all.length > 0) {
    const ownTag = platform.toLowerCase() === 'ios' ? 'IOSC' : 'ANDC';
    const eligible = all.filter((r) => !r.spent && (!r.tag || r.tag === ownTag));
    if (eligible.length === 0) return undefined;
    const newest = eligible.reduce((a, b) => (b.created > a.created ? b : a));
    if (maxAgeSeconds !== undefined && (now - newest.created) / 1000 > maxAgeSeconds) return undefined;
    return newest.code;
  }
  const own = msisdn.replace(/\D/g, '');
  for (const match of text.matchAll(/otp[\w \-/]{0,30}?[:="'\s|]{1,6}(\d{4,8})\b/gi)) {
    if (match[1] !== own) return match[1];
  }
  for (const match of text.matchAll(/(?<![\d+.:-])(\d{4,8})(?![\d.:-])/g)) {
    if (match[1] !== own && !own.includes(match[1])) return match[1];
  }
  return undefined;
}

// The portal is a slow server (a page can take half a minute) and the code lives about a minute, so the walk to the OTP
// page happens BEFORE the app asks for the code: the module opens the portal as soon as a spec loads (OTP_PREWARM=false
// switches that off), and fetchOtp then only presses Submit. A session is reused by later calls of the same run.
const STEP_MS = Number(process.env.OTP_PORTAL_STEP_MS) || 90000;
const SESSION_MAX_AGE_MS = Number(process.env.OTP_PORTAL_SESSION_MS) || 8 * 60 * 1000;

interface PortalSession {
  browser: Browser;
  page: Page;
  digits: string;
  openedAt: number;
}

let session: Promise<PortalSession> | undefined;

function portalSettings() {
  // The login page's own address is accepted too: this code adds "/login" itself ("/login/login" is a 404).
  const url = (process.env.QA_PORTAL_URL ?? '').trim().replace(/\/+$/, '').replace(/\/login$/i, '');
  const username = (process.env.QA_PORTAL_USERNAME ?? '').trim();
  const password = process.env.QA_PORTAL_PASSWORD ?? '';
  if (!url || !username || !password) {
    throw new Error('Set QA_PORTAL_URL, QA_PORTAL_USERNAME and QA_PORTAL_PASSWORD in .env to read the code.');
  }
  if (!url.startsWith('https://')) throw new Error('QA_PORTAL_URL must be an https address.');
  return {
    url, username, password,
    environment: process.env.QA_PORTAL_ENVIRONMENT?.trim() || 'Pre Production',
    system: process.env.QA_PORTAL_SYSTEM?.trim() || 'E-PORTAL',
  };
}

function subscriberDigits(msisdn: string): string {
  const digits = msisdn.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    throw new Error('fetchOtp needs the subscriber number with its country code, e.g. 9665XXXXXXXX.');
  }
  return digits;
}

/** Signs in to the portal and opens OTP > system > "OTP- DIGITAL Flows/ CEM" with the number entered, ready for Submit. */
async function openPortal(digits: string): Promise<PortalSession> {
  const { url, username, password, environment, system } = portalSettings();
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: process.env.QA_PORTAL_VERIFY_TLS !== 'true' });
    const page = await context.newPage();
    page.setDefaultTimeout(STEP_MS);
    await page.goto(`${url}/login`);
    await page.getByPlaceholder('User Name').fill(username);
    await page.getByPlaceholder('Password').fill(password);
    await page.getByRole('button', { name: 'Login' }).click();
    await page.locator('select').first().selectOption({ label: environment });
    await page.getByRole('button', { name: 'Go' }).click();
    await page.waitForURL('**/home', { waitUntil: 'domcontentloaded' });
    await page.getByText('OTP', { exact: true }).first().click();
    await page.waitForURL('**/businessFunctions*', { waitUntil: 'domcontentloaded' });
    await page.locator('select').first().selectOption({ label: system });
    await page.getByText('OTP- DIGITAL Flows/ CEM').first().click();
    await page.locator('input[name=inputLabel1]:visible').first().fill(digits);
    return { browser, page, digits, openedAt: Date.now() };
  } catch (error) {
    await browser.close().catch(() => undefined);
    throw error;
  }
}

async function closeSession(open: Promise<PortalSession> | undefined): Promise<void> {
  const current = await open?.catch(() => undefined);
  await current?.browser.close().catch(() => undefined);
}

/** Opens the portal now, in the background, so the code can be read the moment the app asks for it. Safe to call again:
 *  an open session for the same number is kept. A portal that cannot be reached is reported by fetchOtp, not here. */
export function warmOtpPortal(msisdn = process.env.APP_MSISDN ?? ''): void {
  if (session) return;
  let digits: string;
  try {
    digits = subscriberDigits(msisdn);
    portalSettings();
  } catch {
    return; // not configured: a step that needs a code says what is missing
  }
  session = openPortal(digits);
  session.catch(() => undefined);
  const open = session;
  setTimeout(() => { if (session === open) { void closeSession(open); session = undefined; } }, SESSION_MAX_AGE_MS).unref();
}

async function readCode(portal: PortalSession, waitMs: number): Promise<string> {
  const started = Date.now();
  for (;;) {
    await portal.page.locator("button:has-text('Submit'):visible").first().click();
    await portal.page.waitForTimeout(1500);
    // What the opened section shows after Submit, up to the next section (not the page's footer year).
    const text = (await portal.page.locator('body').innerText()).split('Submit').slice(-1)[0].split('OTP from CEM DB by REF ID')[0];
    const code = parseOtp(text, portal.digits, MAX_AGE_SECONDS, Date.now(), process.env.PLATFORM ?? 'android');
    if (code) return code;
    if (Date.now() - started + POLL_MS > waitMs) {
      throw new Error('The QA portal showed no code for this number in time: check the app sent one, then retry.');
    }
    await portal.page.waitForTimeout(POLL_MS);
  }
}

export async function fetchOtp(msisdn: string, waitMs = Number(process.env.OTP_WAIT_MS) || 35000): Promise<string> {
  const digits = subscriberDigits(msisdn);
  portalSettings();
  // A session opened earlier is used when it is for this number; otherwise (or when it cannot be used) one is opened now.
  const warm = session && (await session.catch(() => undefined));
  if (warm && warm.digits === digits && Date.now() - warm.openedAt < SESSION_MAX_AGE_MS) {
    try {
      return await readCode(warm, waitMs);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('The QA portal showed no code')) throw error;
      // The idle session is no longer good (the portal ended it): start again below.
    }
  }
  await closeSession(session);
  session = openPortal(digits);
  session.catch(() => undefined);
  return readCode(await session, waitMs);
}

// A spec that needs a code opens the portal while it loads, long before the app asks for the code.
if (process.env.OTP_PREWARM !== 'false') warmOtpPortal();
