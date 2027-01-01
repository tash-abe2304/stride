// Works out times, pace and speed, and describes results in words.
// Times are saved as a number of seconds.

// Reads a time someone typed and gives back seconds, or null if it isn't one.
// "45" is minutes, "45:30" is minutes:seconds, "1:05:00" adds hours.
export function parseTime(text) {
  const match = /^(?:(\d{1,2}):(?=\d{2}:))?(\d{1,3})(?::(\d{2}))?$/.exec(text);
  if (!match) {
    return null;
  }

  const [hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  const hasHours = match[1] !== undefined;
  if (seconds > 59 || (hasHours && minutes > 59)) {
    return null;
  }
  return hours * 3600 + minutes * 60 + seconds || null;
}

// Turns seconds into text, e.g. 2730 gives "45:30".
export function formatTime(totalSeconds) {
  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = String(rounded % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

// Reads a number someone typed, allowing "5,2" as well as "5.2".
// Where only whole numbers make sense, "1,500" means 1500.
// Gives back null if it isn't a plain number.
export function parseNumber(text, isWhole = false) {
  if (isWhole && /^\d{1,3}(,\d{3})+$/.test(text)) {
    return Number(text.replaceAll(',', ''));
  }
  return /^(\d+([.,]\d+)?|[.,]\d+)$/.test(text) ? Number(text.replace(',', '.')) : null;
}

// Keeps at most two decimal places, e.g. 12.300000000000001 gives 12.3.
export function tidyNumber(number) {
  return Number(number.toFixed(2));
}

// Pace for a run or swim, speed for a ride. Empty if something is missing.
export function describePace(sport, distance, seconds) {
  if (!distance || !seconds) {
    return '';
  }
  if (sport === 'run') {
    return `${formatTime(seconds / distance)} /km`;
  }
  if (sport === 'bike') {
    return `${(distance / (seconds / 3600)).toFixed(1)} km/h`;
  }
  if (sport === 'swim') {
    return `${formatTime((seconds / distance) * 100)} /100 m`;
  }
  return '';
}

// Pace or speed for one interval. Its distance is always in metres.
export function describeIntervalPace(sport, { metres, seconds }) {
  return describePace(sport, sport === 'swim' ? metres : metres / 1000, seconds);
}

// The average and fastest pace, once two intervals have a distance and a time.
export function summariseIntervals(sport, intervals) {
  const timed = intervals.filter(({ metres, seconds }) => metres && seconds);
  if (timed.length < 2) {
    return '';
  }

  const total = { metres: 0, seconds: 0 };
  let fastest = timed[0];
  for (const interval of timed) {
    total.metres += interval.metres;
    total.seconds += interval.seconds;
    if (interval.metres / interval.seconds > fastest.metres / fastest.seconds) {
      fastest = interval;
    }
  }
  return `Average: ${describeIntervalPace(sport, total)}\nFastest: ${describeIntervalPace(sport, fastest)}`;
}

// Describes one interval, e.g. "2. 800 m · 5:12 · 6:30 /km".
function describeInterval(sport, interval, number) {
  const { metres, seconds } = interval;
  const distance = sport === 'bike' ? `${metres / 1000} km` : `${metres?.toLocaleString('en')} m`;
  const parts = [
    metres && distance,
    seconds && formatTime(seconds),
    describeIntervalPace(sport, interval),
  ];
  return `${number}. ${parts.filter(Boolean).join(' · ')}`;
}

// Describes one exercise's numbers, e.g. "3 × 8 × 30 kg" or "3 × 45 sec".
export function describeExercise({ sets, reps, unit, kg }) {
  const parts = [];
  if (sets) {
    parts.push(reps ? sets : `${sets} ${sets === 1 ? 'set' : 'sets'}`);
  }
  if (reps) {
    const word = unit === 'reps' && reps === 1 ? 'rep' : unit;
    const needsWord = unit === 'sec' || !sets;
    parts.push(needsWord ? `${reps} ${word}` : reps);
  }
  if (kg) {
    parts.push(`${kg} kg`);
  }
  return parts.join(' × ');
}

export function countSets(exercises) {
  return exercises.reduce((total, exercise) => total + (exercise.sets ?? 0), 0);
}

// Describes a whole result as a list of lines.
export function describeLog(sport, log) {
  const distanceUnit = sport === 'swim' ? 'm' : 'km';
  const main = [
    log.distance && `${log.distance.toLocaleString('en')} ${distanceUnit}`,
    log.seconds && formatTime(log.seconds),
    describePace(sport, log.distance, log.seconds),
    log.place,
  ];
  const heart = [
    log.avgHr && `${log.avgHr} average`,
    log.maxHr && `${log.maxHr} max`,
  ];
  const join = (parts) => parts.filter(Boolean).join(' · ');
  const totalSets = countSets(log.exercises);

  const lines = [
    join(main),
    log.longest && `Longest non-stop: ${log.longest} m`,
    join(heart) && `Heart rate: ${join(heart)}`,
    log.intervals.length > 0 && 'Intervals:',
    ...log.intervals.map((interval, index) => describeInterval(sport, interval, index + 1)),
    summariseIntervals(sport, log.intervals),
    ...log.exercises.map((exercise) => `${exercise.name} ${describeExercise(exercise)}`.trim()),
    totalSets && `Total sets: ${totalSets}`,
    log.effort && `Effort: ${log.effort}/10`,
    log.notes,
  ];
  return lines.filter(Boolean);
}
