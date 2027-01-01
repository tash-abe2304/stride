// Date helpers. Dates are saved as text like "2027-01-05".

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

// Turns "2027-01-05" into a local Date, or null if it isn't a real date.
export function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) {
    return null;
  }

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);

  // JavaScript turns 30 Feb into 2 Mar, so check the date didn't shift.
  const isReal = date.getMonth() === month - 1 && date.getDate() === day;
  return isReal ? date : null;
}

// Turns "2027-01-05" into "5 Jan".
export function formatShortDate(text) {
  const date = parseDate(text);
  return date ? `${date.getDate()} ${MONTH_NAMES[date.getMonth()].slice(0, 3)}` : '';
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday',
  'Thursday', 'Friday', 'Saturday'];

// Turns a Date into text like "2027-01-05", using the local date.
function toDateText(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getToday() {
  return toDateText(new Date());
}

// Moves a date forward, or back if days is negative.
export function addDays(text, days) {
  const date = parseDate(text);
  date.setDate(date.getDate() + days);
  return toDateText(date);
}

// Finds the Monday that starts a date's week.
export function getMonday(text) {
  // getDay() counts from Sunday = 0, so shift it to make Monday = 0.
  const daysSinceMonday = (parseDate(text).getDay() + 6) % 7;
  return addDays(text, -daysSinceMonday);
}

// Counts the weeks from one Monday to another.
export function countWeeks(fromMonday, toMonday) {
  const millisecondsPerWeek = 7 * 24 * 60 * 60 * 1000;
  const gap = parseDate(toMonday) - parseDate(fromMonday);
  // Clock changes can make a week an hour longer or shorter, so round.
  return Math.round(gap / millisecondsPerWeek);
}

// Turns "2027-01-05" into "Tuesday 5 Jan".
export function formatDay(text) {
  return `${DAY_NAMES[parseDate(text).getDay()]} ${formatShortDate(text)}`;
}

// Like formatDay, but adds the year if it isn't this year.
export function formatDayAndYear(text) {
  const year = parseDate(text).getFullYear();
  const isThisYear = year === new Date().getFullYear();
  return isThisYear ? formatDay(text) : `${formatDay(text)} ${year}`;
}

// Turns "2027-01-05" into "January 2027".
export function formatMonth(text) {
  const date = parseDate(text);
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

// Gives the 1st of a later month, or an earlier one if months is negative.
export function moveMonth(text, months) {
  const date = parseDate(text);
  return toDateText(new Date(date.getFullYear(), date.getMonth() + months, 1));
}

// Describes a week, e.g. "4–10 Jan" or "28 Dec – 3 Jan".
export function formatWeek(monday) {
  const first = parseDate(monday);
  const sunday = addDays(monday, 6);
  const isOneMonth = first.getMonth() === parseDate(sunday).getMonth();
  return isOneMonth
    ? `${first.getDate()}–${formatShortDate(sunday)}`
    : `${formatShortDate(monday)} – ${formatShortDate(sunday)}`;
}
