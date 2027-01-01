// Saves and loads everything Stride remembers.
// This is the only file allowed to touch localStorage.

const STORAGE_KEY = 'stride.v1';
const CURRENT_VERSION = 2;

// What each storage problem means, in words we can show on screen.
export const PROBLEMS = {
  blocked: "Stride can't use this browser's storage, so nothing can be saved. Check that you're not in a private window.",
  damaged: "Stride found saved data but couldn't read it. It has been left untouched, and nothing new will be saved over it.",
  newer: 'Your data was saved by a newer version of Stride. Close the app and open it again to update.',
  notSaved: "That couldn't be saved. This browser's storage may be full or blocked.",
};

// The starting point for someone who has never used the app.
function createEmptyData() {
  return {
    version: CURRENT_VERSION,
    sessions: [],
    races: [],
    benchmarks: [],
    settings: {
      sports: [],
      goal: '',
      goalDate: '',
      onboarded: false,
      lastBackupDate: '',
    },
  };
}

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Makes a new session that hasn't been done yet.
export function createSession({ date, sport, title, details }) {
  return {
    id: createId(),
    date,
    sport,
    title,
    details,
    done: false,
    log: null,
    pbs: [],
  };
}

// Checks that saved data has the main parts we expect.
function looksRight(data) {
  return Number.isInteger(data?.version)
    && data.version >= 1
    && Array.isArray(data.sessions)
    && Array.isArray(data.races)
    && Array.isArray(data.benchmarks)
    && typeof data.settings === 'object'
    && data.settings !== null;
}

// Updates data saved by an older version of Stride to the current shape.
function migrate(data) {
  if (data.version === 1) {
    // Version 2 added intervals to results.
    for (const session of data.sessions) {
      if (session.log) {
        session.log.intervals = [];
      }
    }
    data.version = 2;
  }
  return data;
}

// Loads the saved data. Gives back { data, problem }.
// If something went wrong, data is null and problem is a name from PROBLEMS.
export function readData() {
  let text;
  try {
    text = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { data: null, problem: 'blocked' };
  }

  if (text === null) {
    return { data: createEmptyData(), problem: null };
  }

  try {
    const savedData = JSON.parse(text);
    if (savedData?.version > CURRENT_VERSION) {
      return { data: null, problem: 'newer' };
    }

    // Update older data first, then check it has the current shape.
    const data = migrate(savedData);
    if (!looksRight(data)) {
      return { data: null, problem: 'damaged' };
    }
    return { data, problem: null };
  } catch {
    return { data: null, problem: 'damaged' };
  }
}

// Loads the latest data, lets makeChange edit it, then saves it.
// Gives back null if it worked, or the name of the problem if it didn't.
export function changeData(makeChange) {
  const { data, problem } = readData();
  if (problem) {
    return problem; // Never save over data we couldn't read.
  }

  makeChange(data);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return null;
  } catch {
    return 'notSaved';
  }
}

// Asks the browser not to clear our data when the device runs low on space.
export async function askToKeepData() {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // The browser said no. Saving still works, so there is nothing to do.
  }
}
