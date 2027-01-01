// Date helpers. Dates are saved as text like "2027-01-05".

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
  return date ? `${date.getDate()} ${MONTHS[date.getMonth()]}` : '';
}
