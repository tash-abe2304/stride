// Asks "are you sure?" in a small pop-up.

const dialog = document.getElementById('confirm-dialog');
const question = document.getElementById('confirm-question');
const yesButton = document.getElementById('confirm-yes');

// Waits for an answer. Gives back true only if the yes button was tapped.
export function askToConfirm(questionText, yesText) {
  question.textContent = questionText;
  yesButton.textContent = yesText;
  dialog.returnValue = '';
  dialog.showModal();

  // The tapped button's value in index.html becomes dialog.returnValue.
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'yes');
    }, { once: true });
  });
}

// Takes the question away, which counts as answering no.
export function cancelQuestion() {
  dialog.close();
}

// The back button changes the tab, so don't leave a question behind.
window.addEventListener('hashchange', cancelQuestion);
