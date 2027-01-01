// Shows a short message above the tab bar, then hides it again.

const toast = document.getElementById('toast');
const toastText = document.getElementById('toast-text');
const undoButton = document.getElementById('toast-undo');
let hideTimer;

function hideToast() {
  toast.classList.remove('is-visible');
}

// undo is optional: a function to run if the Undo button is tapped.
export function showToast(text, undo = null) {
  clearTimeout(hideTimer);
  toastText.textContent = text;
  undoButton.hidden = !undo;
  undoButton.onclick = () => {
    hideToast();
    undo();
  };
  toast.classList.add('is-visible');
  hideTimer = setTimeout(hideToast, 5000);
}
