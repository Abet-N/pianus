// /lernen/quintenzirkel — lazily loaded by completeRouteLoad (see route-utils.js)
import { htmlGenPiano } from "../../../shared/pianoUtils.js";
import { pianoControlsRouteLoad } from "../../../core/core-utils/route-utils.js";

const MAJOR_SCALE_INTERVALS = [0, 2, 4, 5, 7, 9, 11, 12];
const NATURAL_MINOR_SCALE_INTERVALS = [0, 2, 3, 5, 7, 8, 10, 12];
// circle-of-fifths.js renders the demo piano as htmlGenPiano(3, 0, 5, 0): two
// full octaves, octave 3 and octave 4. Scales always start in the lower one
// (octave 3, index 36) so the ascending octave always lands inside octave 4
// instead of running off the top of the displayed keys.
const CIRCLE_OF_FIFTHS_ROOT_OCTAVE_BASE_INDEX = 3 * 12;
const CIRCLE_OF_FIFTHS_NOTE_STEP_MS = 380;
const CIRCLE_OF_FIFTHS_NOTE_DURATION = "4n";
const CIRCLE_OF_FIFTHS_HIGHLIGHT_MS = 340;

function circleOfFifthsRouteLoad() {
  window.currentVoice = window.voices.klavier; // default voice for this page

  const root = document.querySelector('.circle-of-fifths-page');
  if (!root) return;
  // the SPA has no unmount hook: once the fragment is routed away from,
  // `root` is detached and any in-flight timeout chain below must stop
  // touching it.
  const isMounted = () => document.body.contains(root);

  const pianoContainer = root.querySelector('.circle-of-fifths-piano');
  // rebuilt whenever the piano is re-rendered, so highlighting never targets
  // keys of a piano that has been swapped out
  let keyByIndex = new Map();
  const indexKeys = () => {
    keyByIndex = new Map(
      Array.from(pianoContainer.getElementsByClassName('piano-key')).map((key) => [
        parseInt(key.id.split('-')[1]),
        key,
      ])
    );
  };
  indexKeys();

  const svg = document.getElementById('circle-of-fifths');
  const centerBtn = document.getElementById('cof-center');
  const positions = Array.from(document.querySelectorAll('.cof-position'));
  const songSelect = document.getElementById('cof-song-select');

  let mode = 'major';
  let replayMode = 'scale'; // 'scale' or 'song'
  let playToken = 0; // bumped on every new scale trigger so a stale timeout chain can detect it's obsolete
  let songPositionEl = null; // circle position lit while a song plays

  const sequencus = window.sequencus;
  sequencus.init();
  const songs = ['-', ...sequencus.listSongs()];
  songSelect.innerHTML = '';
  songs.forEach((name) => {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    songSelect.appendChild(option);
  });
  songSelect.value = '-';

  const clearSongPosition = () => {
    if (songPositionEl) songPositionEl.classList.remove('cof-active');
    songPositionEl = null;
  };

  songSelect.addEventListener('change', () => {
    sequencus.stopReview();
    clearSongPosition();
    replayMode = songSelect.value === '-' ? 'scale' : 'song';
    // switch the layout first, so the new piano's toolbar measures its full width
    root.classList.toggle('cof-song-mode', replayMode === 'song');
    pianoContainer.innerHTML =
      replayMode === 'song' ? htmlGenPiano(2, 0, 5, 11) : htmlGenPiano(3, 0, 5, 0);
    indexKeys();
    pianoControlsRouteLoad(); // the fresh piano's zoom/scroll toolbar needs wiring again
  });

  // un-light the circle once sequencus reports the song has finished
  let unsubscribe = null;
  unsubscribe = sequencus.onChange((state) => {
    if (!isMounted()) {
      if (unsubscribe) unsubscribe(); // no unmount hook: drop the listener on first stale notify
      return;
    }
    if (!state.reviewing) clearSongPosition();
  });

  // Reloads the selected song fresh from storage every time, so each
  // transposition starts from the song's own key instead of stacking onto the
  // previous one (which would drift the song an octave away over a few clicks).
  function playSongInKey(pitchClass, positionEl) {
    ++playToken; // cancels a scale still running
    if (!sequencus.loadSong(songSelect.value)) return;
    sequencus.keyTransform(pitchClass);
    clearSongPosition();
    songPositionEl = positionEl;
    positionEl.classList.add('cof-active');
    sequencus.playSong(pianoContainer.querySelector('.piano-wrap') ?? pianoContainer);
  }

  const applyMode = () => {
    svg.classList.toggle('cof-mode-major', mode === 'major');
    svg.classList.toggle('cof-mode-minor', mode === 'minor');
    const centerTooltip = mode === 'major' ? 'Switch to minor scales' : 'Switch to major scales';
    centerBtn.setAttribute('aria-label', centerTooltip);
    const centerTitle = document.getElementById('cof-center-title');
    if (centerTitle) centerTitle.textContent = centerTooltip;
    positions.forEach((positionEl) => {
      const noteName =
        mode === 'major' ? positionEl.dataset.majorLabel : positionEl.dataset.minorLabel;
      positionEl.querySelector('.cof-label').textContent = noteName;
      const tooltip = `Play the ${noteName} ${mode} scale`;
      positionEl.setAttribute('aria-label', tooltip);
      const title = positionEl.querySelector('title');
      if (title) title.textContent = tooltip;
    });
  };

  const toggleMode = () => {
    mode = mode === 'major' ? 'minor' : 'major';
    applyMode();
  };

  centerBtn.addEventListener('click', toggleMode);
  centerBtn.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    toggleMode();
  });

  function playScale(pitchClass, positionEl) {
    const token = ++playToken;
    const intervals = mode === 'major' ? MAJOR_SCALE_INTERVALS : NATURAL_MINOR_SCALE_INTERVALS;
    const rootIndex = CIRCLE_OF_FIFTHS_ROOT_OCTAVE_BASE_INDEX + pitchClass;
    const totalMs = (intervals.length - 1) * CIRCLE_OF_FIFTHS_NOTE_STEP_MS + CIRCLE_OF_FIFTHS_HIGHLIGHT_MS;

    positionEl.classList.add('cof-active');
    setTimeout(() => {
      if (!isMounted() || token !== playToken) return;
      positionEl.classList.remove('cof-active');
    }, totalMs);

    intervals.forEach((interval, i) => {
      setTimeout(() => {
        if (!isMounted() || token !== playToken) return;
        const noteIndex = rootIndex + interval;
        window.playSound(noteIndex, CIRCLE_OF_FIFTHS_NOTE_DURATION);
        const key = keyByIndex.get(noteIndex);
        if (!key) return;
        key.classList.add('playing');
        setTimeout(() => {
          if (!isMounted()) return;
          key.classList.remove('playing');
        }, CIRCLE_OF_FIFTHS_HIGHLIGHT_MS);
      }, i * CIRCLE_OF_FIFTHS_NOTE_STEP_MS);
    });
  }

  positions.forEach((positionEl) => {
    const trigger = async () => {
      if (window.activateSounds) await window.activateSounds();
      if (!isMounted()) return;
      const pitchClass = parseInt(
        mode === 'major' ? positionEl.dataset.majorPitchClass : positionEl.dataset.minorPitchClass,
        10
      );
      if (replayMode === 'song') {
        playSongInKey(pitchClass, positionEl);
      } else {
        playScale(pitchClass, positionEl);
      }
    };
    positionEl.addEventListener('click', trigger);
    positionEl.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      trigger();
    });
  });

  applyMode();
}

export function load() {
  circleOfFifthsRouteLoad();
}
