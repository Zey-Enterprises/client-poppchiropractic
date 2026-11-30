(() => {
  const history = document.querySelector('[data-practice-anniversary]');
  if (!history) return;

  const [startYear, startMonth, startDay] = history.dataset.practiceAnniversary.split('-').map(Number);
  const dateInPracticeZone = new Intl.DateTimeFormat('en-US', {
    timeZone: history.dataset.practiceTimezone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });

  function updatePracticeHistory() {
    const { year, month, day } = Object.fromEntries(
      dateInPracticeZone.formatToParts(new Date()).map(({ type, value }) => [type, Number(value)])
    );
    const beforeAnniversary = month * 100 + day < startMonth * 100 + startDay;
    const years = year - startYear - Number(beforeAnniversary);
    const display = `${years} ${years === 1 ? 'year' : 'years'}`;
    if (history.textContent !== display) history.textContent = display;
  }

  updatePracticeHistory();
  window.addEventListener('pageshow', updatePracticeHistory);
  window.addEventListener('focus', updatePracticeHistory);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updatePracticeHistory();
  });
})();
