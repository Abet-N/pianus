import _sequencerHtml from "./sequencer.html";
import { htmlGenPiano } from "../../../shared/pianoUtils";
import { interpolator } from "../../utils/feContentUtils";

function insertKeySelectOptions() {
  const options = ['C','c','c#','Db','D','d','d#','Eb','E','e','F','f','F#','f#','Gb','G','g','g#','A','a','Ab','Bb','B','b'];
  return options.reduce((acc,option) => `${acc}${`<option value="${option}">${option}</option>`}`,'')
}

// five octaves — the piano here picks the pending tone's pitch, it doesn't play
const sequencerHtml = interpolator(interpolator(_sequencerHtml,insertKeySelectOptions()), htmlGenPiano(1, 0, 7, 0));
export { sequencerHtml };
