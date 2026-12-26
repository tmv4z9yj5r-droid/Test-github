const $ = id => document.getElementById(id);
const colors = ['Red', 'Blue', 'Green', 'Yellow', 'Orange', 'Purple', 'Black', 'White'];
const defaults = { slots: 4, colors: [0, 1, 2, 3, 4, 5], repeats: true };
const storageKey = 'pegpilot-v1';
let rules, solver, remaining, rows, current;

const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const peg = (id, label = '') =>
  `<i aria-hidden="true" class="peg ${colors[id].toLowerCase()}" title="${colors[id]}">${label}</i>`;
const mini = code => `<div class="mini" role="img" aria-label="${code.map(i => colors[i]).join(', ')}">
  ${code.map(i => peg(i, colors[i] === 'Black' ? 'Bk' : colors[i][0])).join('')}</div>`;
const same = (a, b) => a.every((color, i) => color === b[i]);
const won = () => rows.at(-1)?.exact === rules.slots;
const certain = () => remaining.length === 1 && same(current.guess, remaining[0]);

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ rules, rows, current }));
  } catch {
    // The solver still works when browser storage is disabled.
  }
}

function suggest() {
  current = { guess: solver.suggest(remaining), exact: 0, misplaced: 0 };
}

function start(options, history = [], draft = null) {
  rules = options;
  solver = new Solver(rules);
  rows = history;
  remaining = rows.reduce((codes, row) => solver.filter(codes, row), solver.codes);
  if (draft) current = draft;
  else suggest();
  render();
}

function restore() {
  let state;
  try {
    state = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    return false;
  }
  const options = state?.rules;
  if (!options || ![3, 4, 5].includes(options.slots) || typeof options.repeats !== 'boolean'
      || !Array.isArray(options.colors) || options.colors.length < 4
      || !options.colors.every(i => Number.isInteger(i) && i >= 0 && i < colors.length)
      || new Set(options.colors).size !== options.colors.length
      || (!options.repeats && options.slots > options.colors.length)) return false;
  if (!Array.isArray(state.rows) || ![...state.rows, state.current].every(row =>
    Array.isArray(row?.guess) && row.guess.length === options.slots
    && row.guess.every(i => options.colors.includes(i))
    && (options.repeats || new Set(row.guess).size === options.slots)
    && [row.exact, row.misplaced].every(n => Number.isInteger(n) && n >= 0)
    && row.exact + row.misplaced <= options.slots
  )) return false;
  start(options, state.rows, state.current);
  return true;
}

function showScore() {
  $('error').textContent = '';
  $('exact').value = current.exact;
  $('misplaced').value = current.misplaced;
  for (const button of document.querySelectorAll('.stepper button')) {
    button.disabled = button.dataset.change === '-1'
      ? current[button.dataset.type] === 0
      : current.exact + current.misplaced >= rules.slots;
  }
  const confirm = certain() || current.exact === rules.slots;
  $('next').innerHTML = won() ? 'New game'
    : confirm ? `Confirm solved ${icon('check')}` : `Get next guess ${icon('arrow')}`;
  save();
}

function drawGuess(container, guess, onSelect, selected = null) {
  container.replaceChildren();
  guess.forEach((color, i) => {
    const button = document.createElement('button');
    button.innerHTML = `${peg(color)}${colors[color]}`;
    button.setAttribute('aria-label', `Position ${i + 1}: ${colors[color]}`);
    if (selected !== null) button.setAttribute('aria-pressed', i === selected);
    button.disabled = !onSelect;
    button.onclick = () => onSelect(i);
    container.append(button);
  });
}

function render() {
  $('turn').textContent = `Turn ${rows.length + (won() ? 0 : 1)}`;
  $('guess-title').textContent = won() ? 'Code cracked!' : certain() ? 'Only possible code'
    : current.custom ? 'Your guess' : 'Suggested guess';
  $('edit').hidden = won() || certain();
  drawGuess($('guess'), current.guess, $('edit').hidden ? null : editGuess);
  $('feedback').hidden = won() || certain();
  $('success').hidden = !$('feedback').hidden;
  $('success').textContent = won()
    ? `Solved in ${rows.length} ${rows.length === 1 ? 'guess' : 'guesses'}.`
    : 'Only this code fits every clue. Play it to win! If it’s wrong, undo and check your feedback.';
  $('back').hidden = !rows.length;
  $('empty').hidden = !!rows.length;
  $('log').innerHTML = rows.map(({ guess, exact, misplaced }, i) => `
    <li> <b>${i + 1}.</b> ${mini(guess)}
      <span class="result" title="Exact matches" aria-label="${exact} exact">${peg(6)}${exact}</span>
      <span class="result" title="Color only" aria-label="${misplaced} color only">${peg(7)}${misplaced}</span>
    </li>`).reverse().join('');
  $('log').scrollTop = 0;
  $('count').textContent = remaining.length.toLocaleString('en-US');
  showScore();
}

for (const button of document.querySelectorAll('.stepper button')) {
  button.onclick = () => {
    current[button.dataset.type] += Number(button.dataset.change);
    showScore();
  };
}

$('next').onclick = () => {
  if (won()) return start(rules);
  if (certain()) current.exact = rules.slots;
  const next = solver.filter(remaining, current);
  if (!next.length) {
    $('error').textContent = 'No code fits this feedback. Check the counts or undo an earlier guess.';
    return;
  }
  if (next.length === remaining.length && !certain()) {
    $('error').textContent = 'This guess gives no new information. Try a different combination.';
    return;
  }
  rows.push(current);
  remaining = next;
  if (!won()) suggest();
  render();
};

$('back').onclick = () => {
  const previous = rows.pop();
  start(rules, rows, previous);
};

function openModal(title, html) {
  $('modal-title').textContent = title;
  $('content').innerHTML = html;
  $('modal').showModal();
}
const closeModal = () => $('modal').close();
$('close').onclick = closeModal;
$('modal').onclick = event => {
  if (event.target !== $('modal')) return;
  const rect = $('modal').getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) closeModal();
};

$('new-game').onclick = () => {
  openModal('Start a new game?', `
    <p>This clears your guesses and feedback. Your board settings will stay the same.</p>
    <button id="restart" class="primary">Start new game</button>`);
  $('restart').onclick = () => {
    closeModal();
    start(rules);
  };
};

function palette(enabled, choose) {
  for (const id of enabled) {
    const button = document.createElement('button');
    button.innerHTML = `${peg(id)}${colors[id]}`;
    button.onclick = () => choose(id);
    $('palette').append(button);
  }
}

function editGuess(position = 0) {
  const draft = [...current.guess];
  openModal('Edit guess', `
    <p>Pick a position, then choose its color.${rules.repeats ? '' : ' Choosing a color already in use swaps the two pegs.'}</p>
    <div id="draft" class="tray"></div>
    <div id="palette" class="palette"></div>
    <button class="primary" id="apply">Use guess</button>`);
  function select(i) {
    position = i;
    drawGuess($('draft'), draft, select, position);
  }
  select(position);
  palette(rules.colors, id => {
    const other = draft.indexOf(id);
    if (!rules.repeats && other !== -1) draft[other] = draft[position];
    draft[position] = id;
    select((position + 1) % rules.slots);
  });
  $('apply').onclick = () => {
    current.custom = !same(draft, solver.suggest(remaining));
    current.guess = draft;
    closeModal();
    render();
  };
}
$('edit').onclick = () => editGuess();

$('settings').onclick = () => {
  openModal('Game settings', `
    <label class="choice">Code length
      <select id="slots"><option>3</option><option>4</option><option>5</option></select>
    </label>
    <label class="choice">Allow repeated colors <input id="repeats" type="checkbox"></label>
    <h3>Board colors</h3>
    <div id="palette" class="palette"></div>
    <p id="settings-note" class="note" role="status"></p>
    <button class="primary" id="apply">Save settings</button>`);
  $('slots').value = rules.slots;
  $('repeats').checked = rules.repeats;
  const active = new Set(rules.colors);
  function options() {
    return {
      slots: Number($('slots').value),
      colors: [...active].sort(),
      repeats: $('repeats').checked,
    };
  }
  function update() {
    const draft = options();
    const minimum = draft.repeats ? 4 : Math.max(4, draft.slots);
    const changed = JSON.stringify(draft) !== JSON.stringify(rules);
    const reset = changed && (rows.length || current.exact || current.misplaced || current.custom);
    $('apply').disabled = active.size < minimum;
    $('apply').textContent = reset ? 'Save and start new game' : 'Save settings';
    $('settings-note').textContent = $('apply').disabled ? `Select at least ${minimum} colors.`
      : reset ? 'Changing the board clears your current game.' : `${active.size} colors selected.`;
    [...$('palette').children].forEach((button, id) => button.setAttribute('aria-pressed', active.has(id)));
  }
  palette(colors.keys(), id => {
    if (active.has(id)) active.delete(id);
    else active.add(id);
    update();
  });
  $('slots').onchange = $('repeats').onchange = update;
  update();
  $('apply').onclick = () => {
    const draft = options();
    closeModal();
    if (JSON.stringify(draft) !== JSON.stringify(rules)) start(draft);
  };
};

$('remaining').onclick = () => {
  openModal('Possible codes', `
    <div id="codes"></div>
    <div class="pages">
      <button class="outline" id="prev-page" aria-label="Previous page">${icon('chevron')}</button>
      <span id="range" aria-live="polite"></span>
      <button class="outline" id="next-page" aria-label="Next page">${icon('chevron')}</button>
    </div>`);
  const size = 16;
  function page(offset) {
    const end = Math.min(offset + size, remaining.length);
    $('codes').innerHTML = remaining.slice(offset, end).map(mini).join('');
    $('range').textContent = `${offset + 1}–${end} of ${$('count').textContent}`;
    $('prev-page').disabled = !offset;
    $('next-page').disabled = end === remaining.length;
    $('prev-page').onclick = () => page(offset - size);
    $('next-page').onclick = () => page(end);
  }
  page(0);
};

$('guide').onclick = $('explain').onclick = () => {
  openModal('How to use PegPilot', `
    <ol>
      <li>Match your board in <strong>Settings</strong>. Ask your friend to choose a secret code.</li>
      <li>Play the suggested colors from left to right. If you already made a guess, use <strong>Edit guess</strong> to enter it.</li>
      <li>Count <strong>exact matches</strong> first (black). Then count matching colors in the wrong position (white). Count each peg only once, even for repeats. Leave both at zero if nothing matched.</li>
      <li>Choose <strong>Get next guess</strong> and repeat. <strong>Undo</strong> brings back the previous guess and its counts so you can correct them.</li>
    </ol>
    <p class="note">With 4 positions, 6 colors and repeats allowed, following every suggestion solves any code in at most 5 guesses. Some guesses test possibilities rather than try to win immediately.</p>
    <button id="got-it" class="primary">Got it</button>`);
  $('got-it').onclick = closeModal;
};

if (!restore()) start(defaults);
