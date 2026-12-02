// /klavier — lazily loaded by completeRouteLoad (see route-utils.js)

function pianoRouteLoad() {
      const keys = document.getElementsByClassName('piano-key');
    Array.from(keys).forEach((key) => {
      const keyIndex = parseInt(key.id.split('-')[1]);
      let playingTimeout = [];

      const triggerPlay = () => {
        const durationMs = window.playSound(keyIndex);
        key.classList.add('playing');
        clearTimeout(playingTimeout[keyIndex]);
        playingTimeout[keyIndex] = setTimeout(() => {
          key.classList.remove('playing');
        }, durationMs);
      };

      const triggerStart = () => {
        window.triggerAttack(keyIndex);
        key.classList.add('playing');
        clearTimeout(playingTimeout[keyIndex]);
        playingTimeout[keyIndex] = setTimeout(() => {
          key.classList.remove('playing');
          window.triggerRelease(keyIndex);
        },5000);
      }

      const triggerStop = () => {
        window.triggerRelease(keyIndex);
        key.classList.remove('playing');
        clearTimeout(playingTimeout[keyIndex]);
      }

      //key.addEventListener('click', triggerPlay);
      // add another event listener for when the click starts
      key.addEventListener('mousedown', triggerStart);
      key.addEventListener('mouseup', triggerStop);
      key.addEventListener('mouseleave', triggerStop);

      // touch devices don't fire mousedown/mouseup until after the finger
      // lifts (synthetic events, ~300ms late, no mouseleave equivalent), so
      // handle touch explicitly. preventDefault stops those synthetic mouse
      // events from also firing, so this can't double-trigger the mouse path.
      key.addEventListener('touchstart', (event) => {
        event.preventDefault();
        triggerStart();
      });
      key.addEventListener('touchend', (event) => {
        event.preventDefault();
        triggerStop();
      });
      key.addEventListener('touchcancel', (event) => {
        event.preventDefault();
        triggerStop();
      });

      key.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        triggerPlay();
      });
    });
}

function voiceSelectRouteLoad() {
  const select = document.getElementById('voice-select');
  if (!select) return;

  select.innerHTML = '';
  Object.keys(window.voices || {}).forEach((voiceName) => {
    const option = document.createElement('option');
    option.value = voiceName;
    option.textContent = voiceName;
    select.appendChild(option);
  });

  select.addEventListener('change', () => {
    window.changeVoice(select.value);
  });
}

export function load() {
  pianoRouteLoad();
  voiceSelectRouteLoad();
}
