// The session pop-up: see a session in full, edit it, move it or add one.

import { askToConfirm, cancelQuestion } from './confirm.js';
import { addDays, formatDay, formatDayAndYear } from './dates.js';
import { SPORT_LABELS } from './sports.js';
import {
  PROBLEMS, changeData, createSession, readData,
} from './store.js';
import { showToast } from './toast.js';

const dialog = document.getElementById('session-dialog');
const heading = document.getElementById('session-heading');
const error = document.getElementById('session-error');

// The info view
const info = document.getElementById('session-info');
const meta = document.getElementById('session-meta');
const sportLabel = document.getElementById('session-sport');
const dayText = document.getElementById('session-day');
const detailsText = document.getElementById('session-details');
const actions = document.getElementById('session-actions');

// The small "Move to date" form inside the info view
const moveForm = document.getElementById('move-form');
const moveInput = document.getElementById('input-move');

// The form view
const form = document.getElementById('session-form');
const dateInput = document.getElementById('input-date');
const sportInput = document.getElementById('input-sport');
const titleInput = document.getElementById('input-title');
const detailsInput = document.getElementById('input-details');

const DATE_ERROR = 'Choose a date between 2000 and 2100.';

let sessionId = null; // The open session, or null when adding a new one.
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

function showInfo(session) {
  info.hidden = false;
  meta.hidden = false;
  form.hidden = true;
  error.textContent = '';
  showMoveForm(false);

  heading.textContent = session.title;
  sportLabel.textContent = SPORT_LABELS[session.sport];
  sportLabel.dataset.sport = session.sport;
  dayText.textContent = formatDay(session.date) + (session.done ? ' · Done' : '');
  detailsText.textContent = session.details || 'No details yet. Tap Edit to add some.';
}

function moveSession(days) {
  const session = updateSession((item) => {
    item.date = addDays(item.date, days);
  });
  if (session) {
    showInfo(session);
  }
}

// Swaps the action buttons for the date picker, or back again.
function showMoveForm(isShown) {
  moveForm.hidden = !isShown;
  actions.hidden = isShown;
  error.textContent = '';
}

function openMoveForm() {
  const session = findSession();
  if (!session) {
    closeMissingSession();
    return;
  }
  moveInput.value = session.date;
  showMoveForm(true);
  moveInput.focus();
}

function closeMoveForm() {
  showMoveForm(false);
  document.getElementById('session-move').focus();
}

function moveToDate(event) {
  event.preventDefault(); // Stop the browser reloading the page.
  const date = moveInput.value;

  if (!moveInput.validity.valid) {
    error.textContent = DATE_ERROR;
    moveInput.focus();
    return;
  }

  const session = updateSession((item) => {
    item.date = date;
  });
  if (session) {
    closePopup();
    showToast(`Moved to ${formatDayAndYear(date)}.`);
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

function getFormValues() {
  return {
    date: dateInput.value,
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
  dateInput.value = values.date;
  sportInput.value = values.sport;
  titleInput.value = values.title;
  detailsInput.value = values.details;
  startingValues = JSON.stringify(getFormValues());
  heading.focus();
}

function hasUnsavedChanges() {
  return !form.hidden && JSON.stringify(getFormValues()) !== startingValues;
}

// If something was typed, checks that it's OK to lose it.
async function canLeaveForm() {
  return !hasUnsavedChanges() || askToConfirm('Discard your changes?', 'Discard');
}

function saveForm(event) {
  event.preventDefault(); // Stop the browser reloading the page.
  const values = getFormValues();

  if (!dateInput.validity.valid) {
    error.textContent = DATE_ERROR;
    dateInput.focus();
    return;
  }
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
    const session = updateSession((item) => Object.assign(item, values));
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
  if (!await canLeaveForm()) {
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
  heading.focus();
}

export function openNewSession(date) {
  sessionId = null;
  dialog.showModal();
  showForm('Add session', { date, sport: 'run', title: '', details: '' });
}

async function closeSession() {
  if (await canLeaveForm()) {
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
  onClick('session-earlier', () => moveSession(-1));
  onClick('session-later', () => moveSession(1));
  onClick('session-move', openMoveForm);
  onClick('move-cancel', closeMoveForm);
  moveForm.addEventListener('submit', moveToDate);
  onClick('session-duplicate', duplicateSession);
  onClick('session-delete', deleteSession);
  onClick('session-cancel', cancelForm);
  form.addEventListener('submit', saveForm);

  // The Esc key
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeSession();
  });

  // A tap outside the card lands on the dialog itself. This is ignored
  // while the form is open, so a stray tap can't interrupt typing.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && form.hidden) {
      closePopup();
    }
  });

  dialog.addEventListener('close', () => {
    // Browsers can force a pop-up shut, for example if Esc is pressed
    // several times. If that would lose typed text, open it again.
    if (hasUnsavedChanges()) {
      cancelQuestion();
      dialog.showModal();
      return;
    }

    // Put keyboard users back on the card, or on the Add button.
    const card = document.querySelector(`[data-session-id="${sessionId}"]`);
    const addButton = document.getElementById('week-add');
    (card ?? addButton)?.focus({ preventScroll: true });
  });

  // The back button changes the tab, so don't leave the pop-up behind,
  // unless that would lose typed text.
  window.addEventListener('hashchange', () => {
    if (!hasUnsavedChanges()) {
      closePopup();
    }
  });
}
