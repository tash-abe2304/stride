// Turns plan text in CSV format into sessions.
// CSV is a simple table: one row per line, with commas between the values.

import { parseDate } from './dates.js';
import { SPORT_LABELS } from './sports.js';
import { createSession } from './store.js';

// Splits CSV text into rows, each a list of values.
// It goes one character at a time because commas inside "quotes" are
// part of the value, not a gap between two values.
function splitIntoRows(text) {
  const rows = [];
  let row = [];
  let value = '';
  let insideQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const character = text[i];

    if (insideQuotes) {
      if (character === '"' && text[i + 1] === '"') {
        value += '"'; // Two quotes in a row mean one real quote mark.
        i += 1;
      } else if (character === '"') {
        insideQuotes = false;
      } else {
        value += character;
      }
    } else if (character === '"') {
      insideQuotes = true;
    } else if (character === ',') {
      row.push(value);
      value = '';
    } else if (character === '\n') {
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }

  // The last line may not end with a line break.
  row.push(value);
  rows.push(row);

  return rows
    .map((values) => values.map((item) => item.trim()))
    .filter((values) => values.some((item) => item !== ''));
}

// Reads a plan. Gives back { sessions, badRows }, where badRows holds
// any rows that didn't have a real date, a known sport and a title.
export function parsePlan(text) {
  const rows = splitIntoRows(text).slice(1); // Skip the header row.
  const sessions = [];
  const badRows = [];

  for (const row of rows) {
    const [date, sport = '', title, details = ''] = row;
    const sportName = sport.toLowerCase();

    if (parseDate(date) && Object.hasOwn(SPORT_LABELS, sportName) && title) {
      sessions.push(createSession({
        date, sport: sportName, title, details,
      }));
    } else {
      badRows.push(row);
    }
  }

  return { sessions, badRows };
}
