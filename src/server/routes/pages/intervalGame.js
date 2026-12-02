// /lernen/intervalle — lazily loaded by completeRouteLoad (see route-utils.js)

const INTERVAL_GAME_DURATION_MS = 60000;
const INTERVAL_GAME_NOTE_DURATION = "4n";
const INTERVAL_GAME_FEEDBACK_MS = 800;
const INTERVAL_GAME_HINT_GAP_MS = 250;
const INTERVAL_GAME_WAVE_STEP_MS = 20; // 1000ms / 50 keys per second
const INTERVAL_GAME_WAVE_HIGHLIGHT_MS = 200;
const INTERVAL_GAME_REACTION_FAST_MS = 500; // reaction time at/under this scores 5
const INTERVAL_GAME_REACTION_SLOW_MS = 3000; // reaction time at/over this scores 1
const INTERVAL_GAME_MAX_INTERVAL = 12; // one octave — largest allowed distance from the previous tone

function intervalGameScoreForReaction(reactionMs) {
  if (reactionMs <= INTERVAL_GAME_REACTION_FAST_MS) return 5;
  if (reactionMs >= INTERVAL_GAME_REACTION_SLOW_MS) return 1;
  const t =
    (reactionMs - INTERVAL_GAME_REACTION_FAST_MS) /
    (INTERVAL_GAME_REACTION_SLOW_MS - INTERVAL_GAME_REACTION_FAST_MS);
  return Math.round(5 - t * 4);
}

function intervalGameRouteLoad() {
  const root = document.querySelector('.interval-game');
  if (!root) return;
  // the SPA has no unmount hook: once the fragment is replaced by routing away,
  // `root` is detached and any in-flight timeout below must stop touching it.
  const isMounted = () => document.body.contains(root);

  const startBtn = document.getElementById('interval-game-start');
  const restartBtn = document.getElementById('interval-game-restart');
  const statusEl = document.getElementById('interval-game-status');
  const scoreEl = document.getElementById('interval-game-score');

  const keyByIndex = new Map(
    Array.from(document.getElementsByClassName('piano-key')).map((key) => [
      parseInt(key.id.split('-')[1]),
      key,
    ])
  );
  const pool = Array.from(keyByIndex.keys());

  let gameId = 0; // bumped on every (re)start so stale timeout chains can detect they're obsolete
  let running = false;
  let roundActive = false;
  let currentTarget = null;
  let targetPlayedAt = 0;
  let score = 0;
  let endTimeoutId = null;

  const isActive = (id) => isMounted() && running && id === gameId;

  const pickFrom = (reference) => {
    let choices = pool;
    if (reference != null) {
      choices = pool.filter(
        (i) => i !== reference && Math.abs(i - reference) <= INTERVAL_GAME_MAX_INTERVAL
      );
      if (choices.length === 0) choices = pool.filter((i) => i !== reference);
    }
    return choices[Math.floor(Math.random() * choices.length)];
  };

  const clearFeedback = (key) => key.classList.remove('key-correct', 'key-wrong');

  const resetKeyVisuals = () =>
    keyByIndex.forEach((key) => key.classList.remove('playing', 'key-correct', 'key-wrong'));

  function startRound(id) {
    if (!isActive(id)) return;
    currentTarget = pickFrom(currentTarget);
    roundActive = true;
    targetPlayedAt = performance.now();
    window.playSound(currentTarget, INTERVAL_GAME_NOTE_DURATION);
    statusEl.textContent = 'Which key did you hear?';
  }

  function playHint(id) {
    if (!isActive(id)) return;
    currentTarget = pickFrom(null);
    const key = keyByIndex.get(currentTarget);
    const durationMs = window.playSound(currentTarget, INTERVAL_GAME_NOTE_DURATION);
    key.classList.add('playing');
    statusEl.textContent = 'Listen…';
    setTimeout(() => {
      if (!isMounted()) return;
      key.classList.remove('playing');
    }, durationMs);
    setTimeout(() => startRound(id), durationMs + INTERVAL_GAME_HINT_GAP_MS);
  }

  function handleGuess(index) {
    if (!roundActive) return;
    roundActive = false;
    const id = gameId;
    const reactionMs = performance.now() - targetPlayedAt;
    const correct = index === currentTarget;
    const clickedKey = keyByIndex.get(index);
    const correctKey = keyByIndex.get(currentTarget);

    // reinforce the interval by ear regardless of which key was actually hit
    window.playSound(currentTarget, INTERVAL_GAME_NOTE_DURATION);

    if (correct) {
      score += intervalGameScoreForReaction(reactionMs);
      clickedKey.classList.add('key-correct');
      statusEl.textContent = 'Correct!';
    } else {
      clickedKey.classList.add('key-wrong');
      correctKey.classList.add('key-correct');
      statusEl.textContent = 'Not quite — here is the right key.';
    }

    setTimeout(() => {
      if (!isMounted()) return;
      clearFeedback(clickedKey);
      clearFeedback(correctKey);
      startRound(id);
    }, INTERVAL_GAME_FEEDBACK_MS);
  }

  keyByIndex.forEach((key, keyIndex) => {
    key.addEventListener('mousedown', () => handleGuess(keyIndex));
    key.addEventListener('touchstart', (event) => {
      event.preventDefault();
      handleGuess(keyIndex);
    });
    key.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      handleGuess(keyIndex);
    });
  });

  function playWave(id) {
    const ordered = [...pool].sort((a, b) => a - b);
    return new Promise((resolve) => {
      ordered.forEach((index, i) => {
        setTimeout(() => {
          if (!isMounted() || id !== gameId) return;
          const key = keyByIndex.get(index);
          key.classList.add('playing');
          setTimeout(() => {
            if (!isMounted()) return;
            key.classList.remove('playing');
          }, INTERVAL_GAME_WAVE_HIGHLIGHT_MS);
        }, i * INTERVAL_GAME_WAVE_STEP_MS);
      });
      const totalMs =
        (ordered.length - 1) * INTERVAL_GAME_WAVE_STEP_MS + INTERVAL_GAME_WAVE_HIGHLIGHT_MS;
      setTimeout(resolve, totalMs);
    });
  }

  function endGame(id) {
    if (!isMounted() || id !== gameId) return;
    running = false;
    roundActive = false;
    resetKeyVisuals();
    statusEl.textContent = 'Time!';
    playWave(id).then(() => {
      if (!isMounted() || id !== gameId) return;
      scoreEl.textContent = `Score: ${score}`;
      scoreEl.hidden = false;
      statusEl.textContent = 'Game over.';
    });
  }

  async function startGame() {
    if (window.activateSounds) await window.activateSounds();
    if (!isMounted()) return;

    clearTimeout(endTimeoutId);
    const id = ++gameId;
    resetKeyVisuals();
    running = true;
    roundActive = false;
    score = 0;
    scoreEl.hidden = true;
    startBtn.hidden = true;
    restartBtn.hidden = false;

    playHint(id);
    endTimeoutId = setTimeout(() => endGame(id), INTERVAL_GAME_DURATION_MS);
  }

  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);
}

export function load() {
  intervalGameRouteLoad();
}
