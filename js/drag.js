// Drag a session card to another day in the week.
// Mouse: press and move. Touch: hold for a moment first, so that an
// ordinary swipe still scrolls the page.

const HOLD_TIME = 400; // Thousandths of a second
const MOVE_LIMIT = 8; // Pixels a finger can wobble before it counts as moving
const EDGE = 80; // How close to the top or bottom starts scrolling, in pixels
const SCROLL_SPEED = 8; // Pixels per screen refresh

let drag = null; // What's being dragged, or null.
let dayList; // The seven days. Set by startDragging.
let onDrop; // Set by startDragging.

function getCardId(card) {
  return card.querySelector('[data-session-id]').dataset.sessionId;
}

// Moves the card under the pointer and lights up the day below it.
function followPointer() {
  const scrolled = window.scrollY - drag.startScroll;
  drag.card.style.transform = `translateY(${drag.y - drag.startY + scrolled}px)`;

  // The dragged card ignores the pointer (see style.css), so this finds
  // whatever is underneath it. Only the height matters, so always look in
  // the middle of the column, even if the pointer drifts to the side.
  const column = dayList.getBoundingClientRect();
  const middle = column.left + column.width / 2;
  const day = document.elementFromPoint(middle, drag.y)?.closest('.day') ?? null;
  if (day !== drag.day) {
    drag.day?.classList.remove('is-drop-target');
    day?.classList.add('is-drop-target');
    drag.day = day;
  }
}

// Scrolls while the card is held near the top or bottom of the screen.
function scrollNearEdges() {
  if (!drag?.isLifted) {
    return;
  }
  // The card leaves the page if the week is redrawn while it's held.
  if (!drag.card.isConnected) {
    stopDrag();
    return;
  }
  const top = document.getElementById('week-bar').getBoundingClientRect().bottom;
  const bottom = document.querySelector('.tab-bar').getBoundingClientRect().top;
  const isMondayHidden = drag.card.closest('.week-content').getBoundingClientRect().top < top;

  // Wait for a real move, so a slow tap near an edge doesn't scroll.
  if (drag.hasMoved) {
    if (drag.y < top + EDGE && isMondayHidden) {
      window.scrollBy(0, -SCROLL_SPEED);
    } else if (drag.y > bottom - EDGE) {
      window.scrollBy(0, SCROLL_SPEED);
    }
  }
  followPointer();
  requestAnimationFrame(scrollNearEdges);
}

function liftCard() {
  drag.isLifted = true;
  drag.startScroll = window.scrollY;
  drag.card.classList.add('is-dragging');
  requestAnimationFrame(scrollNearEdges);
}

// Ends the drag and puts the card back where it came from.
function stopDrag() {
  if (!drag) {
    return;
  }
  clearTimeout(drag.holdTimer);
  drag.card.classList.remove('is-dragging');
  drag.card.style.transform = '';
  drag.day?.classList.remove('is-drop-target');
  drag = null;
}

// Letting go also counts as a click, which would open the card. Block it.
function blockNextClick() {
  const block = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener('click', block, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', block, { capture: true }), 100);
}

function handlePress(event) {
  const card = event.target.closest('.session');
  const isMainButton = event.isPrimary && event.button === 0;
  if (!card || !isMainButton || event.target.closest('.tick')) {
    return;
  }

  stopDrag();
  drag = {
    card,
    isLifted: false,
    hasMoved: false,
    isMouse: event.pointerType === 'mouse',
    startX: event.clientX,
    startY: event.clientY,
    x: event.clientX,
    y: event.clientY,
    day: null,
  };
  if (!drag.isMouse) {
    drag.holdTimer = setTimeout(liftCard, HOLD_TIME);
  }
}

function handleMove(event) {
  if (!drag || !event.isPrimary) {
    return;
  }
  drag.x = event.clientX;
  drag.y = event.clientY;

  const distance = Math.hypot(drag.x - drag.startX, drag.y - drag.startY);
  if (distance <= MOVE_LIMIT) {
    return;
  }
  if (!drag.isLifted && !drag.isMouse) {
    stopDrag(); // Moved before the hold finished, so it's a scroll.
    return;
  }
  drag.hasMoved = true;
  if (!drag.isLifted) {
    liftCard();
  }
}

function handleRelease(event) {
  if (!drag || !event.isPrimary) {
    return;
  }
  if (!drag.hasMoved) {
    stopDrag(); // An ordinary tap, which opens the card.
    return;
  }

  drag.x = event.clientX;
  drag.y = event.clientY;
  followPointer();
  const { card, day } = drag;
  const startDate = card.closest('.day')?.dataset.date;
  stopDrag();
  blockNextClick();

  if (day && startDate && day.dataset.date !== startDate) {
    onDrop(getCardId(card), day.dataset.date);
  }
}

// Makes the cards inside list draggable. Called once, when the app starts.
// drop is called with the session's id and its new date.
export function startDragging(list, drop) {
  dayList = list;
  onDrop = drop;

  list.addEventListener('pointerdown', handlePress);
  window.addEventListener('pointermove', handleMove);
  window.addEventListener('pointerup', handleRelease);
  window.addEventListener('pointercancel', stopDrag);
  window.addEventListener('blur', stopDrag);
  window.addEventListener('hashchange', stopDrag);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      stopDrag();
    }
  });

  // Once a card is lifted, stop the finger from scrolling the page too.
  list.addEventListener('touchmove', (event) => {
    if (drag?.isLifted) {
      event.preventDefault();
    }
  }, { passive: false });

  // Stop a long press opening the phone's own menu.
  list.addEventListener('contextmenu', (event) => {
    if (drag) {
      event.preventDefault();
    }
  });
}
