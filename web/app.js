(function () {
  'use strict';

  const MM = window.MastermindSolver;
  const PALETTE = MM.PALETTE;

  const state = {
    mode: 'guesser', // 'guesser' | 'setter' | 'passplay'
    config: {
      codeLength: 4,
      numColors: 6,
      allowDuplicates: true,
      maxGuesses: 10,
    },
    strategy: 'minimax',
    showLetters: true,

    // Guesser / Solver Assistant state
    guesserSolver: null,
    guesserSuggestion: null,
    guesserDraft: [],
    guesserSelectedSlot: -1,
    guesserBlack: 0,
    guesserWhite: 0,
    guesserCustomEdited: false,
    showAllCandidates: false,

    // Code-Setter (Play vs Computer / Challenge) state
    setterSecret: [],
    setterGuesses: [],
    setterDraft: [],
    setterRevealed: false,
    setterStatus: 'playing', // 'playing' | 'won' | 'lost'
    setterHint: null,
    setterSolver: null,
    setterChallengeLabel: null,

    // Pass & Play state
    passPhase: 'setup', // 'setup' | 'play'
    passSecretDraft: [],
    passMaskSetup: false,
    passAllowHints: true,
    passSecret: [],
    passGuesses: [],
    passDraft: [],
    passRevealed: false,
    passStatus: 'playing',
    passHint: null,
    passSolver: null,
  };

  const mainPanel = document.getElementById('main-panel');
  const sidePanel = document.getElementById('side-panel');
  const settingsPanel = document.getElementById('settings-panel');
  const guideModal = document.getElementById('guide-modal');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [key, val] of Object.entries(attrs)) {
        if (val === null || val === undefined || val === false) continue;
        if (key === 'className') node.className = val;
        else if (key === 'text') node.textContent = val;
        else if (key === 'style' && typeof val === 'object') Object.assign(node.style, val);
        else if (key.startsWith('on') && typeof val === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), val);
        } else if (val === true) {
          node.setAttribute(key, '');
        } else {
          node.setAttribute(key, String(val));
        }
      }
    }
    if (children) {
      const list = Array.isArray(children) ? children : [children];
      for (const child of list) {
        if (child === null || child === undefined || child === false) continue;
        node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
      }
    }
    return node;
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(label || 'Copied!'),
        () => fallbackCopy(text, label)
      );
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(label || 'Copied!');
    } catch (_) {
      showToast('Copy failed — select manually');
    }
    document.body.removeChild(ta);
  }

  function renderPeg(colorId, opts) {
    const o = opts || {};
    const sizeClass = o.size === 'sm' ? ' peg-sm' : o.size === 'xs' ? ' peg-xs' : '';
    const clickClass = o.onClick ? ' peg-clickable' : '';
    const selClass = o.selected ? ' peg-selected' : '';

    if (o.secret) {
      return el('span', {
        className: 'peg peg-secret' + sizeClass,
        text: '?',
        'aria-label': 'Hidden peg',
      });
    }

    if (colorId === null || colorId === undefined) {
      return el('button', {
        type: 'button',
        className: 'peg peg-empty' + sizeClass + clickClass + selClass,
        onClick: o.onClick,
        'aria-label': o.label || 'Empty slot',
      }, [el('span', { text: o.slotNum ? String(o.slotNum) : '' })]);
    }

    const color = PALETTE[colorId];
    const tag = o.onClick ? 'button' : 'span';
    const attrs = {
      className: 'peg' + sizeClass + clickClass + selClass,
      style: {
        backgroundColor: color.hex,
        color: color.text,
        borderColor: color.dark,
      },
      title: color.name + ' (' + color.code + ')',
      'aria-label': color.name,
    };
    if (tag === 'button') {
      attrs.type = 'button';
      attrs.onClick = o.onClick;
    }
    return el(tag, attrs, [el('span', { className: 'peg-letter', text: color.code })]);
  }

  function renderFeedbackPins(feedback, codeLength) {
    const gridClass = 'feedback-grid' + (codeLength > 4 ? ' cols-3' : '');
    const pins = [];
    for (let i = 0; i < codeLength; i++) {
      let cls = 'pin';
      if (feedback) {
        if (i < feedback.black) cls += ' pin-black';
        else if (i < feedback.black + feedback.white) cls += ' pin-white';
      }
      pins.push(el('span', { className: cls }));
    }

    const labelText = feedback ? feedback.black + 'B ' + feedback.white + 'W' : '—';
    return el('div', { className: 'feedback-cell' }, [
      el('div', {
        className: gridClass,
        title: feedback ? feedback.black + ' black, ' + feedback.white + ' white' : 'No feedback yet',
      }, pins),
      el('span', { className: 'feedback-text', text: labelText }),
    ]);
  }

  function renderPalette(onPick, disabledSet) {
    const buttons = [];
    for (let c = 0; c < state.config.numColors; c++) {
      const color = PALETTE[c];
      const disabled = disabledSet && disabledSet.has(c);
      buttons.push(
        el('button', {
          type: 'button',
          className: 'palette-btn',
          disabled: Boolean(disabled),
          onClick: () => onPick(c),
        }, [
          renderPeg(c, { size: 'sm' }),
          el('span', { text: color.name }),
        ])
      );
    }
    return el('div', { className: 'palette-row' }, buttons);
  }

  // --- Initialization & Resets ---

  function initGuesser() {
    state.guesserSolver = new MM.Solver(state.config, state.strategy);
    state.guesserBlack = 0;
    state.guesserWhite = 0;
    state.guesserSelectedSlot = -1;
    state.showAllCandidates = false;
    refreshGuesserSuggestion(true);
  }

  function refreshGuesserSuggestion(adoptDraft) {
    state.guesserSuggestion = state.guesserSolver.suggest(3);
    if (adoptDraft && state.guesserSuggestion.best) {
      state.guesserDraft = state.guesserSuggestion.best.guess.slice();
      state.guesserCustomEdited = false;
      state.guesserSelectedSlot = -1;
    }
    state.guesserBlack = 0;
    state.guesserWhite = 0;
  }

  function initSetter(customSecret, challengeLabel) {
    state.setterSecret = customSecret ? customSecret.slice() : MM.generateSecret(state.config);
    state.setterGuesses = [];
    state.setterDraft = [];
    state.setterRevealed = false;
    state.setterStatus = 'playing';
    state.setterHint = null;
    state.setterSolver = new MM.Solver(state.config, state.strategy);
    state.setterChallengeLabel = challengeLabel || null;
  }

  function initPassPlay() {
    state.passPhase = 'setup';
    state.passSecretDraft = [];
    state.passSecret = [];
    state.passGuesses = [];
    state.passDraft = [];
    state.passRevealed = false;
    state.passStatus = 'playing';
    state.passHint = null;
    state.passSolver = new MM.Solver(state.config, state.strategy);
  }

  function resetAllModes() {
    initGuesser();
    initSetter();
    initPassPlay();
  }

  // --- Challenge Link Encoding (pure client-side hash fragment) ---

  function encodeChallenge(secret, config) {
    const payload = {
      l: config.codeLength,
      c: config.numColors,
      d: config.allowDuplicates ? 1 : 0,
      m: config.maxGuesses,
      s: secret,
    };
    const json = JSON.stringify(payload);
    // Light obfuscation so a friend glancing at the URL doesn't accidentally read the secret.
    const bytes = new TextEncoder().encode(json);
    const shifted = Array.from(bytes, (b, i) => String.fromCharCode(b ^ ((i * 31 + 73) & 0xff))).join('');
    return btoa(shifted).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeChallenge(token) {
    try {
      const padded = token.replace(/-/g, '+').replace(/_/g, '/');
      const raw = atob(padded);
      const bytes = Uint8Array.from(raw, (ch, i) => ch.charCodeAt(0) ^ ((i * 31 + 73) & 0xff));
      const data = JSON.parse(new TextDecoder().decode(bytes));
      const cfg = MM.validateConfig({
        codeLength: data.l,
        numColors: data.c,
        allowDuplicates: Boolean(data.d),
        maxGuesses: data.m,
      });
      if (!Array.isArray(data.s) || data.s.length !== cfg.codeLength) return null;
      const seen = new Set();
      for (const peg of data.s) {
        if (!Number.isInteger(peg) || peg < 0 || peg >= cfg.numColors) return null;
        if (!cfg.allowDuplicates && seen.has(peg)) return null;
        seen.add(peg);
      }
      return { config: cfg, secret: data.s };
    } catch (_) {
      return null;
    }
  }

  function loadChallengeFromHash() {
    const hash = window.location.hash || '';
    const match = hash.match(/challenge=([A-Za-z0-9_-]+)/);
    if (!match) return false;
    const parsed = decodeChallenge(match[1]);
    if (!parsed) return false;
    state.config = parsed.config;
    syncSettingsInputs();
    initGuesser();
    initPassPlay();
    initSetter(parsed.secret, "Friend's Challenge");
    state.mode = 'setter';
    history.replaceState(null, '', window.location.pathname + window.location.search);
    showToast("Loaded your friend's secret challenge!");
    return true;
  }

  // --- Mode 1: Guesser / Solver Assistant ---

  function handleGuesserPickColor(colorId) {
    if (state.guesserSolver.isSolved() || state.guesserSolver.isInconsistent()) return;
    const len = state.config.codeLength;
    const slot = state.guesserSelectedSlot >= 0 ? state.guesserSelectedSlot : 0;
    if (!state.config.allowDuplicates) {
      const existing = state.guesserDraft.indexOf(colorId);
      if (existing !== -1 && existing !== slot) {
        const prev = state.guesserDraft[slot];
        state.guesserDraft[existing] = prev;
      }
    }
    state.guesserDraft[slot] = colorId;
    state.guesserCustomEdited = true;
    state.guesserSelectedSlot = (slot + 1) % len;
    render();
  }

  function handleGuesserSubmitFeedback() {
    const len = state.config.codeLength;
    if (state.guesserDraft.length !== len) return;
    if (!MM.isValidFeedback(state.guesserBlack, state.guesserWhite, len)) {
      showToast('Invalid black/white peg combination.');
      return;
    }
    state.guesserSolver.recordFeedback(state.guesserDraft, state.guesserBlack, state.guesserWhite);
    refreshGuesserSuggestion(true);
    render();
  }

  function handleGuesserUndo() {
    if (state.guesserSolver.undo()) {
      refreshGuesserSuggestion(true);
      render();
      showToast('Undid last turn.');
    }
  }

  function renderGuesserView() {
    const solver = state.guesserSolver;
    const sug = state.guesserSuggestion;
    const len = state.config.codeLength;
    const solved = solver.isSolved();
    const inconsistent = solver.isInconsistent();

    const mainChildren = [
      el('div', { className: 'panel-header' }, [
        el('div', null, [
          el('h2', { className: 'panel-title', text: 'Guesser / Solver Assistant' }),
          el('p', { className: 'panel-subtitle', text: 'Play the recommended guess against your friend, then enter their feedback.' }),
        ]),
        el('div', { className: 'btn-row' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            disabled: solver.history.length === 0,
            onClick: handleGuesserUndo,
            text: 'Undo',
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            onClick: () => { initGuesser(); render(); },
            text: 'New Game',
          }),
        ]),
      ]),
    ];

    if (solved) {
      const last = solver.history[solver.history.length - 1];
      mainChildren.push(
        el('div', { className: 'banner banner-success' }, [
          el('strong', { text: 'Code broken in ' + solver.history.length + (solver.history.length === 1 ? ' guess! ' : ' guesses! ') }),
          'Secret: ' + MM.formatCodeNames(last.guess) + ' (' + MM.formatCodeLetters(last.guess) + ').',
        ])
      );
    } else if (inconsistent) {
      mainChildren.push(
        el('div', { className: 'banner banner-danger' }, [
          el('strong', { text: 'No possible codes remain. ' }),
          'One of the feedback scores entered earlier was likely miscounted. Click Undo to fix the previous turn.',
        ])
      );
    }

    // Active recommendation + feedback entry card
    if (!solved && !inconsistent && sug && sug.best) {
      const isFinalAnswer = sug.totalCandidates === 1;
      const tagText = isFinalAnswer
        ? 'Guaranteed Secret (1 left)'
        : state.guesserCustomEdited
          ? 'Custom Guess (Edited)'
          : 'Optimal Next Guess — Turn ' + (solver.history.length + 1);

      const guessPegs = state.guesserDraft.map((c, idx) =>
        renderPeg(c, {
          selected: state.guesserSelectedSlot === idx,
          onClick: () => {
            state.guesserSelectedSlot = state.guesserSelectedSlot === idx ? -1 : idx;
            render();
          },
        })
      );

      const solverBoxChildren = [
        el('div', { className: 'solver-guess-header' }, [
          el('span', { className: 'solver-tag', text: tagText }),
          el('div', { className: 'btn-row' }, [
            state.guesserCustomEdited ? el('button', {
              type: 'button',
              className: 'btn btn-ghost btn-sm',
              onClick: () => {
                state.guesserDraft = sug.best.guess.slice();
                state.guesserCustomEdited = false;
                state.guesserSelectedSlot = -1;
                render();
              },
              text: 'Reset to Suggested',
            }) : null,
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              onClick: () => copyText(
                MM.formatCodeLetters(state.guesserDraft) + ' (' + MM.formatCodeNames(state.guesserDraft) + ')',
                'Guess copied for chat!'
              ),
              text: 'Copy Guess',
            }),
          ]),
        ]),
        el('div', { className: 'peg-row' }, [
          ...guessPegs,
          el('span', {
            className: 'small-note',
            style: { margin: '0 0 0 4px' },
            text: MM.formatCodeNames(state.guesserDraft),
          }),
        ]),
      ];

      if (state.guesserSelectedSlot >= 0) {
        solverBoxChildren.push(
          el('div', { style: { marginTop: '12px' } }, [
            el('p', {
              className: 'small-note',
              style: { marginBottom: '8px' },
              text: 'Pick a color for slot ' + (state.guesserSelectedSlot + 1) + ' (or click the slot again to close):',
            }),
            renderPalette(handleGuesserPickColor),
          ])
        );
      } else {
        solverBoxChildren.push(
          el('p', {
            className: 'small-note',
            text: 'Tip: click any peg above if you played a different guess than the recommendation.',
          })
        );
      }

      // Feedback pill pickers
      const blackPills = [];
      for (let b = 0; b <= len; b++) {
        blackPills.push(
          el('button', {
            type: 'button',
            className: 'pill-btn' + (state.guesserBlack === b ? ' selected' : ''),
            onClick: () => {
              state.guesserBlack = b;
              if (!MM.isValidFeedback(state.guesserBlack, state.guesserWhite, len)) {
                state.guesserWhite = 0;
              }
              render();
            },
            text: String(b),
          })
        );
      }

      const whitePills = [];
      for (let w = 0; w <= len; w++) {
        const valid = MM.isValidFeedback(state.guesserBlack, w, len);
        whitePills.push(
          el('button', {
            type: 'button',
            className: 'pill-btn' + (state.guesserWhite === w ? ' selected' : ''),
            disabled: !valid,
            onClick: () => {
              state.guesserWhite = w;
              render();
            },
            text: String(w),
          })
        );
      }

      solverBoxChildren.push(
        el('div', { className: 'feedback-picker' }, [
          el('div', { className: 'picker-group' }, [
            el('div', { className: 'picker-label' }, [
              el('span', { className: 'pin pin-black' }),
              el('span', { text: 'Black Pegs' }),
              el('span', { className: 'picker-hint', text: '(exact match)' }),
            ]),
            el('div', { className: 'pill-row' }, blackPills),
          ]),
          el('div', { className: 'picker-group' }, [
            el('div', { className: 'picker-label' }, [
              el('span', { className: 'pin pin-white' }),
              el('span', { text: 'White Pegs' }),
              el('span', { className: 'picker-hint', text: '(wrong spot)' }),
            ]),
            el('div', { className: 'pill-row' }, whitePills),
          ]),
        ]),
        el('div', { className: 'btn-row' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-primary',
            onClick: handleGuesserSubmitFeedback,
            text: state.guesserBlack === len ? 'Mark Code Solved!' : 'Record Feedback & Get Next Guess',
          }),
        ])
      );

      mainChildren.push(el('div', { className: 'solver-box' }, solverBoxChildren));
    }

    // Guess history table
    mainChildren.push(
      el('div', { className: 'panel-header', style: { marginTop: '6px' } }, [
        el('h3', { className: 'panel-title', text: 'Turn History (' + solver.history.length + ')' }),
      ])
    );

    if (solver.history.length === 0) {
      mainChildren.push(
        el('p', {
          className: 'small-note',
          text: 'No turns recorded yet. Read the optimal guess above to your friend and record their Black/White peg count.',
        })
      );
    } else {
      const rows = solver.history.map((entry, idx) =>
        el('div', { className: 'board-row' }, [
          el('span', { className: 'row-num', text: '#' + (idx + 1) }),
          el('div', { className: 'peg-row' }, [
            ...entry.guess.map(c => renderPeg(c, { size: 'sm' })),
            el('span', {
              className: 'mini-item-meta',
              text: entry.remainingAfter + ' left',
            }),
          ]),
          renderFeedbackPins(entry.feedback, len),
        ])
      );
      mainChildren.push(el('div', { className: 'board-rows' }, rows));
    }

    mainPanel.replaceChildren(...mainChildren);

    // Side panel: Strategy, Stats, Top Alternatives, Remaining Candidates
    const sideChildren = [
      el('div', { className: 'panel-header' }, [
        el('div', null, [
          el('h2', { className: 'panel-title', text: 'Solver Strategy' }),
          el('p', {
            className: 'panel-subtitle',
            text: state.strategy === 'minimax'
              ? 'Knuth Minimax — minimizes worst-case remaining codes (<= 5 turns on classic).'
              : 'Expected-Size — minimizes average remaining codes (~4.39 turns on classic).',
          }),
        ]),
      ]),
      el('div', { className: 'segmented', style: { marginBottom: '14px' } }, [
        el('button', {
          type: 'button',
          className: state.strategy === 'minimax' ? 'active' : '',
          onClick: () => {
            state.strategy = 'minimax';
            state.guesserSolver.setStrategy('minimax');
            refreshGuesserSuggestion(!state.guesserCustomEdited);
            render();
          },
          text: 'Minimax (Knuth)',
        }),
        el('button', {
          type: 'button',
          className: state.strategy === 'expected' ? 'active' : '',
          onClick: () => {
            state.strategy = 'expected';
            state.guesserSolver.setStrategy('expected');
            refreshGuesserSuggestion(!state.guesserCustomEdited);
            render();
          },
          text: 'Expected-Size',
        }),
      ]),
    ];

    const best = sug && sug.best;
    sideChildren.push(
      el('div', { className: 'stats-grid' }, [
        el('div', { className: 'stat-card' }, [
          el('div', { className: 'stat-label', text: 'Possibilities' }),
          el('div', { className: 'stat-value', text: String(solver.remainingCount) }),
        ]),
        el('div', { className: 'stat-card' }, [
          el('div', { className: 'stat-label', text: 'Worst Case' }),
          el('div', { className: 'stat-value', text: best ? String(best.worstCase) : '—' }),
        ]),
        el('div', { className: 'stat-card' }, [
          el('div', { className: 'stat-label', text: 'Expected Left' }),
          el('div', { className: 'stat-value', text: best ? best.expectedRemaining.toFixed(1) : '—' }),
        ]),
      ])
    );

    if (sug && sug.alternatives.length > 1 && !solved && !inconsistent) {
      sideChildren.push(
        el('hr', { className: 'section-divider' }),
        el('h3', { className: 'panel-title', style: { marginBottom: '10px', fontSize: '0.92rem' }, text: 'Top Suggested Moves' }),
        el('div', { className: 'mini-list' }, sug.alternatives.map((alt, idx) =>
          el('div', { className: 'mini-item' }, [
            el('div', { className: 'peg-row', style: { gap: '5px' } }, [
              ...alt.guess.map(c => renderPeg(c, { size: 'xs' })),
              alt.inCandidates ? el('span', { className: 'mini-item-meta', text: 'possible' }) : null,
            ]),
            el('div', { className: 'btn-row', style: { alignItems: 'center' } }, [
              el('span', {
                className: 'mini-item-meta',
                text: 'max ' + alt.worstCase + ' · avg ' + alt.expectedRemaining.toFixed(1),
              }),
              idx > 0 ? el('button', {
                type: 'button',
                className: 'btn btn-ghost btn-sm',
                onClick: () => {
                  state.guesserDraft = alt.guess.slice();
                  state.guesserCustomEdited = true;
                  render();
                },
                text: 'Use',
              }) : null,
            ]),
          ])
        ))
      );
    }

    if (solver.remainingCount > 0) {
      const limit = state.showAllCandidates ? Math.min(solver.remainingCount, 48) : 12;
      const shouldShowList = solver.remainingCount <= 16 || state.showAllCandidates;
      sideChildren.push(
        el('hr', { className: 'section-divider' }),
        el('div', { className: 'panel-header', style: { marginBottom: '10px' } }, [
          el('h3', {
            className: 'panel-title',
            style: { fontSize: '0.92rem' },
            text: 'Remaining Possible Codes (' + solver.remainingCount + ')',
          }),
          solver.remainingCount > 16 ? el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            onClick: () => {
              state.showAllCandidates = !state.showAllCandidates;
              render();
            },
            text: state.showAllCandidates ? 'Hide' : 'Preview',
          }) : null,
        ])
      );

      if (shouldShowList) {
        const chips = solver.candidates.slice(0, limit).map(cand =>
          el('div', { className: 'candidate-chip' }, cand.map(c => renderPeg(c, { size: 'xs' })))
        );
        sideChildren.push(el('div', { className: 'candidate-grid' }, chips));
        if (solver.remainingCount > limit) {
          sideChildren.push(el('p', {
            className: 'small-note',
            text: 'Showing first ' + limit + ' of ' + solver.remainingCount + ' candidates.',
          }));
        }
      } else {
        sideChildren.push(el('p', {
          className: 'small-note',
          text: 'Will auto-list once narrowed to 16 or fewer codes.',
        }));
      }
    }

    sidePanel.replaceChildren(...sideChildren);
  }

  // --- Shared Playable Board (Code-Setter & Pass-and-Play Guessing Phase) ---

  function renderPlayableBoard(opts) {
    const len = state.config.codeLength;
    const maxG = state.config.maxGuesses;
    const isPlaying = opts.status === 'playing';
    const disabledColors = !state.config.allowDuplicates ? new Set(opts.draft) : null;

    const mainChildren = [
      el('div', { className: 'panel-header' }, [
        el('div', null, [
          el('h2', { className: 'panel-title', text: opts.title }),
          el('p', { className: 'panel-subtitle', text: opts.subtitle }),
        ]),
        el('div', { className: 'btn-row' }, [
          opts.onReveal && isPlaying ? el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            onClick: opts.onReveal,
            text: 'Give Up & Reveal',
          }) : null,
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            onClick: opts.onReset,
            text: opts.resetLabel || 'New Game',
          }),
        ]),
      ]),
    ];

    // Secret bar
    mainChildren.push(
      el('div', { className: 'secret-bar' }, [
        el('span', { className: 'secret-label', text: opts.secretLabel || 'Secret Code' }),
        el('div', { className: 'peg-row' },
          opts.secret.map(c => renderPeg(c, { secret: !opts.revealed && isPlaying }))
        ),
      ])
    );

    if (opts.status === 'won') {
      mainChildren.push(
        el('div', { className: 'banner banner-success' }, [
          el('strong', { text: 'You cracked the code in ' + opts.guesses.length + (opts.guesses.length === 1 ? ' guess! ' : ' guesses! ') }),
          MM.formatCodeNames(opts.secret) + '.',
        ])
      );
    } else if (opts.status === 'lost') {
      mainChildren.push(
        el('div', { className: 'banner banner-danger' }, [
          el('strong', { text: 'Out of guesses! ' }),
          'The secret was ' + MM.formatCodeNames(opts.secret) + ' (' + MM.formatCodeLetters(opts.secret) + ').',
        ])
      );
    }

    // Board rows
    const rows = [];
    for (let r = 0; r < maxG; r++) {
      if (r < opts.guesses.length) {
        const entry = opts.guesses[r];
        rows.push(
          el('div', { className: 'board-row' }, [
            el('span', { className: 'row-num', text: String(r + 1) }),
            el('div', { className: 'peg-row' }, entry.guess.map(c => renderPeg(c))),
            renderFeedbackPins(entry.feedback, len),
          ])
        );
      } else if (r === opts.guesses.length && isPlaying) {
        const slots = [];
        for (let i = 0; i < len; i++) {
          const val = i < opts.draft.length ? opts.draft[i] : null;
          slots.push(
            renderPeg(val, {
              slotNum: i + 1,
              onClick: val !== null ? () => opts.onRemoveSlot(i) : null,
            })
          );
        }
        rows.push(
          el('div', { className: 'board-row current' }, [
            el('span', { className: 'row-num', text: String(r + 1) }),
            el('div', { className: 'peg-row' }, slots),
            renderFeedbackPins(null, len),
          ])
        );
      } else {
        const blanks = [];
        for (let i = 0; i < len; i++) blanks.push(renderPeg(null));
        rows.push(
          el('div', { className: 'board-row empty' }, [
            el('span', { className: 'row-num', text: String(r + 1) }),
            el('div', { className: 'peg-row' }, blanks),
            renderFeedbackPins(null, len),
          ])
        );
      }
    }
    mainChildren.push(el('div', { className: 'board-rows' }, rows));

    // Palette & Submit controls
    if (isPlaying) {
      mainChildren.push(
        el('div', { className: 'input-card' }, [
          renderPalette(opts.onPickColor, disabledColors),
          el('div', { className: 'btn-row' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-primary',
              disabled: opts.draft.length !== len,
              onClick: opts.onSubmit,
              text: 'Submit Guess',
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-ghost',
              disabled: opts.draft.length === 0,
              onClick: opts.onBackspace,
              text: 'Backspace',
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-ghost',
              disabled: opts.draft.length === 0,
              onClick: opts.onClear,
              text: 'Clear',
            }),
          ]),
          el('div', { className: 'legend-row' }, [
            el('span', { className: 'legend-item' }, [el('span', { className: 'pin pin-black' }), 'Black = exact match']),
            el('span', { className: 'legend-item' }, [el('span', { className: 'pin pin-white' }), 'White = right color, wrong spot']),
          ]),
        ])
      );
    }

    mainPanel.replaceChildren(...mainChildren);

    // Side panel: Game Status + Optional Solver Hint
    const sideChildren = [
      el('div', { className: 'panel-header' }, [
        el('div', null, [
          el('h2', { className: 'panel-title', text: 'Board Status' }),
          el('p', {
            className: 'panel-subtitle',
            text: state.config.codeLength + ' pegs · ' + state.config.numColors + ' colors · ' +
              (state.config.allowDuplicates ? 'duplicates allowed' : 'no duplicates'),
          }),
        ]),
      ]),
      el('div', { className: 'stats-grid', style: { marginTop: '0', marginBottom: '14px' } }, [
        el('div', { className: 'stat-card' }, [
          el('div', { className: 'stat-label', text: 'Turn' }),
          el('div', { className: 'stat-value', text: opts.guesses.length + '/' + maxG }),
        ]),
        el('div', { className: 'stat-card' }, [
          el('div', { className: 'stat-label', text: 'Remaining' }),
          el('div', { className: 'stat-value', text: String(opts.solver.remainingCount) }),
        ]),
        el('div', { className: 'stat-card' }, [
          el('div', { className: 'stat-label', text: 'Status' }),
          el('div', { className: 'stat-value', text: opts.status === 'won' ? 'Won' : opts.status === 'lost' ? 'Lost' : 'Active' }),
        ]),
      ]),
    ];

    if (opts.allowHints && isPlaying) {
      sideChildren.push(
        el('hr', { className: 'section-divider' }),
        el('h3', { className: 'panel-title', style: { fontSize: '0.95rem', marginBottom: '8px' }, text: 'Solver Hint' }),
        el('p', {
          className: 'small-note',
          style: { marginTop: '0', marginBottom: '10px' },
          text: 'Need help? Ask the optimal solver what to play next.',
        }),
        el('div', { className: 'btn-row' }, [
          el('button', {
            type: 'button',
            className: 'btn',
            onClick: opts.onAskHint,
            text: 'Suggest Optimal Move',
          }),
        ])
      );

      if (opts.hint) {
        sideChildren.push(
          el('div', { className: 'solver-box', style: { marginTop: '12px', marginBottom: '0' } }, [
            el('div', { className: 'solver-guess-header' }, [
              el('span', { className: 'solver-tag', text: 'Recommended Move' }),
              el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                onClick: opts.onApplyHint,
                text: 'Apply Guess',
              }),
            ]),
            el('div', { className: 'peg-row' }, opts.hint.guess.map(c => renderPeg(c, { size: 'sm' }))),
            el('p', {
              className: 'small-note',
              text: 'Worst case: ' + opts.hint.worstCase + ' left · Expected: ' + opts.hint.expectedRemaining.toFixed(1) + ' left',
            }),
          ])
        );
      }
    }

    sideChildren.push(
      el('hr', { className: 'section-divider' }),
      el('h3', { className: 'panel-title', style: { fontSize: '0.92rem', marginBottom: '8px' }, text: 'Keyboard Shortcuts' }),
      el('p', { className: 'small-note', style: { marginTop: '0' } }, [
        'Type ',
        ...PALETTE.slice(0, state.config.numColors).flatMap((p, idx) => [
          el('span', { className: 'kbd', text: p.code }),
          idx < state.config.numColors - 1 ? ' ' : '',
        ]),
        ' to add pegs, ',
        el('span', { className: 'kbd', text: 'Backspace' }),
        ' to undo, ',
        el('span', { className: 'kbd', text: 'Enter' }),
        ' to submit.',
      ])
    );

    sidePanel.replaceChildren(...sideChildren);
  }

  // --- Mode 2: Code-Setter ---

  function submitSetterGuess() {
    if (state.setterStatus !== 'playing' || state.setterDraft.length !== state.config.codeLength) return;
    const guess = state.setterDraft.slice();
    const fb = MM.scoreGuess(state.setterSecret, guess, state.config.numColors);
    state.setterGuesses.push({ guess, feedback: fb });
    state.setterSolver.recordFeedback(guess, fb.black, fb.white);
    state.setterDraft = [];
    state.setterHint = null;

    if (fb.black === state.config.codeLength) {
      state.setterStatus = 'won';
      state.setterRevealed = true;
    } else if (state.setterGuesses.length >= state.config.maxGuesses) {
      state.setterStatus = 'lost';
      state.setterRevealed = true;
    }
    render();
  }

  function renderSetterView() {
    renderPlayableBoard({
      title: state.setterChallengeLabel ? "Code-Setter — " + state.setterChallengeLabel : 'Code-Setter (Play vs Computer)',
      subtitle: state.setterChallengeLabel
        ? 'Crack the secret code your friend sent you!'
        : 'The computer picked a secret code. Crack it before you run out of guesses.',
      secretLabel: state.setterChallengeLabel ? "Friend's Secret" : 'Secret Code',
      secret: state.setterSecret,
      guesses: state.setterGuesses,
      draft: state.setterDraft,
      revealed: state.setterRevealed,
      status: state.setterStatus,
      solver: state.setterSolver,
      allowHints: true,
      hint: state.setterHint,
      onPickColor: (c) => {
        if (state.setterStatus !== 'playing' || state.setterDraft.length >= state.config.codeLength) return;
        if (!state.config.allowDuplicates && state.setterDraft.includes(c)) return;
        state.setterDraft.push(c);
        render();
      },
      onRemoveSlot: (idx) => {
        state.setterDraft.splice(idx, 1);
        render();
      },
      onBackspace: () => {
        state.setterDraft.pop();
        render();
      },
      onClear: () => {
        state.setterDraft = [];
        render();
      },
      onSubmit: submitSetterGuess,
      onReveal: () => {
        state.setterStatus = 'lost';
        state.setterRevealed = true;
        render();
      },
      onReset: () => {
        initSetter();
        render();
      },
      onAskHint: () => {
        const res = state.setterSolver.suggest(1);
        state.setterHint = res.best;
        render();
      },
      onApplyHint: () => {
        if (!state.setterHint) return;
        state.setterDraft = state.setterHint.guess.slice();
        render();
      },
    });
  }

  // --- Mode 3: Pass & Play (2 Friends) ---

  function submitPassGuess() {
    if (state.passStatus !== 'playing' || state.passDraft.length !== state.config.codeLength) return;
    const guess = state.passDraft.slice();
    const fb = MM.scoreGuess(state.passSecret, guess, state.config.numColors);
    state.passGuesses.push({ guess, feedback: fb });
    state.passSolver.recordFeedback(guess, fb.black, fb.white);
    state.passDraft = [];
    state.passHint = null;

    if (fb.black === state.config.codeLength) {
      state.passStatus = 'won';
      state.passRevealed = true;
    } else if (state.passGuesses.length >= state.config.maxGuesses) {
      state.passStatus = 'lost';
      state.passRevealed = true;
    }
    render();
  }

  function renderPassPlayView() {
    if (state.passPhase === 'setup') {
      const len = state.config.codeLength;
      const disabledColors = !state.config.allowDuplicates ? new Set(state.passSecretDraft) : null;
      const slots = [];
      for (let i = 0; i < len; i++) {
        const val = i < state.passSecretDraft.length ? state.passSecretDraft[i] : null;
        if (val !== null && state.passMaskSetup) {
          slots.push(renderPeg(val, { secret: true }));
        } else {
          slots.push(
            renderPeg(val, {
              slotNum: i + 1,
              onClick: val !== null ? () => { state.passSecretDraft.splice(i, 1); render(); } : null,
            })
          );
        }
      }

      const mainChildren = [
        el('div', { className: 'panel-header' }, [
          el('div', null, [
            el('h2', { className: 'panel-title', text: 'Pass & Play — Set Secret Code' }),
            el('p', { className: 'panel-subtitle', text: 'Player 1: choose the secret code while Player 2 looks away.' }),
          ]),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            onClick: () => {
              state.passSecretDraft = MM.generateSecret(state.config);
              render();
            },
            text: 'Randomize',
          }),
        ]),
        el('div', { className: 'secret-bar' }, [
          el('span', { className: 'secret-label', text: 'Player 1 Secret' }),
          el('div', { className: 'peg-row' }, slots),
        ]),
        el('div', { className: 'input-card' }, [
          renderPalette((c) => {
            if (state.passSecretDraft.length >= len) return;
            if (!state.config.allowDuplicates && state.passSecretDraft.includes(c)) return;
            state.passSecretDraft.push(c);
            render();
          }, disabledColors),
          el('div', { className: 'btn-row', style: { marginBottom: '12px' } }, [
            el('button', {
              type: 'button',
              className: 'btn btn-primary',
              disabled: state.passSecretDraft.length !== len,
              onClick: () => {
                state.passSecret = state.passSecretDraft.slice();
                state.passPhase = 'play';
                state.passGuesses = [];
                state.passDraft = [];
                state.passRevealed = false;
                state.passStatus = 'playing';
                state.passHint = null;
                state.passSolver = new MM.Solver(state.config, state.strategy);
                render();
              },
              text: 'Lock Secret & Pass to Player 2',
            }),
            el('button', {
              type: 'button',
              className: 'btn',
              disabled: state.passSecretDraft.length !== len,
              onClick: () => {
                const token = encodeChallenge(state.passSecretDraft, state.config);
                const url = window.location.origin + window.location.pathname + '#challenge=' + token;
                copyText(url, 'Challenge link copied! Send it to your friend.');
              },
              text: 'Copy Friend Challenge Link',
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-ghost',
              disabled: state.passSecretDraft.length === 0,
              onClick: () => { state.passSecretDraft = []; render(); },
              text: 'Clear',
            }),
          ]),
          el('div', { className: 'btn-row' }, [
            el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.84rem', color: 'var(--text-muted)', cursor: 'pointer' } }, [
              el('input', {
                type: 'checkbox',
                checked: state.passMaskSetup,
                onChange: (e) => { state.passMaskSetup = e.target.checked; render(); },
              }),
              'Hide pegs while picking',
            ]),
            el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.84rem', color: 'var(--text-muted)', cursor: 'pointer', marginLeft: '12px' } }, [
              el('input', {
                type: 'checkbox',
                checked: state.passAllowHints,
                onChange: (e) => { state.passAllowHints = e.target.checked; render(); },
              }),
              'Allow Solver Hints for Player 2',
            ]),
          ]),
        ]),
      ];

      mainPanel.replaceChildren(...mainChildren);

      sidePanel.replaceChildren(
        el('div', { className: 'panel-header' }, [
          el('h2', { className: 'panel-title', text: 'Two Ways to Challenge a Friend' }),
        ]),
        el('ul', { className: 'guide-list' }, [
          el('li', null, [
            el('strong', { text: 'Same Device: ' }),
            'Pick your pegs and click Lock Secret & Pass to Player 2. Your secret is hidden and the board automatically scores every guess.',
          ]),
          el('li', null, [
            el('strong', { text: 'Remote Friend: ' }),
            'Click Copy Friend Challenge Link and send it over chat or text. When your friend opens it, your hidden code loads straight into their board.',
          ]),
        ])
      );
      return;
    }

    renderPlayableBoard({
      title: 'Pass & Play — Player 2 Guesses',
      subtitle: 'Player 1 locked a secret code. Break it with automatic peg scoring.',
      secretLabel: 'Player 1 Secret',
      secret: state.passSecret,
      guesses: state.passGuesses,
      draft: state.passDraft,
      revealed: state.passRevealed,
      status: state.passStatus,
      solver: state.passSolver,
      allowHints: state.passAllowHints,
      hint: state.passHint,
      resetLabel: 'New Secret',
      onPickColor: (c) => {
        if (state.passStatus !== 'playing' || state.passDraft.length >= state.config.codeLength) return;
        if (!state.config.allowDuplicates && state.passDraft.includes(c)) return;
        state.passDraft.push(c);
        render();
      },
      onRemoveSlot: (idx) => {
        state.passDraft.splice(idx, 1);
        render();
      },
      onBackspace: () => {
        state.passDraft.pop();
        render();
      },
      onClear: () => {
        state.passDraft = [];
        render();
      },
      onSubmit: submitPassGuess,
      onReveal: () => {
        state.passStatus = 'lost';
        state.passRevealed = true;
        render();
      },
      onReset: () => {
        initPassPlay();
        render();
      },
      onAskHint: () => {
        const res = state.passSolver.suggest(1);
        state.passHint = res.best;
        render();
      },
      onApplyHint: () => {
        if (!state.passHint) return;
        state.passDraft = state.passHint.guess.slice();
        render();
      },
    });
  }

  // --- Global Render & Events ---

  function syncSettingsInputs() {
    document.getElementById('opt-length').value = String(state.config.codeLength);
    document.getElementById('opt-colors').value = String(state.config.numColors);
    document.getElementById('opt-max-guesses').value = String(state.config.maxGuesses);
    document.getElementById('opt-duplicates').checked = state.config.allowDuplicates;
  }

  function render() {
    document.body.classList.toggle('hide-letters', !state.showLetters);
    document.getElementById('btn-letters').textContent = 'Labels: ' + (state.showLetters ? 'On' : 'Off');

    document.querySelectorAll('.mode-tab').forEach(btn => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (state.mode === 'guesser') renderGuesserView();
    else if (state.mode === 'setter') renderSetterView();
    else renderPassPlayView();
  }

  document.querySelectorAll('.mode-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      render();
    });
  });

  document.getElementById('btn-letters').addEventListener('click', () => {
    state.showLetters = !state.showLetters;
    render();
  });

  document.getElementById('btn-settings').addEventListener('click', () => {
    settingsPanel.classList.toggle('hidden');
  });

  document.getElementById('btn-close-settings').addEventListener('click', () => {
    settingsPanel.classList.add('hidden');
  });

  document.getElementById('btn-guide').addEventListener('click', () => {
    guideModal.classList.remove('hidden');
  });

  document.getElementById('btn-close-guide').addEventListener('click', () => {
    guideModal.classList.add('hidden');
  });

  guideModal.addEventListener('click', (e) => {
    if (e.target === guideModal) guideModal.classList.add('hidden');
  });

  function applySettingsChange() {
    const codeLength = Number(document.getElementById('opt-length').value);
    let numColors = Number(document.getElementById('opt-colors').value);
    const maxGuesses = Number(document.getElementById('opt-max-guesses').value);
    const allowDuplicates = document.getElementById('opt-duplicates').checked;
    if (!allowDuplicates && codeLength > numColors) {
      numColors = codeLength;
      document.getElementById('opt-colors').value = String(numColors);
    }
    state.config = { codeLength, numColors, allowDuplicates, maxGuesses };
    resetAllModes();
    render();
    showToast('Board updated to ' + codeLength + ' pegs, ' + numColors + ' colors.');
  }

  ['opt-length', 'opt-colors', 'opt-max-guesses', 'opt-duplicates'].forEach(id => {
    document.getElementById(id).addEventListener('change', applySettingsChange);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (!guideModal.classList.contains('hidden')) {
      if (e.key === 'Escape') guideModal.classList.add('hidden');
      return;
    }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) {
      return;
    }

    const key = e.key.toUpperCase();
    const colorIdx = PALETTE.slice(0, state.config.numColors).findIndex(p => p.code === key);

    if (state.mode === 'setter' && state.setterStatus === 'playing') {
      if (colorIdx !== -1 && state.setterDraft.length < state.config.codeLength) {
        if (state.config.allowDuplicates || !state.setterDraft.includes(colorIdx)) {
          state.setterDraft.push(colorIdx);
          render();
        }
      } else if (e.key === 'Backspace' && state.setterDraft.length > 0) {
        e.preventDefault();
        state.setterDraft.pop();
        render();
      } else if (e.key === 'Enter' && state.setterDraft.length === state.config.codeLength) {
        submitSetterGuess();
      }
    } else if (state.mode === 'passplay') {
      if (state.passPhase === 'setup') {
        if (colorIdx !== -1 && state.passSecretDraft.length < state.config.codeLength) {
          if (state.config.allowDuplicates || !state.passSecretDraft.includes(colorIdx)) {
            state.passSecretDraft.push(colorIdx);
            render();
          }
        } else if (e.key === 'Backspace' && state.passSecretDraft.length > 0) {
          e.preventDefault();
          state.passSecretDraft.pop();
          render();
        }
      } else if (state.passStatus === 'playing') {
        if (colorIdx !== -1 && state.passDraft.length < state.config.codeLength) {
          if (state.config.allowDuplicates || !state.passDraft.includes(colorIdx)) {
            state.passDraft.push(colorIdx);
            render();
          }
        } else if (e.key === 'Backspace' && state.passDraft.length > 0) {
          e.preventDefault();
          state.passDraft.pop();
          render();
        } else if (e.key === 'Enter' && state.passDraft.length === state.config.codeLength) {
          submitPassGuess();
        }
      }
    } else if (state.mode === 'guesser' && state.guesserSelectedSlot >= 0 && colorIdx !== -1) {
      handleGuesserPickColor(colorIdx);
    }
  });

  // Boot
  if (!loadChallengeFromHash()) {
    resetAllModes();
  }
  render();
})();
