// Reads and checks what was typed in the boxes of the "Log result" form.

import { parseNumber } from './calculate.js';

// Stops reading the form and points at the box that needs fixing.
export function reject(input, message) {
  throw Object.assign(new Error(message), { input });
}

// Reads a number box. Gives back null if it was left empty.
export function readNumber(input, name, { min = 0.01, max = 100000, isWhole = false } = {}) {
  const text = input.value.trim();
  if (text === '') {
    return null;
  }
  const number = parseNumber(text, isWhole);
  if (number === null || (isWhole && !Number.isInteger(number))) {
    reject(input, `${name} should be a ${isWhole ? 'whole ' : ''}number.`);
  }
  if (number < min || number > max) {
    reject(input, `${name} should be between ${min} and ${max}.`);
  }
  return number;
}
