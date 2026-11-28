const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function stripExports(source) {
  return source.replace(/^export\s+(?=(?:const|let|class|function)\s)/gm, "");
}

const SOURCE = stripExports(
  fs.readFileSync(
    path.join(__dirname, "..", "..", "js", "core", "Model.js"),
    "utf8",
  ),
);

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
    clear() {
      data.clear();
    },
  };
}

function loadModel({
  backend,
  storage = memoryStorage(),
  sessionStorage = memoryStorage(),
} = {}) {
  const context = {
    window: { prompt: () => "", sessionStorage },
    localStorage: storage,
    sessionStorage,
    MickaBackend: backend,
    console: { log() {}, warn() {} },
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Set,
    Map,
    Error,
    Promise,
    encodeURIComponent,
    setTimeout,
    clearTimeout,
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(SOURCE, context, { filename: "Model.js" });

  return {
    context,
    storage,
    sessionStorage,
    run(code) {
      return vm.runInContext(code, context);
    },
  };
}

module.exports = { loadModel, memoryStorage, stripExports };
