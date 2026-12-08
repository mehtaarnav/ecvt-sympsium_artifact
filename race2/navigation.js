// Race 2 opens the existing race, then returns to the drivetrain.
const raceButton = document.getElementById('raceButton');
document.getElementById('exitRace').addEventListener('click', () => {
  window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
  raceButton.focus();
});
if (new URLSearchParams(location.search).get('race') === '1') {
  try { history.replaceState(null, '', location.pathname + location.hash); } catch {}
  raceButton.click();
}
