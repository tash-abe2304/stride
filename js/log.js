// The "Log result" pop-up: record what you actually did in a session.

import {
  countSets, describeExercise, describePace, formatTime, parseNumber, parseTime,
} from './calculate.js';
import { askToConfirm } from './confirm.js';
import { formatShortDate } from './dates.js';
import { canDiscard, protectPopup } from './popup.js';
import { PROBLEMS, changeData, readData } from './store.js';

const dialog = document.getElementById('log-dialog');
const form = document.getElementById('log-form');
const title = document.getElementById('log-title');
const error = document.getElementById('log-error');
const distanceLabel = document.getElementById('label-distance');
const calculated = document.getElementById('log-calculated');
const removeButton = document.getElementById('log-remove');
const exerciseList = document.getElementById('exercise-list');
const exerciseNames = document.getElementById('exercise-names');
const exerciseTemplate = document.getElementById('exercise-template');

// The boxes that are the same for every session. Not every sport shows all.
const inputs = {
  distance: document.getElementById('input-distance'),
  time: document.getElementById('input-time'),
  longest: document.getElementById('input-longest'),
  avgHr: document.getElementById('input-avg-hr'),
  maxHr: document.getElementById('input-max-hr'),
  place: document.getElementById('input-place'),
  effort: document.getElementById('input-effort'),
  notes: document.getElementById('input-notes'),
};

let session = null; // The session being logged, or null when closed.
let pastExercises = new Map(); // Earlier results for each exercise name.
let startingValues = ''; // What the form held when it opened.
let afterSave; // Set by openLog.

/* ---------- Earlier exercises ---------- */

// Collects each exercise's most recent result up to this session's date.
// Names are matched in lower case, so "squat" and "Squat" are the same.
function findPastExercises(sessions) {
  const past = new Map();
  const logged = sessions
    .filter((item) => item.id !== session.id && item.log)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const item of logged) {
    for (const exercise of item.log.exercises) {
      const key = exercise.name.toLowerCase();
      const known = past.get(key) ?? { name: exercise.name, date: '', results: [] };
      if (item.date <= session.date) {
        if (known.id !== item.id) {
          Object.assign(known, { id: item.id, date: item.date, results: [] });
        }
        known.results.push(describeExercise(exercise));
      }
      past.set(key, known);
    }
  }
  return past;
}

function showLastTime(row) {
  const name = row.querySelector('[name="name"]').value.trim().toLowerCase();
  const past = pastExercises.get(name);
  const results = past?.results.filter(Boolean).join(', ');
  row.querySelector('.last-time').textContent = results
    ? `Last time: ${results} (${formatShortDate(past.date)})`
    : '';
}

/* ---------- Exercise rows ---------- */

// Numbers the rows, so a screen reader can tell them apart.
function numberExercises() {
  [...exerciseList.children].forEach((row, index) => {
    row.setAttribute('aria-label', `Exercise ${index + 1}`);
    row.querySelector('.exercise-remove')
      .setAttribute('aria-label', `Remove exercise ${index + 1}`);
  });
}

function addExercise(exercise = {}) {
  const row = exerciseTemplate.content.cloneNode(true).firstElementChild;
  for (const field of ['name', 'sets', 'reps', 'unit', 'kg']) {
    const input = row.querySelector(`[name="${field}"]`);
    input.value = exercise[field] ?? (field === 'unit' ? 'reps' : '');
  }
  row.querySelector('.exercise-remove').addEventListener('click', () => {
    row.remove();
    numberExercises();
    updateCalculated();
    document.getElementById('exercise-add').focus();
  });
  exerciseList.append(row);
  numberExercises();
  showLastTime(row);
  return row;
}

/* ---------- Reading the form ---------- */

// Everything typed in the form, exactly as it was typed.
function getFormValues() {
  const values = {};
  for (const [name, input] of Object.entries(inputs)) {
    values[name] = input.value.trim();
  }
  values.exercises = [...exerciseList.children].map((row) => {
    const exercise = {};
    for (const input of row.querySelectorAll('input, select')) {
      exercise[input.name] = input.value.trim();
    }
    return exercise;
  });
  return values;
}

function hasUnsavedChanges() {
  return session !== null && JSON.stringify(getFormValues()) !== startingValues;
}

// Stops reading the form and points at the box that needs fixing.
function reject(input, message) {
  throw Object.assign(new Error(message), { input });
}

// Reads a number box. Gives back null if it was left empty.
function readNumber(input, name, { min = 0.01, max = 100000, isWhole = false } = {}) {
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

function readTime() {
  const text = inputs.time.value.trim();
  const seconds = parseTime(text);
  if (text !== '' && seconds === null) {
    reject(inputs.time, 'Write the time like 45 (minutes), 45:30 or 1:05:00.');
  }
  return seconds;
}

function readExercises() {
  const exercises = [];
  for (const row of exerciseList.children) {
    const box = (field) => row.querySelector(`[name="${field}"]`);
    const typedName = box('name').value.trim();
    // Reuse an earlier spelling so the history stays together.
    const isSameName = (item) => item.name.toLowerCase() === typedName.toLowerCase();
    const known = [...pastExercises.values(), ...exercises].find(isSameName);
    const isBodyweight = box('kg').value.trim() === '0';
    const exercise = {
      name: known?.name ?? typedName,
      sets: readNumber(box('sets'), 'Sets', { min: 1, max: 100, isWhole: true }),
      reps: readNumber(box('reps'), 'Reps', { min: 1, max: 10000, isWhole: true }),
      unit: box('unit').value,
      kg: isBodyweight ? null : readNumber(box('kg'), 'Weight', { max: 1000 }),
    };

    if (exercise.name) {
      exercises.push(exercise);
    } else if (exercise.sets || exercise.reps || exercise.kg) {
      reject(box('name'), 'Give each exercise a name.');
    }
  }
  return exercises;
}

// Turns the form into a result ready to save.
// Boxes the sport doesn't use are empty, so they become null.
function readLog() {
  const isSwim = session.sport === 'swim';
  // Metres for a swim, kilometres for the rest. The limits catch mix-ups.
  const distanceRules = isSwim ? { min: 1, max: 50000, isWhole: true } : { max: 1000 };
  const heartRate = { min: 30, max: 250, isWhole: true };
  const log = {
    distance: readNumber(inputs.distance, 'Distance', distanceRules),
    seconds: readTime(),
    longest: readNumber(inputs.longest, 'Longest non-stop', { min: 1, isWhole: true }),
    avgHr: readNumber(inputs.avgHr, 'Average heart rate', heartRate),
    maxHr: readNumber(inputs.maxHr, 'Max heart rate', heartRate),
    place: inputs.place.value || null,
    exercises: readExercises(),
    effort: Number(inputs.effort.value) || null,
    notes: inputs.notes.value.trim(),
  };

  if (log.avgHr && log.maxHr && log.avgHr > log.maxHr) {
    reject(inputs.maxHr, "Max heart rate can't be lower than the average.");
  }
  if (log.longest && log.distance && log.longest > log.distance) {
    reject(inputs.longest, "Longest non-stop can't be more than the distance.");
  }
  const { exercises, ...others } = log;
  if (exercises.length === 0 && !Object.values(others).some(Boolean)) {
    const firstBox = form.querySelector('input:not([hidden] *)') ?? inputs.effort;
    reject(firstBox, 'Fill in at least one box.');
  }
  return log;
}

// Shows the pace, speed or total sets while typing.
function updateCalculated() {
  const { sport } = session;
  if (sport === 'strength') {
    const sets = getFormValues().exercises.map((item) => ({ sets: parseNumber(item.sets, true) }));
    calculated.textContent = `Total sets: ${countSets(sets)}`;
    return;
  }
  const distance = parseNumber(inputs.distance.value.trim(), sport === 'swim');
  const seconds = parseTime(inputs.time.value.trim());
  const pace = describePace(sport, distance, seconds);
  const name = sport === 'bike' ? 'Average speed' : 'Pace';
  calculated.textContent = pace ? `${name}: ${pace}` : '';
}

/* ---------- Saving ---------- */

// Saves a result, or removes it if log is null. True means it worked.
function storeLog(log) {
  let wasFound = false;
  const problem = changeData((data) => {
    const saved = data.sessions.find((item) => item.id === session.id);
    if (saved) {
      saved.log = log;
      saved.done = log ? true : saved.done;
      wasFound = true;
    }
  });

  if (problem) {
    error.textContent = PROBLEMS[problem];
  } else if (!wasFound) {
    error.textContent = "This session was deleted somewhere else, so the result can't be saved.";
  }
  return !problem && wasFound;
}

function closeLog() {
  session = null; // Marks anything typed as finished with.
  dialog.close();
}

function saveLog(event) {
  event.preventDefault(); // Stop the browser reloading the page.
  let log;
  try {
    log = readLog();
  } catch (problem) {
    if (!problem.input) {
      throw problem; // Not one of ours, so don't hide it.
    }
    error.textContent = problem.message;
    problem.input.focus();
    return;
  }

  if (storeLog(log)) {
    closeLog();
    afterSave();
  }
}

async function removeLog() {
  if (await askToConfirm('Remove this result?', 'Remove') && storeLog(null)) {
    closeLog();
    afterSave();
  }
}

/* ---------- Opening ---------- */

// Opens the form for a session. onSaved runs after a change is saved.
export function openLog(sessionToLog, onSaved) {
  session = sessionToLog;
  afterSave = onSaved;
  const { sport, log } = session;

  pastExercises = findPastExercises(readData().data?.sessions ?? []);
  exerciseNames.replaceChildren(
    ...[...pastExercises.values()].map((past) => new Option('', past.name)),
  );

  // Show only the parts this sport needs.
  for (const part of form.querySelectorAll('[data-sports]')) {
    part.hidden = !part.dataset.sports.split(' ').includes(sport);
  }
  distanceLabel.textContent = sport === 'swim' ? 'Distance (m)' : 'Distance (km)';
  title.textContent = session.title;
  error.textContent = '';
  removeButton.hidden = !log;

  for (const [name, input] of Object.entries(inputs)) {
    input.value = log?.[name] ?? '';
  }
  inputs.time.value = log?.seconds ? formatTime(log.seconds) : '';

  exerciseList.replaceChildren();
  if (sport === 'strength') {
    const exercises = log?.exercises.length ? log.exercises : [{}];
    exercises.forEach((exercise) => addExercise(exercise));
  }

  updateCalculated();
  startingValues = JSON.stringify(getFormValues());
  dialog.showModal();
  form.scrollTop = 0; // Browsers remember the last scroll position.
  document.getElementById('log-heading').focus();
}

// Connects the buttons. Called once, when the app starts.
export function startLog() {
  for (let effort = 1; effort <= 10; effort += 1) {
    const hint = { 1: ' (very easy)', 5: ' (moderate)', 10: ' (all out)' }[effort] ?? '';
    inputs.effort.append(new Option(`${effort}${hint}`, effort));
  }

  const cancel = async () => {
    if (await canDiscard(hasUnsavedChanges)) {
      closeLog();
    }
  };
  document.getElementById('log-close').addEventListener('click', cancel);
  document.getElementById('log-cancel').addEventListener('click', cancel);
  removeButton.addEventListener('click', removeLog);
  form.addEventListener('submit', saveLog);
  form.addEventListener('input', updateCalculated);

  document.getElementById('exercise-add').addEventListener('click', () => {
    addExercise().querySelector('input').focus();
  });
  exerciseList.addEventListener('input', (event) => {
    showLastTime(event.target.closest('.exercise'));
  });

  protectPopup(dialog, hasUnsavedChanges, closeLog);
}
