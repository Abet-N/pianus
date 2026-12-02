/* ------------------------------------- */
// neither simply import path from "path" nor require('path') would work
// import path from "path";
// import { fileURLToPath } from "url";
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// //* ------------------------------------ */
// import wne from "webpack-node-externals";
// const nodeExternals = wne;
const path = require("path");
const nodeExternals = require("webpack-node-externals");
const CopyPlugin = require("copy-webpack-plugin");

var serverConfig = {
  entry: "./src/server/main.js",
  target: "node",
  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "./main.js",
  },
  module: {
    rules: [
      {
        test: /\.html$/,
        type: "asset/source",
      },
    ],
  },
  //externals: [nodeExternals()],
  mode: "development",
  devtool: "source-map",
};

var appConfig = {
  entry: "./src/index.js",
  output: {
    path: path.resolve(__dirname, "dist/public"),
    filename: "index.js",
    // lazily loaded page modules (see src/core/core-utils/route-utils.js)
    chunkFilename: "chunks/[name].js",
    // chunks are requested by absolute URL; a relative one would resolve
    // against nested routes like /lernen/... and hit the index.html fallback
    publicPath: "/",
  },
  devtool: "source-map",
  plugins: [
    new CopyPlugin({
      patterns: [
        { from: "src/index.html", to: "index.html" },
        { from: "src/styles.css", to: "styles.css" },
        { from: "src/server/resources/default.mp3", to: "default.mp3"},
        { from: "src/server/resources/glas_Cis.mp3", to: "glas_Cis.mp3"},
        { from: "src/server/resources/glas_G.mp3", to: "glas_G.mp3"}
      ]
    })
  ],
  mode: "development",
};

module.exports = [serverConfig, appConfig];
