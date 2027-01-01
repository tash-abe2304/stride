// The Plan screen: load the example plan and show a short summary.

import { parsePlan } from './csv.js';
import { formatShortDate } from './dates.js';
import { PROBLEMS, changeData, readData } from './store.js';

const heading = document.getElementById('plan-heading');
const summary = document.getElementById('plan-summary');
const loadButton = document.getElementById('load-example');
const message = document.getElementById('plan-message');

// Describes a plan, e.g. "206 sessions, 28 Dec – 23 Jun".
function describePlan(sessions) {
  const dates = sessions.map((session) => session.date).sort();
  const first = formatShortDate(dates[0]);
  const last = formatShortDate(dates[dates.length - 1]);
  const word = sessions.length === 1 ? 'session' : 'sessions';
  return `${sessions.length} ${word}, ${first} – ${last}`;
}

// Updates the Plan screen to match what is saved.
export function showPlan() {
  const { data, problem } = readData();
  const isEmpty = !problem && data.sessions.length === 0;

  loadButton.hidden = !isEmpty;
  message.textContent = ''; // Clear any message from an earlier visit.

  if (problem) {
    heading.textContent = 'Plan unavailable';
    summary.textContent = "Your sessions can't be shown right now.";
  } else if (isEmpty) {
    heading.textContent = 'No plan yet';
    summary.textContent = 'Load the example to see how Stride works with a full training plan.';
  } else {
    heading.textContent = 'Plan locked in';
    summary.textContent = describePlan(data.sessions);
  }
}

// Fetches the example plan file and saves its sessions.
async function loadExamplePlan() {
  loadButton.disabled = true;
  message.textContent = 'Loading…';

  try {
    const response = await fetch('./assets/example-plan.csv');
    if (!response.ok) {
      throw new Error('The example plan file could not be fetched');
    }

    const { sessions, badRows } = parsePlan(await response.text());
    if (sessions.length === 0 || badRows.length > 0) {
      throw new Error('The example plan file has mistakes in it');
    }

    const problem = changeData((data) => {
      // Another browser tab may have added a plan, so check again.
      if (data.sessions.length === 0) {
        data.sessions = sessions;
      }
    });

    showPlan();
    message.textContent = problem ? PROBLEMS[problem] : 'Saved on this device.';
  } catch {
    message.textContent = "The example plan couldn't be loaded. Check your connection and try again.";
  } finally {
    loadButton.disabled = false;
  }
}

// Connects the button. Called once, when the app starts.
export function startPlan() {
  loadButton.addEventListener('click', loadExamplePlan);
}
