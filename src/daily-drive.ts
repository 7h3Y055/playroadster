import { canDrive, dailyRoute, laneNames, solveRoute } from './daily-route';

const selector = document.querySelector<HTMLSelectElement>('#drive-date')!;
const grid = document.querySelector<HTMLTableSectionElement>('#route-grid')!;
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-lane]');
const undo = document.querySelector<HTMLButtonElement>('#undo')!;
const retry = document.querySelector<HTMLButtonElement>('#retry')!;
const solution = document.querySelector<HTMLDetailsElement>('#solution')!;
const status = document.querySelector<HTMLElement>('#road-status')!;
const formatDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const now = new Date();
for (let offset = 0; offset < 7; offset++) {
  const date = new Date(now);
  date.setUTCDate(now.getUTCDate() - offset);
  selector.add(new Option((offset === 0 ? 'Today · ' : '') + formatDate.format(date), date.toISOString().slice(0, 10)));
}

const tileNames: Record<string, string> = { 'o': 'token', '#': 'barrier', '.': 'open' };
const symbols: Record<string, string> = { 'o': '●', '#': '▧', '.': '·' };
let route: string[];
let bestRoute: NonNullable<ReturnType<typeof solveRoute>>;
let path: number[] = [];
let record: number | null;
const sessionBests = new Map<string, number>();

function loadRecord(): number | null {
  let best = sessionBests.get(selector.value) ?? null;
  try {
    const saved = localStorage.getItem('roadster_daily_' + selector.value);
    if (saved !== null && /^[0-8]$/.test(saved) && Number(saved) <= bestRoute.tokens) {
      best = Math.max(best ?? 0, Number(saved));
    }
  } catch { /* Browser storage is optional. */ }
  return best;
}

function tokenCount() {
  return path.filter((lane, gate) => route[gate][lane] === 'o').length;
}

function describeFirstMiss(): string {
  let earned = 0;
  for (const [gate, lane] of path.entries()) {
    const from = path[gate - 1] ?? 1;
    const available = solveRoute(route.slice(gate), from)!;
    earned += Number(route[gate][lane] === 'o');
    const possibleFromHere = earned + solveRoute(route.slice(gate + 1), lane)!.tokens;
    if (possibleFromHere < bestRoute.tokens) {
      return 'At gate ' + (gate + 1) + ', taking ' + laneNames[lane].toLowerCase()
        + ' limited your finish to ' + possibleFromHere + '. From the same approach, '
        + laneNames[available.path[0]].toLowerCase() + ' kept ' + bestRoute.tokens + ' within reach.';
    }
  }
  return 'Your line reaches the maximum for this map.';
}

function draw() {
  const current = path.at(-1) ?? 1;
  const tokens = tokenCount();
  const finished = path.length === route.length;
  grid.replaceChildren();
  route.forEach((row, gate) => {
    const tr = grid.insertRow();
    if (gate === path.length) tr.className = 'next';
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = String(gate + 1);
    tr.append(label);
    [...row].forEach((tile, lane) => {
      const cell = tr.insertCell();
      const driven = path[gate] === lane;
      cell.dataset.tile = tile;
      cell.textContent = symbols[tile] + (driven ? ' ✓' : '');
      cell.setAttribute('aria-label', tileNames[tile] + (driven ? ', chosen' : ''));
      cell.classList.toggle('driven', driven);
    });
  });

  let exits = 0;
  buttons.forEach((button, lane) => {
    const legal = !finished && canDrive(route[path.length], current, lane);
    button.disabled = !legal;
    if (legal) exits++;
  });
  undo.disabled = retry.disabled = path.length === 0;
  document.querySelector('#earned')!.textContent = String(tokens);
  document.querySelector('#possible')!.textContent = String(bestRoute.tokens);
  document.querySelector('#record')!.textContent = record === null ? '—' : String(record);
  solution.hidden = !finished;
  if (!finished) solution.open = false;
  if (finished) {
    document.querySelector('#debrief')!.textContent = describeFirstMiss();
    status.textContent = tokens === bestRoute.tokens
      ? 'Perfect drive. You found all ' + tokens + ' reachable tokens.'
      : 'Finished with ' + tokens + ' of ' + bestRoute.tokens + ' possible tokens. Undo a move or compare your line with a best route.';
  } else if (!exits) {
    status.textContent = 'The next gate is blocked from ' + laneNames[current].toLowerCase() + '. Undo a move to approach it from another lane.';
  } else {
    const choices = [...route[path.length]].map((tile, lane) => laneNames[lane] + ' ' + tileNames[tile]).join(', ');
    status.textContent = 'Gate ' + (path.length + 1) + ' from ' + laneNames[current].toLowerCase() + '. ' + choices + '.';
  }
}

function start() {
  path = [];
  route = dailyRoute(selector.value);
  bestRoute = solveRoute(route)!;
  record = loadRecord();
  document.querySelector('#map-date')!.textContent = formatDate.format(new Date(selector.value + 'T00:00:00Z')) + ' · UTC';
  document.querySelector('#best-path')!.textContent = bestRoute.path.map(lane => laneNames[lane]).join(' → ');
  draw();
}
buttons.forEach((button, lane) => button.addEventListener('click', () => {
  if (path.length === route.length || !canDrive(route[path.length], path.at(-1) ?? 1, lane)) return;
  path.push(lane);
  if (path.length === route.length) {
    const tokens = tokenCount();
    record = Math.max(loadRecord() ?? 0, tokens);
    sessionBests.set(selector.value, record);
    try { localStorage.setItem('roadster_daily_' + selector.value, String(record)); } catch { /* Session best still works. */ }
  }
  draw();
}));
selector.addEventListener('change', start);
undo.addEventListener('click', () => { path.pop(); draw(); });
retry.addEventListener('click', start);
start();
document.getElementById('puzzle')!.hidden = false;
document.getElementById('scorecard')!.hidden = false;
