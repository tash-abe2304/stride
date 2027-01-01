// Start-up and switching between the four tabs.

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

  document.title = `${TABS[current]} · Stride`;
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', showCurrentTab);
showCurrentTab();
