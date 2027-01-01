// The Week screen: seven days of sessions, with a tick button on each.

import { tidyNumber } from './calculate.js';
import {
  addDays, countWeeks, formatDay, formatWeek, getMonday, getToday,
} from './dates.js';
import { startDragging } from './drag.js';
import { moveSession, openNewSession, openSession } from './session.js';
import { SPORT_LABELS } from './sports.js';
import { PROBLEMS, changeData, readData } from './store.js';
import { showToast } from './toast.js';

const title = document.getElementById('week-title');
const bar = document.getElementById('week-bar');
const weekNumber = document.getElementById('week-number');
const dates = document.getElementById('week-dates');
const content = document.getElementById('week-content');
const progress = document.getElementById('week-progress');
const totals = document.getElementById('week-totals');
const dayList = document.getElementById('week-days');
const empty = document.getElementById('week-empty');
const emptyHeading = document.getElementById('week-empty-heading');
const emptyText = document.getElementById('week-empty-text');
const planLink = document.getElementById('week-plan-link');
const addFirstButton = document.getElementById('week-add-first');

// Keeps words like "1,500 m swum" together on one line.
const NO_BREAK_SPACE = '\u00a0';

// The week on screen is remembered by its Monday.
let today = getToday();
let shownMonday = getMonday(today);

// Makes an HTML element. textContent keeps any typed-in text safe,
// because the browser shows it as plain text and never runs it.
function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// Week 1 is the week of the earliest session in the plan.
function getWeekTitle(sessions) {
  const firstDate = sessions.map((session) => session.date).sort()[0];
  const number = countWeeks(getMonday(firstDate), shownMonday) + 1;
  return number >= 1 ? `Week ${number}` : 'Week';
}

// Adds up the logged distances, e.g. "12.4 km run · 1,500 m swum".
function describeTotals(sessions) {
  const addUp = (sport) => tidyNumber(sessions
    .filter((session) => session.sport === sport)
    .reduce((total, session) => total + (session.log?.distance ?? 0), 0));

  const parts = [
    [addUp('run'), 'km run'],
    [addUp('bike'), 'km ridden'],
    [addUp('swim'), 'm swum'],
  ];
  return parts
    .filter(([distance]) => distance > 0)
    .map(([distance, words]) => `${distance.toLocaleString('en')} ${words}`.replaceAll(' ', NO_BREAK_SPACE))
    .join(' · ');
}

function showProgress(sessions) {
  const sunday = addDays(shownMonday, 6);
  const planned = sessions.filter(
    (session) => session.date >= shownMonday && session.date <= sunday,
  );
  const doneCount = planned.filter((session) => session.done).length;
  const word = planned.length === 1 ? 'session' : 'sessions';

  progress.textContent = planned.length === 0
    ? 'No sessions this week'
    : `${doneCount} of ${planned.length} ${word} done`;
  totals.textContent = describeTotals(planned);
}

// Marks a session done, or not done if it already was, and saves it.
function toggleDone(sessionId, tickButton) {
  const isDone = tickButton.getAttribute('aria-pressed') !== 'true';

  let wasFound = false;

  const problem = changeData((data) => {
    const session = data.sessions.find((item) => item.id === sessionId);
    if (session) {
      session.done = isDone;
      wasFound = true;
    }
  });

  if (problem) {
    showToast(PROBLEMS[problem]);
    return;
  }
  if (!wasFound) {
    drawWeek(); // It was removed in another browser tab, so catch up.
    return;
  }

  tickButton.setAttribute('aria-pressed', String(isDone));
  showProgress(readData().data.sessions);
}

function createSessionCard(session) {
  const card = createElement('li', 'session');
  card.dataset.sport = session.sport; // style.css uses this for the colour.

  // style.css stretches this button so tapping anywhere on the card works.
  const openButton = createElement('button', 'session-open', session.title);
  openButton.type = 'button';
  openButton.dataset.sessionId = session.id;
  openButton.addEventListener('click', () => openSession(session.id));
  const cardTitle = createElement('h3', 'session-title');
  cardTitle.append(openButton);

  const text = createElement('div', 'session-text');
  text.append(
    createElement('span', 'sport-label', SPORT_LABELS[session.sport]),
    cardTitle,
  );
  if (session.details) {
    text.append(createElement('p', 'session-details', session.details));
  }

  const tickButton = createElement('button', 'tick');
  tickButton.type = 'button';
  tickButton.setAttribute('aria-pressed', String(session.done));
  tickButton.setAttribute('aria-label', `Done: ${session.title}, ${formatDay(session.date)}`);
  tickButton.addEventListener('click', () => toggleDone(session.id, tickButton));

  card.append(text, tickButton);
  return card;
}

function createDay(date, sessions) {
  const day = createElement('section', 'day');
  day.dataset.date = date;
  const heading = createElement('h2', 'day-heading', formatDay(date));
  day.append(heading);

  if (date === today) {
    day.id = 'today';
    heading.append(createElement('span', 'today-label', 'Today'));
  }

  if (sessions.length === 0) {
    day.append(createElement('p', 'rest-day', 'Rest day'));
  } else {
    const list = createElement('ul', 'session-list');
    list.append(...sessions.map(createSessionCard));
    day.append(list);
  }
  return day;
}

// Shows a message in place of the week.
function showEmpty(problem) {
  title.textContent = 'Week';
  planLink.hidden = Boolean(problem);
  addFirstButton.hidden = Boolean(problem);
  emptyHeading.textContent = problem ? 'Week unavailable' : 'Ready when you are';
  emptyText.textContent = problem
    ? "Your sessions can't be shown right now."
    : 'Add a plan and your training week will show up here.';
}

// Draws the chosen week from what is saved.
export function drawWeek() {
  today = getToday(); // The app may have been open since yesterday.
  const { data, problem } = readData();
  const hasPlan = !problem && data.sessions.length > 0;

  bar.hidden = !hasPlan;
  content.hidden = !hasPlan;
  empty.hidden = hasPlan;

  if (!hasPlan) {
    showEmpty(problem);
    return;
  }

  title.textContent = getWeekTitle(data.sessions);
  weekNumber.textContent = title.textContent;
  dates.textContent = formatWeek(shownMonday);
  showProgress(data.sessions);

  const days = [0, 1, 2, 3, 4, 5, 6].map((offset) => {
    const date = addDays(shownMonday, offset);
    return createDay(date, data.sessions.filter((session) => session.date === date));
  });
  dayList.replaceChildren(...days);
}

// Draws the week and, if today is in it, scrolls to today.
export function showWeek() {
  drawWeek();
  document.getElementById('today')?.scrollIntoView();
}

function goToToday() {
  shownMonday = getMonday(getToday());
  showWeek();
}

// Moves one week forward (1) or back (-1).
function changeWeek(step) {
  const isScrolledDown = content.getBoundingClientRect().top < bar.offsetHeight;
  shownMonday = addDays(shownMonday, step * 7);
  drawWeek();
  if (isScrolledDown) {
    content.scrollIntoView(); // Start from Monday, keeping the buttons in place.
  }
}

// Opens the form on today or, when looking at another week, on its Monday.
function addSession() {
  const isThisWeek = getMonday(getToday()) === shownMonday;
  openNewSession(isThisWeek ? getToday() : shownMonday);
}

// Connects the buttons. Called once, when the app starts.
export function startWeek() {
  document.getElementById('week-previous').addEventListener('click', () => changeWeek(-1));
  document.getElementById('week-next').addEventListener('click', () => changeWeek(1));
  document.getElementById('week-today').addEventListener('click', goToToday);
  document.getElementById('week-add').addEventListener('click', addSession);
  addFirstButton.addEventListener('click', () => openNewSession(getToday()));

  startDragging(dayList, moveSession);

  // If the app was left open overnight, move on to the new day.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && today !== getToday()) {
      goToToday();
    }
  });
}
