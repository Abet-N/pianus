import _intervalGameHtml from "./intervalGame.html";
import { htmlGenPiano } from "../../../shared/pianoUtils";
import { interpolator } from "../../utils/feContentUtils";

const intervalGameHtml = interpolator(_intervalGameHtml, htmlGenPiano(2, 0, 4, 0));
export { intervalGameHtml };
