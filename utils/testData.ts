import * as fs from 'node:fs';
import * as path from 'node:path';

// Test values for the generated tests: test-data/test-data.json, with any key
// overridden by the environment variable TEST_DATA_<KEY> (the key in capitals).
// A list in the file is a pool: pick() and get() return one item of it, chosen
// by TEST_DATA_<KEY>_INDEX, else by the worker running the test, so parallel
// workers and reruns can use different values (test lines, customers).
// Hidden values (passwords, OTPs, card numbers) are never in the file: hidden()
// reads them from the environment only. Supplied by the project; not generated.

export type TestDataValue = string | string[];

const DATA_FILE = process.env.TEST_DATA_FILE
  ? path.resolve(process.env.TEST_DATA_FILE)
  : path.resolve(__dirname, '..', 'test-data', 'test-data.json');

let fileValues: Record<string, TestDataValue> | undefined;

function asText(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return undefined;
}

function load(): Record<string, TestDataValue> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (error) {
    throw new Error(`Could not read the test data file ${DATA_FILE}: ${(error as Error).message}`);
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${DATA_FILE} must hold one JSON object of "key": value pairs.`);
  }
  const values: Record<string, TestDataValue> = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (key.startsWith('_')) continue; // notes such as _about and _sources
    const text = asText(value);
    if (text !== undefined) {
      values[key] = text;
    } else if (Array.isArray(value) && value.every((item) => asText(item) !== undefined)) {
      values[key] = value.map((item) => asText(item) as string);
    } else {
      throw new Error(`${DATA_FILE}: "${key}" must be a text value or a list of text values.`);
    }
  }
  return values;
}

/** The environment variable that overrides a key: tc_001_customer_name -> TEST_DATA_TC_001_CUSTOMER_NAME. */
export function envName(key: string): string {
  return `TEST_DATA_${key.replace(/[^A-Za-z0-9]+/g, '_').toUpperCase()}`;
}

function fromEnvironment(key: string): TestDataValue | undefined {
  const raw = process.env[envName(key)];
  if (raw === undefined || raw === '') return undefined;
  if (raw.trim().startsWith('[')) {
    try {
      const list: unknown = JSON.parse(raw);
      if (Array.isArray(list) && list.every((item) => asText(item) !== undefined)) {
        return list.map((item) => asText(item) as string);
      }
    } catch {
      // Not a JSON list: the text itself is the value.
    }
  }
  return raw;
}

function lookup(key: string): TestDataValue {
  const value = fromEnvironment(key) ?? (fileValues ??= load())[key];
  if (value === undefined) {
    throw new Error(`No test data "${key}": add it to ${DATA_FILE} or set ${envName(key)}.`);
  }
  // A value the test case did not give is written empty: a run must not type nothing in its place.
  if (value === '') {
    throw new Error(`Test data "${key}" is still empty: fill it in ${DATA_FILE} or set ${envName(key)}.`);
  }
  return value;
}

function wholeNumber(name: string): number | undefined {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return undefined;
  if (!/^-?\d+$/.test(raw.trim())) throw new Error(`${name} must be a whole number, not "${raw}".`);
  return Number(raw.trim());
}

/** The slot of the worker running this test: Playwright's TEST_PARALLEL_INDEX, WebdriverIO's WDIO_WORKER_ID ("0-3"). */
export function workerIndex(): number {
  const playwright = process.env.TEST_PARALLEL_INDEX ?? process.env.TEST_WORKER_INDEX;
  if (playwright !== undefined && /^\d+$/.test(playwright)) return Number(playwright);
  const wdio = /(\d+)$/.exec(process.env.WDIO_WORKER_ID ?? '');
  return wdio ? Number(wdio[1]) : 0;
}

/** One value. For a pool, the item TEST_DATA_<KEY>_INDEX names, else the worker's item shifted by TEST_DATA_POOL_OFFSET. */
export function pick(key: string): string {
  const value = lookup(key);
  if (typeof value === 'string') return value;
  if (value.length === 0) throw new Error(`The test data pool "${key}" is empty.`);
  const indexName = `${envName(key)}_INDEX`;
  const chosen = wholeNumber(indexName);
  if (chosen !== undefined) {
    if (chosen < 0 || chosen >= value.length) {
      throw new Error(`${indexName} is ${chosen}, but "${key}" has ${value.length} values (0 to ${value.length - 1}).`);
    }
    return value[chosen];
  }
  const offset = wholeNumber('TEST_DATA_POOL_OFFSET') ?? 0;
  const index = (((workerIndex() + offset) % value.length) + value.length) % value.length;
  return value[index];
}

/** Every value of a key: the whole pool, or a one-item list. */
export function pool(key: string): string[] {
  const value = lookup(key);
  return typeof value === 'string' ? [value] : [...value];
}

/** A hidden value (password, OTP, card number): read from TEST_DATA_<KEY> only, never from the file. */
export function hidden(key: string): string {
  const value = process.env[envName(key)];
  if (value === undefined || value === '') {
    throw new Error(`${envName(key)} is not set. "${key}" is a hidden test value kept out of the project; set it in your shell, .env or CI secrets (see .env.example).`);
  }
  return value;
}

/** Whether a key has a value in the environment or the file. */
export function has(key: string): boolean {
  return fromEnvironment(key) !== undefined || key in (fileValues ??= load());
}

export const testData = { get: pick, pick, pool, hidden, has, envName };
