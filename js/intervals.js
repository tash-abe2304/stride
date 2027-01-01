// The Intervals part of the "Log result" form: one row for each interval.
// Distances are saved in metres for every sport, but typed in km for the bike.

import {
  describeIntervalPace, formatTime, parseNumber, parseTime, summariseIntervals,
} from './calculate.js';
import { readNumber, reject } from './fields.js';

const list = document.getElementById('interval-list');
const columnNames = document.getElementById('interval-columns');
const distanceName = document.getElementById('interval-distance-name');
const summary = document.getElementById('interval-summary');
const addButton = document.getElementById('interval-add');
const template = document.getElementById('interval-template');

let sport = ''; // The sport of the session being logged.

const getBox = (row, name) => row.querySelector(`[name="${name}"]`);
const getUnit = () => (sport === 'bike' ? 'km' : 'm');
const toMetres = (distance) => (sport === 'bike' ? Math.round(distance * 1000) : distance);

// "45" could mean minutes or seconds here, so a time must have a colon.
function parseIntervalTime(text) {
  return text.includes(':') ? parseTime(text) : null;
}

// Numbers the rows, and names each box for screen readers.
function numberRows() {
  [...list.children].forEach((row, index) => {
    const name = `Interval ${index + 1}`;
    row.setAttribute('aria-label', name);
    row.querySelector('.interval-number').textContent = index + 1;
    getBox(row, 'distance').setAttribute('aria-label', `${name} distance (${getUnit()})`);
    getBox(row, 'time').setAttribute('aria-label', `${name} time`);
    row.querySelector('.row-remove').setAttribute('aria-label', `Remove interval ${index + 1}`);
  });
  columnNames.hidden = list.children.length === 0;
}

function addRow(distance, time) {
  const row = template.content.cloneNode(true).firstElementChild;
  getBox(row, 'distance').value = distance;
  getBox(row, 'time').value = time;
  row.querySelector('.row-remove').addEventListener('click', () => {
    row.remove();
    numberRows();
    updateIntervals();
    addButton.focus();
  });
  list.append(row);
  numberRows();
  return row;
}

// Adds a row that starts with the last row's distance. If that row only
// has a time (e.g. 4 × 3 min), the time is copied instead.
function addNextRow() {
  const last = list.lastElementChild;
  const distance = last ? getBox(last, 'distance').value.trim() : '';
  const time = last && !distance ? getBox(last, 'time').value.trim() : '';
  const row = addRow(distance, time);
  updateIntervals();
  getBox(row, distance ? 'time' : 'distance').focus();
}

// Everything typed in the rows, exactly as it was typed.
export function getIntervalValues() {
  return [...list.children].map((row) => ({
    distance: getBox(row, 'distance').value.trim(),
    time: getBox(row, 'time').value.trim(),
  }));
}

// Shows each row's pace, then the average and fastest, while typing.
export function updateIntervals() {
  const intervals = getIntervalValues().map(({ distance, time }) => ({
    metres: toMetres(parseNumber(distance, sport !== 'bike')),
    seconds: parseIntervalTime(time),
  }));
  intervals.forEach((interval, index) => {
    list.children[index].querySelector('.interval-pace').textContent = describeIntervalPace(sport, interval);
  });
  summary.textContent = summariseIntervals(sport, intervals);
}

// Checks the rows and turns them into intervals ready to save.
// Rows left completely empty are skipped.
export function readIntervals() {
  // The limits catch km typed as metres, and metres typed as km.
  const rules = sport === 'bike' ? { max: 200 } : { min: 10, max: 50000, isWhole: true };
  const intervals = [];

  [...list.children].forEach((row, index) => {
    const name = `Interval ${index + 1}`;
    const distance = readNumber(getBox(row, 'distance'), `${name} distance (${getUnit()})`, rules);
    const timeBox = getBox(row, 'time');
    const text = timeBox.value.trim();
    const seconds = parseIntervalTime(text);
    if (text && !seconds) {
      reject(timeBox, `Write ${name.toLowerCase()}'s time like 1:45, or 0:45 for 45 seconds.`);
    }
    if (distance || seconds) {
      intervals.push({ metres: distance && toMetres(distance), seconds });
    }
  });
  return intervals;
}

// Fills the rows when the form opens.
export function showIntervals(newSport, intervals) {
  sport = newSport;
  distanceName.textContent = sport === 'bike' ? 'Km' : 'Metres';
  list.replaceChildren();
  numberRows();
  for (const { metres, seconds } of intervals) {
    const distance = sport === 'bike' && metres ? metres / 1000 : metres;
    addRow(distance ?? '', seconds ? formatTime(seconds) : '');
  }
  updateIntervals();
}

// Connects the button. Called once, when the app starts.
export function startIntervals() {
  addButton.addEventListener('click', addNextRow);
  list.addEventListener('input', updateIntervals);
}
