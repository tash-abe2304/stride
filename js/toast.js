// Shows a short message above the tab bar, then hides it again.

const toast = document.getElementById('toast');
let hideTimer;

export function showToast(text) {
  clearTimeout(hideTimer);
  toast.textContent = text;
  toast.classList.add('is-visible');
  hideTimer = setTimeout(() => toast.classList.remove('is-visible'), 5000);
}
