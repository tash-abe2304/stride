// The calendar pop-up. A dot marks each day that already has a session.

import { addDays, formatMonth, formatDayAndYear, getMonday, getToday, moveMonth, parseDate } from './dates.js';
import { readData } from './store.js';

const dialog = document.getElementById('calendar-dialog');
const monthText = document.getElementById('calendar-month');
const dayGrid = document.getElementById('calendar-days');

let selectedDate = ''; // The date the session is on now.
let focusedDate = ''; // The date the arrow keys are on. Its month is shown.
let busyDates = new Set(); // Every date that has a session.

function createDayButton(date) {
  const isBusy = busyDates.has(date);
  const button = document.createElement('button');
  button.type = 'submit'; // Closes the pop-up, with value as the answer.
  button.value = date;
  button.className = 'calendar-day';
  button.textContent = parseDate(date).getDate();
  button.setAttribute('aria-label', formatDayAndYear(date) + (isBusy ? ', has sessions' : ''));
  button.setAttribute('aria-pressed', String(date === selectedDate));
  // Tab stops at one day only; the arrow keys reach the others.
  button.tabIndex = date === focusedDate ? 0 : -1;

  button.classList.toggle('is-busy', isBusy);
  button.classList.toggle('is-other-month', formatMonth(date) !== formatMonth(focusedDate));
  if (date === getToday()) {
    button.setAttribute('aria-current', 'date');
  }
  return button;
}

// Draws six weeks, starting with the Monday on or before the 1st.
function drawMonth() {
  monthText.textContent = formatMonth(focusedDate);

  const firstOfMonth = `${focusedDate.slice(0, 7)}-01`;
  const firstMonday = getMonday(firstOfMonth);
  const buttons = [];
  for (let i = 0; i < 42; i += 1) {
    buttons.push(createDayButton(addDays(firstMonday, i)));
  }
  dayGrid.replaceChildren(...buttons);
}

function showDate(date) {
  focusedDate = date;
  drawMonth();
}

function focusDay() {
  dayGrid.querySelector('[tabindex="0"]').focus();
}

// Opens the calendar and waits for a choice.
// Gives back a date like "2027-01-05", or null if it was closed.
export function pickDate(startDate) {
  const sessions = readData().data?.sessions ?? [];
  busyDates = new Set(sessions.map((session) => session.date));
  selectedDate = startDate;
  showDate(startDate);

  dialog.returnValue = '';
  dialog.showModal();
  focusDay();

  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue || null);
    }, { once: true });
  });
}

// Connects the buttons. Called once, when the app starts.
export function startCalendar() {
  const onClick = (id, action) => {
    document.getElementById(id).addEventListener('click', action);
  };
  onClick('calendar-previous', () => showDate(moveMonth(focusedDate, -1)));
  onClick('calendar-next', () => showDate(moveMonth(focusedDate, 1)));
  onClick('calendar-today', () => {
    showDate(getToday());
    focusDay();
  });

  // A tap outside the calendar lands on the dialog itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  const arrowSteps = {
    ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
  };
  dayGrid.addEventListener('keydown', (event) => {
    const step = arrowSteps[event.key];
    if (step) {
      event.preventDefault();
      showDate(addDays(focusedDate, step));
      focusDay();
    }
  });

  // The back button changes the tab, so don't leave the calendar behind.
  window.addEventListener('hashchange', () => dialog.close());
}
