const express = require("express");
const path = require("path");

import { createEndpointsFromRouteConfig } from "./utils/feContentUtils";
import { frontendRoutes } from "./routes";

const app = express();

// when compiled code is in /dist, public folder content is served, depends on webpack
app.use(express.static(path.join(__dirname, "/public")));

const apiRouter = new express.Router();

// Testroute
apiRouter.get("/yo", function (req, res) {
  res.json({ msg: "Yo" });
});

app.use("/api", apiRouter);

const routeLoaderRouter = new express.Router();

const _frontendRoutes = frontendRoutes;

app.use("/fe-content", routeLoaderRouter);
createEndpointsFromRouteConfig({children: _frontendRoutes}, "", [], routeLoaderRouter);

app.get("/*", function (req, res) {
  console.log("serve app root");
  res.sendFile("./public/index.html", { root: __dirname });
});

const port = 3000;

app.listen(port);

console.log(`Listening on port ${port}`);
