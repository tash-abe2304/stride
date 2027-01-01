// The session pop-up: see a session in full, edit it, move it or add one.

import { pickDate } from './calendar.js';
import { describeLog } from './calculate.js';
import { askToConfirm } from './confirm.js';
import { formatDay, formatDayAndYear } from './dates.js';
import { openLog } from './log.js';
import { canDiscard, protectPopup } from './popup.js';
import { SPORT_LABELS } from './sports.js';
import {
  PROBLEMS, changeData, createSession, readData,
} from './store.js';
import { showToast } from './toast.js';

const dialog = document.getElementById('session-dialog');
const popupBody = dialog.querySelector('.popup-body');
const heading = document.getElementById('session-heading');
const error = document.getElementById('session-error');

// The info view
const info = document.getElementById('session-info');
const meta = document.getElementById('session-meta');
const sportLabel = document.getElementById('session-sport');
const dayText = document.getElementById('session-day');
const detailsText = document.getElementById('session-details');
const result = document.getElementById('session-result');
const resultLines = document.getElementById('session-result-lines');
const logButton = document.getElementById('session-log');

// The form view
const form = document.getElementById('session-form');
const dateButton = document.getElementById('input-date');
const sportInput = document.getElementById('input-sport');
const titleInput = document.getElementById('input-title');
const detailsInput = document.getElementById('input-details');

let sessionId = null; // The open session, or null when adding a new one.
let formDate = ''; // The date chosen in the form.
let startingValues = ''; // What the form held when it opened.
let redrawWeek; // Set by startSession.

function findSession() {
  return readData().data?.sessions.find((session) => session.id === sessionId);
}

// Closes the pop-up on purpose. Hiding the form first marks anything
// typed in it as finished with (see hasUnsavedChanges).
function closePopup() {
  form.hidden = true;
  dialog.close();
}

function closeMissingSession() {
  redrawWeek();
  closePopup();
  showToast("That session can't be found any more.");
}

// Changes the open session and saves it. Gives back the changed session,
// or null if that didn't work.
function updateSession(makeChange) {
  let found = null;

  const problem = changeData((data) => {
    const session = data.sessions.find((item) => item.id === sessionId);
    if (session) {
      makeChange(session, data.sessions);
      found = session;
    }
  });

  if (problem) {
    error.textContent = PROBLEMS[problem];
    return null;
  }

  if (!found) {
    closeMissingSession();
    return null;
  }
  redrawWeek();
  return found;
}

/* ---------- Info view ---------- */

// Lists what was logged, if anything.
function showResult(session) {
  const lines = session.log ? describeLog(session.sport, session.log) : [];
  result.hidden = lines.length === 0;
  resultLines.replaceChildren(...lines.map((line) => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
  logButton.textContent = session.log ? 'Edit result' : 'Log result';
}

function logResult() {
  const session = findSession();
  if (!session) {
    closeMissingSession();
    return;
  }
  openLog(session, () => {
    redrawWeek();
    const saved = findSession();
    if (saved) {
      showInfo(saved);
    }
  });
}

function showInfo(session) {
  info.hidden = false;
  meta.hidden = false;
  form.hidden = true;
  error.textContent = '';

  heading.textContent = session.title;
  sportLabel.textContent = SPORT_LABELS[session.sport];
  sportLabel.dataset.sport = session.sport;
  dayText.textContent = formatDay(session.date) + (session.done ? ' · Done' : '');
  detailsText.textContent = session.details || 'No details yet. Tap Edit to add some.';
  showResult(session);
}

// Moves a session to another date, and offers to undo it.
// Dragging a card on the Week screen uses this too.
export function moveSession(id, newDate) {
  let oldDate = null;

  const problem = changeData((data) => {
    const session = data.sessions.find((item) => item.id === id);
    if (session) {
      oldDate = session.date;
      session.date = newDate;
    }
  });

  if (problem) {
    showToast(PROBLEMS[problem]);
    return;
  }
  redrawWeek();
  if (oldDate) {
    showToast(`Moved to ${formatDayAndYear(newDate)}.`, () => moveSession(id, oldDate));
  } else {
    showToast("That session can't be found any more.");
  }
}

async function changeDate() {
  const session = findSession();
  if (!session) {
    closeMissingSession();
    return;
  }
  const newDate = await pickDate(session.date);
  if (newDate && newDate !== session.date) {
    closePopup();
    moveSession(session.id, newDate);
  }
}

function duplicateSession() {
  const session = updateSession((item, sessions) => {
    // Put the copy straight after the original.
    sessions.splice(sessions.indexOf(item) + 1, 0, createSession(item));
  });
  if (session) {
    closePopup();
    showToast('Session duplicated.');
  }
}

async function deleteSession() {
  if (!await askToConfirm('Delete this session?', 'Delete')) {
    return;
  }
  const session = updateSession((item, sessions) => {
    sessions.splice(sessions.indexOf(item), 1);
  });
  if (session) {
    closePopup();
    showToast('Session deleted.');
  }
}

/* ---------- Form view ---------- */

function showFormDate(date) {
  formDate = date;
  dateButton.textContent = formatDayAndYear(date);
}

async function chooseFormDate() {
  const date = await pickDate(formDate);
  if (date) {
    showFormDate(date);
  }
}

function getFormValues() {
  return {
    date: formDate,
    sport: sportInput.value,
    title: titleInput.value.trim(),
    details: detailsInput.value.trim(),
  };
}

function showForm(headingText, values) {
  info.hidden = true;
  meta.hidden = true;
  form.hidden = false;
  error.textContent = '';

  heading.textContent = headingText;
  showFormDate(values.date);
  sportInput.value = values.sport;
  titleInput.value = values.title;
  detailsInput.value = values.details;
  popupBody.scrollTop = 0;
  startingValues = JSON.stringify(getFormValues());
  heading.focus();
}

function hasUnsavedChanges() {
  return !form.hidden && JSON.stringify(getFormValues()) !== startingValues;
}

async function saveForm(event) {
  event.preventDefault(); // Stop the browser reloading the page.
  const values = getFormValues();

  if (!values.title) {
    error.textContent = 'Give the session a title.';
    titleInput.focus();
    return;
  }

  if (sessionId && !readData().problem && !findSession()) {
    // Deleted in another browser tab. Keep the text and offer to add it.
    sessionId = null;
    startingValues = '';
    redrawWeek();
    heading.textContent = 'Add session';
    error.textContent = 'This session was deleted somewhere else. Tap Save again to add it back.';
    return;
  }

  if (sessionId) {
    // A run's result makes no sense for a swim, so it can't be kept.
    const saved = findSession();
    const losesResult = Boolean(saved?.log) && saved.sport !== values.sport;
    if (losesResult && !await askToConfirm('Change the sport and remove the result?', 'Change')) {
      return;
    }
    const session = updateSession((item) => {
      Object.assign(item, values);
      if (losesResult) {
        item.log = null;
      }
    });
    if (session) {
      showInfo(session);
      heading.focus();
    }
    return;
  }

  const newSession = createSession(values);
  const problem = changeData((data) => data.sessions.push(newSession));
  if (problem) {
    error.textContent = PROBLEMS[problem];
    return;
  }
  sessionId = newSession.id;
  redrawWeek();
  closePopup();
  showToast(`Added to ${formatDayAndYear(values.date)}.`);
}

async function cancelForm() {
  if (!await canDiscard(hasUnsavedChanges)) {
    return;
  }
  const session = findSession();
  if (session) {
    showInfo(session);
    heading.focus();
  } else {
    closePopup();
  }
}

/* ---------- Opening and closing ---------- */

export function openSession(id) {
  sessionId = id;
  const session = findSession();
  if (!session) {
    redrawWeek(); // It was deleted in another browser tab, so catch up.
    return;
  }
  showInfo(session);
  dialog.showModal();
  popupBody.scrollTop = 0; // Browsers remember the last scroll position.
  heading.focus();
}

export function openNewSession(date) {
  sessionId = null;
  dialog.showModal();
  showForm('Add session', { date, sport: 'run', title: '', details: '' });
}

async function closeSession() {
  if (await canDiscard(hasUnsavedChanges)) {
    closePopup();
  }
}

// Connects the buttons. Called once, when the app starts.
// redraw is the function that updates the Week screen after a change.
export function startSession(redraw) {
  redrawWeek = redraw;

  for (const [name, label] of Object.entries(SPORT_LABELS)) {
    sportInput.append(new Option(label, name));
  }

  const onClick = (id, action) => {
    document.getElementById(id).addEventListener('click', action);
  };
  onClick('session-close', closeSession);
  onClick('session-edit', () => {
    const session = findSession();
    if (session) {
      showForm('Edit session', session);
    } else {
      closeMissingSession();
    }
  });
  onClick('session-log', logResult);
  onClick('session-date', changeDate);
  onClick('input-date', chooseFormDate);
  onClick('session-duplicate', duplicateSession);
  onClick('session-delete', deleteSession);
  onClick('session-cancel', cancelForm);
  form.addEventListener('submit', saveForm);

  protectPopup(dialog, hasUnsavedChanges, closePopup);

  // A tap outside the card lands on the dialog itself. This is ignored
  // while the form is open, so a stray tap can't interrupt typing.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && form.hidden) {
      closePopup();
    }
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) {
      return; // protectPopup opened it again.
    }

    // Put keyboard users back on the card, or on the Add button.
    const card = document.querySelector(`[data-session-id="${sessionId}"]`);
    const addButton = document.getElementById('week-add');
    (card ?? addButton)?.focus({ preventScroll: true });
  });
}
