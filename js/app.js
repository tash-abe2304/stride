// Start-up and switching between the four tabs.

import { startCalendar } from './calendar.js';
import { startLog } from './log.js';
import { showPlan, startPlan } from './plan.js';
import { startSession } from './session.js';
import { PROBLEMS, askToKeepData, readData } from './store.js';
import { drawWeek, showWeek, startWeek } from './week.js';

const TABS = {
  week: 'Week',
  plan: 'Plan',
  progress: 'Progress',
  settings: 'Settings',
};

// Reads the tab from the address, e.g. "#plan" gives "plan".
// Anything we don't recognise falls back to the Week screen.
function getCurrentTab() {
  const name = window.location.hash.slice(1);
  return Object.hasOwn(TABS, name) ? name : 'week';
}

// Shows a warning on every screen if saved data can't be used.
function warnAboutStorage() {
  const { problem } = readData();
  const warning = document.getElementById('storage-warning');
  warning.hidden = !problem;
  warning.textContent = problem ? PROBLEMS[problem] : '';
}

// Shows the current tab's screen, hides the others and highlights its tab.
function showCurrentTab() {
  const current = getCurrentTab();

  for (const name of Object.keys(TABS)) {
    const screen = document.getElementById(`screen-${name}`);
    const link = document.querySelector(`.tab[href="#${name}"]`);

    screen.hidden = name !== current;

    if (name === current) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  warnAboutStorage();
  window.scrollTo(0, 0);
  if (current === 'week') {
    showWeek();
  } else if (current === 'plan') {
    showPlan();
  }

  document.title = `${TABS[current]} · Stride`;
}

// Stop the browser restoring an old scroll position over our own.
window.history.scrollRestoration = 'manual';

window.addEventListener('hashchange', showCurrentTab);
startWeek();
startSession(drawWeek);
startCalendar();
startLog();
startPlan();
askToKeepData();
showCurrentTab();
