const newsletter = document.querySelector('[data-visitor-form="newsletter"]');

if (newsletter?.querySelector('[data-demo-fields]')) {
  const status = newsletter.querySelector('[role="status"]');
  let toastTimer;
  newsletter.addEventListener('submit', event => {
    event.preventDefault();
    status.textContent = 'This is a demo. Newsletter signup is not connected yet.';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { status.textContent = ''; }, 4500);
    newsletter.reset();
  });
}
