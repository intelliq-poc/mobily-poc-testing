// Written by Intelli-Q. Checks the words a control shows.
import { driver } from '@wdio/globals';

type LabelOptions = { ignoreCase?: boolean; contains?: boolean; timeout?: number };

const CHILD_TEXTS = './/android.widget.TextView | .//XCUIElementTypeStaticText';

async function read(value: Promise<unknown>): Promise<string> {
  try {
    return String((await value) ?? '');
  } catch {
    return ''; // the platform has no such attribute
  }
}

// The element's own text and accessibility label, then the texts inside it (each, and all of them together).
async function shownTexts(element: any): Promise<string[]> {
  const own = [
    await read(element.getText()),
    await read(element.getAttribute('content-desc')),
    await read(element.getAttribute('label')),
  ];
  const inside: string[] = [];
  try {
    for (const child of await element.$$(CHILD_TEXTS)) inside.push(await read(child.getText()));
  } catch {
    // a web element has no native text children; its own text already includes them
  }
  return [...own, ...inside, inside.join(' ')].filter((text) => text.trim() !== '');
}

/** Fails unless `element` is displayed and shows `expected`. */
export async function expectLabel(element: any, expected: string, options: LabelOptions = {}): Promise<void> {
  const timeout = options.timeout ?? 15000;
  const normalise = (value: string): string => {
    // Right-to-left text carries invisible direction marks that are no part of the words.
    const text = value.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
    return options.ignoreCase ? text.toLowerCase() : text;
  };
  const wanted = normalise(expected);
  const matches = (value: string): boolean =>
    options.contains ? normalise(value).includes(wanted) : normalise(value) === wanted;
  await element.waitForDisplayed({ timeout });
  let seen: string[] = [];
  try {
    await driver.waitUntil(async () => {
      seen = await shownTexts(element);
      return seen.some(matches);
    }, { timeout });
  } catch {
    const shown = [...new Set(seen)].map((text) => `"${text}"`).join(', ') || 'no text';
    throw new Error(`Expected the element to show "${expected}", but it shows ${shown}.`);
  }
}
