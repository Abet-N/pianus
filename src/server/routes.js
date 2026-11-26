import { pianoHtml } from "./routes/piano/piano.js";
import { intervalGameHtml } from "./routes/intervalGame/intervalGame.js";
import { circleOfFifthsHtml } from "./routes/circleOfFifths/circleOfFifths.js";
import { sequencerHtml } from "./routes/sequencer/sequencer.js";

export const frontendRoutes = [
  { path: "/", content: "<div> I am Dashboard</div>" },
  {
    path: "/klavier",
    content: pianoHtml,
  },
  {
    path: "/lernen",
    content: "<div id='router-outlet-1'></div>",
    children: [
      {
        path: "/intervalle",
        content: intervalGameHtml,
      },
      {
        path: "/quintenzirkel",
        content: circleOfFifthsHtml,
      },
    ],
  },

  {
    path: "/sequencer",
    content: sequencerHtml,
  },

  {path: "/hiddenroute", content: "<div><div> I am A</div><div id='router-outlet-1'></div></div>",
    children: [ { path: "/aa", content: "<div> I am AA</div>" } ],
  },
  { path: "/*", content: "<div> 404 Not Found</div>" },
];

