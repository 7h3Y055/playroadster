import { ScoreManager } from './managers/ScoreManager';

// Practice uses its own run and never saves records.
const practice = new ScoreManager();
const panel = document.querySelector<HTMLElement>('#combo-workshop')!;
const result = document.querySelector<HTMLOutputElement>('#practice-result')!;

panel.addEventListener('click', (event) => {
  if (!(event.target instanceof HTMLButtonElement)) return;
  const before = practice.score;
  let message: string;
  switch (event.target.dataset.action) {
    case 'miss':
      practice.registerNearMiss();
      message = 'Near miss';
      break;
    case 'trick':
      practice.registerTrick('Barrel roll');
      message = 'Landed trick';
      break;
    case 'token':
      practice.addCoin();
      message = 'Token collected';
      break;
    case 'wait':
      practice.updateCombo(3);
      message = 'Three seconds passed. Next move starts at ×1.';
      break;
    case 'reset':
      practice.reset();
      message = 'Choose your first move.';
      break;
    default:
      return;
  }
  const gain = practice.score - before;
  panel.querySelector('#practice-points')!.textContent = String(practice.score);
  panel.querySelector('#practice-mult')!.textContent = '×' + practice.comboMultiplier;
  panel.querySelector('#practice-rocket')!.textContent = practice.feverMeter + '%';
  result.value = gain > 0 ? message + ' +' + gain + ' points.' : message;
});
document.querySelector<HTMLElement>('#workshop-help')!.hidden = false;
panel.hidden = false;
