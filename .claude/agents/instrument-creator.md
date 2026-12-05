---
name: instrument-creator
description: Creates new musical instruments for the pianoweb app from sample files.
tools: Read, Edit, Write, Glob, Grep
model: inherit
---

# Agent instructions
Your Job is divided into stages. Start from the stage which is, or is not yet set up. In any case the prompt should specify the instrument name.

## Stage 1: Create Samples from Source File(s)
### Input
A source audio file (.mp3) in prompt attachment or in `src/server/resources/instruments`. If prompt enters from Stage 1, the prompt must specify in which order which pitches are played (e.g. "the tones C4, C5, A5 are played in the file")
### Result
A new folder in `src/server/resources/instruments` with the instrument name e.g. grandPiano (always camelcasify specified name). The folder includes files for each sample with names `<instrument_name>_<pitch>.mp3`, whereas pitch is strings in between C1 and B7

### Further instructions
- Samples must be freed from white noise
- Samples must be uniform in length and the "keystroke" must start at the same timestamp
- normalize volume


## Stage 2: Integrate Samples into App
Input comes is step 1 result.

### Result
New ToneJS compliant entry in `music-utils.js`, e.g.:

```js
const litNewInstrument = new Tone.Sampler({
  urls: {
    Db6: "/instruments/glas/glas_Db6.mp3",
    G6: "/instruments/glas/glas_G6.mp3",
  },
  release: 1,
}).toDestination();
```

including the window object registration, appended to the other registrations in the same file:

```js
window.voices.litNewInstrument = litNewInstrument;
```

## Further instructions
On naming conflicts resolve by appending a number to the instrument name, e.g. `litNewInstrument2` if `litNewInstrument` already exists.