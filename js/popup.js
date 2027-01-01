// Protects a pop-up form, so typed text can't be lost by accident.

import { askToConfirm, cancelQuestion } from './confirm.js';

// Checks that it's OK to lose unsaved changes. True means go ahead.
export async function canDiscard(hasUnsavedChanges) {
  return !hasUnsavedChanges() || askToConfirm('Discard your changes?', 'Discard');
}

// Watches for the ways a pop-up can close without its own buttons.
// hasUnsavedChanges and closePopup are functions from the form's own file.
export function protectPopup(dialog, hasUnsavedChanges, closePopup) {
  // The Esc key
  dialog.addEventListener('cancel', async (event) => {
    event.preventDefault();
    if (await canDiscard(hasUnsavedChanges)) {
      closePopup();
    }
  });

  // Browsers can force a pop-up shut, for example if Esc is pressed
  // several times. If that would lose typed text, open it again.
  dialog.addEventListener('close', () => {
    if (hasUnsavedChanges()) {
      cancelQuestion();
      dialog.showModal();
    }
  });

  // The back button changes the tab, so don't leave the pop-up behind,
  // unless that would lose typed text.
  window.addEventListener('hashchange', () => {
    if (!hasUnsavedChanges()) {
      closePopup();
    }
  });
}
