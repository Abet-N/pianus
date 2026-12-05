import * as Tone from "tone";
export const yo = "12345";

export function exposeMusicUtils() {
  const toneMap = {
    0: "C",
    1: "C#",
    2: "D",
    3: "D#",
    4: "E",
    5: "F",
    6: "F#",
    7: "G",
    8: "G#",
    9: "A",
    10: "A#",
    11: "B",
  };

  const toneMapInv = {
    "C": 0,
    "C#": 1,
    "Db": 1,
    "D": 2,
    "D#": 3,
    "Eb": 3,
    "E": 4,
    "F": 5,
    "F#": 6,
    "Gb": 6,
    "G": 7,
    "G#": 8,
    "Ab": 8,
    "A": 9,
    "A#": 10,
    "Bb": 10,
    "B": 11,
  }

  function getToneName(index) {
    return index > 0 ? toneMap[index] : toneMap[toneMap.length + index]
  };
  
  function noteAddition(toneJSPitch, summand) {
    // tone indexing: C1 (min) = 0, C2 = 12, B7 (max) = 83
    const {note, octave} = toneJSPitch.match(/^(?<note>[A-Za-z]#?)(?<octave>\d+)$/).groups;
    const newTone =  toneMapInv[note] + 12 * (octave-1) + summand;
    const _newTone = Math.min(Math.max(newTone, 0), 83);
    const newPitch = `${toneMap[_newTone%12]}${Math.floor(_newTone/12) + 1}`;
    return newPitch;
  }

  async function testFunction() {
    //sandbox code executed on page visit
    // setTimeout(() => {
    //   new Tone.Synth().toDestination().triggerAttackRelease("C4", "2n");
    // },1000);
    // setTimeout(() => {
    //   new Tone.Synth().toDestination().triggerAttackRelease(noteAddition("C4", 3), "2n");
    // },2000);

  }

  async function activateSounds() {
    await Tone.start();
  }

  function playExampleSound() {
    const synth = new Tone.Synth().toDestination();
    synth.triggerAttackRelease("C4", "1n");
  }

  const synth = new Tone.Synth().toDestination();
  // absolute urls: relative ones resolve against the url the app was first
  // opened at, so a reload on e.g. /lernen/quintenzirkel would ask for
  // /lernen/default.mp3, get index.html from the /* fallback, and never load
  const klavier = new Tone.Sampler({
    urls: { C3: "/instruments/default.mp3" }, release: 1,
  }).toDestination();
  const glas = new Tone.Sampler({
    urls: { Db6: "/instruments/glas/glas_Cis.mp3", G6: "/instruments/glas/glas_G.mp3" }, release:1,
  }).toDestination();
  const klavier2 = new Tone.Sampler({
    urls: {
      C3: "/instruments/klavier/klavier_C3.mp3",
      G3: "/instruments/klavier/klavier_G3.mp3",
      C4: "/instruments/klavier/klavier_C4.mp3",
      G4: "/instruments/klavier/klavier_G4.mp3",
      C5: "/instruments/klavier/klavier_C5.mp3",
      G5: "/instruments/klavier/klavier_G5.mp3",
    },
    release: 1,
  }).toDestination();


  function playSound(index, duration = "2n") {
    const tone = `${toneMap[index % 12]}${Math.floor(index / 12)}`;
    console.log(window.currentVoice);
    window.currentVoice.triggerAttackRelease(tone, duration);
    return Tone.Time(duration).toSeconds() * 1000;
  }

  function triggerAttack(index) {
    const tone = `${toneMap[index % 12]}${Math.floor(index / 12)}`;
    window.currentVoice.triggerAttack(tone);
  }

  function triggerRelease(index) {
    const tone = `${toneMap[index % 12]}${Math.floor(index / 12)}`;
    if (window.currentVoice instanceof Tone.Sampler) {
      window.currentVoice.triggerRelease(tone);
    } else {
      window.currentVoice.triggerRelease();
    }
  }

  function changeVoice(voiceName) {
    window.currentVoice = window.voices[voiceName] ?? klavier;
  }
  
  window.voices = {};
  window.voices.klavier = klavier;
  window.voices.glas = glas;
  window.voices.synth = synth;
  window.voices.klavier2 = klavier2;

  window.activateSounds = activateSounds;
  window.playExampleSound = playExampleSound;
  window.playSound = playSound;
  window.triggerAttack = triggerAttack;
  window.triggerRelease = triggerRelease;
  window.changeVoice = changeVoice;
  window.toneMap = toneMap;
  window.toneMapInv = toneMapInv;

  window.testFunction = testFunction;
  window.noteAddition = noteAddition;

  changeVoice("klavier"); // default voice
}
