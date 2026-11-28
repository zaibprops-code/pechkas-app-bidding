// Every job's short line, and every job's name, fits two lines in the
// narrowest job card (the owner, 28 November 2026: no card may be taller than
// the rest, on any phone). The narrowest card is on a 320-wide phone, where
// WideJobCard's picture is 80 and the words have 174 points; this checks
// them at 170, a little narrower, so a phone that draws letters a hair wider
// still fits. The widths are the app's own fonts (13.5 regular for the line,
// 15 extra bold for the name), measured in the demo with the fonts loaded;
// the wrap is a plain word wrap, which agrees with the browser or is
// stricter. A new font or size in JobCards.tsx means measuring them again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOB_LINES } from '../src/work.ts';

const WIDTH = 170;
const LINE: Record<string, number> = { " ": 2.29, "!": 3.81, "\"": 5.33, "#": 10.66, "$": 8.72, "%": 13.15, "&": 9.91, "'": 3.31, "(": 3.98, ")": 3.98, "*": 6.47, "+": 8.18, ",": 3.65, "-": 6.72, ".": 3.86, "/": 5.79, "0": 9.88, "1": 5.01, "2": 8.1, "3": 8.22, "4": 8.51, "5": 8.32, "6": 8.06, "7": 7.33, "8": 8.48, "9": 8.06, ":": 3.86, ";": 4.13, "<": 8.18, "=": 8.18, ">": 8.18, "?": 6.74, "@": 12.54, "A": 8.8, "B": 9.36, "C": 10.54, "D": 10.02, "E": 8.26, "F": 7.84, "G": 11.08, "H": 9.94, "I": 3.46, "J": 5.17, "K": 8.83, "L": 7.17, "M": 11.29, "N": 9.94, "O": 11.85, "P": 8.68, "Q": 11.85, "R": 8.65, "S": 8.72, "T": 6.91, "U": 9.45, "V": 8.8, "W": 13.28, "X": 8.06, "Y": 8.41, "Z": 7.88, "[": 4.25, "\\": 5.79, "]": 4.25, "^": 8.18, "_": 8.07, "`": 4.75, "a": 7.72, "b": 9.0, "c": 8.1, "d": 9.0, "e": 8.3, "f": 5.3, "g": 8.94, "h": 7.74, "i": 3.09, "j": 3.09, "k": 7.4, "l": 3.09, "m": 12.26, "n": 7.74, "o": 8.84, "p": 9.0, "q": 9.0, "r": 4.56, "s": 6.87, "t": 5.24, "u": 7.74, "v": 6.98, "w": 10.76, "x": 6.57, "y": 7.24, "z": 6.06, "{": 4.28, "|": 4.05, "}": 4.28, "~": 8.18, "\u2013": 7.67, "\u2014": 12.12, "\u2019": 3.65 };
const NAME: Record<string, number> = { " ": 2.7, "!": 6, "\"": 7.98, "#": 14.34, "$": 9.71, "%": 16.05, "&": 12.2, "'": 5.0, "(": 6.11, ")": 6.11, "*": 8.4, "+": 10.17, ",": 5.79, "-": 9.51, ".": 6.12, "/": 7.98, "0": 10.5, "1": 6.2, "2": 8.94, "3": 9.18, "4": 9.93, "5": 9.21, "6": 9.06, "7": 8.46, "8": 9.49, "9": 9.06, ":": 6.12, ";": 6.42, "<": 10.17, "=": 10.17, ">": 10.17, "?": 9.16, "@": 13.89, "A": 10.98, "B": 10.35, "C": 11.58, "D": 11.09, "E": 8.84, "F": 8.8, "G": 12.06, "H": 10.98, "I": 4.3, "J": 5.94, "K": 10.3, "L": 8.21, "M": 13.68, "N": 11.13, "O": 13.17, "P": 9.73, "Q": 13.17, "R": 10.01, "S": 9.71, "T": 8.28, "U": 10.86, "V": 10.68, "W": 15.48, "X": 10.23, "Y": 10.08, "Z": 8.51, "[": 6.74, "\\": 7.98, "]": 6.74, "^": 10.17, "_": 10.26, "`": 5.87, "a": 8.74, "b": 10.1, "c": 9.16, "d": 10.1, "e": 9.16, "f": 6.15, "g": 9.72, "h": 8.98, "i": 3.9, "j": 3.9, "k": 8.79, "l": 3.9, "m": 13.94, "n": 8.98, "o": 9.77, "p": 10.1, "q": 10.1, "r": 5.79, "s": 7.72, "t": 6.32, "u": 8.98, "v": 8.73, "w": 13.68, "x": 8.73, "y": 9.03, "z": 7.38, "{": 6.38, "|": 6.39, "}": 6.38, "~": 10.17, "\u2013": 10.26, "\u2014": 15.21, "\u2019": 5.79 };

/** How many lines a text takes at WIDTH with these letter widths. */
function lines(text: string, w: Record<string, number>): number {
  let n = 1;
  let x = 0;
  for (const word of text.split(' ')) {
    const ww = [...word].reduce((a, ch) => {
      assert.ok(ch in w, `No width for "${ch}" in "${text}": measure the font again`);
      return a + w[ch];
    }, 0);
    if (x === 0) x = ww;
    else if (x + w[' '] + ww <= WIDTH) x += w[' '] + ww;
    else {
      n++;
      x = ww;
    }
  }
  return n;
}

const jobs = Object.entries(JOB_LINES).flatMap(([trade, m]) => Object.entries(m).map(([name, line]) => ({ trade, name, line })));

test('every short line fits two lines in the narrowest card', () => {
  const over = jobs.filter((j) => lines(j.line, LINE) > 2).map((j) => `${j.trade}: ${j.name} :: ${j.line}`);
  assert.deepEqual(over, [], 'Shorten these lines (two lines at most on a 320-wide phone)');
});

test('every job name fits two lines in the narrowest card', () => {
  const over = jobs.filter((j) => lines(j.name, NAME) > 2).map((j) => `${j.trade}: ${j.name}`);
  assert.deepEqual(over, [], 'Shorten these names (two lines at most on a 320-wide phone)');
});
