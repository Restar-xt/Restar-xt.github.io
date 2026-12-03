/* Optiland runs in a dedicated worker; prescription data never leaves it. */
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
let runtime;
let busy = false;

async function source(name) {
  const response = await fetch(new URL(name, self.location.href));
  if (!response.ok) throw new Error(`Unable to load ${name}: HTTP ${response.status}`);
  return response.text();
}

async function initialize(id) {
  const progress = (stage) => self.postMessage({ id, type: "progress", stage });
  progress("python");
  importScripts(`${PYODIDE_URL}pyodide.js`);
  const py = await loadPyodide({ indexURL: PYODIDE_URL });
  progress("packages");
  await py.loadPackage(["micropip", "numpy", "scipy", "matplotlib", "pandas", "pyyaml"]);
  await py.runPythonAsync(`
import micropip
await micropip.install(["requests", "tabulate", "typing-extensions", "seaborn"])
# VTK and LLVM/Numba are desktop dependencies, not used by this adapter.
await micropip.install("optiland==0.6.0", deps=False)
`);
  progress("engine");
  await py.runPythonAsync(await source("optiland_bootstrap.py"));
  await py.runPythonAsync(await source("optiland_bridge.py"));
  return py;
}

self.onmessage = async ({ data }) => {
  const { id, payload } = data;
  if (busy) {
    self.postMessage({ id, type: "error", message: "A trace is already running" });
    return;
  }
  busy = true;
  try {
    if (!runtime) runtime = await initialize(id);
    self.postMessage({ id, type: "progress", stage: "trace" });
    runtime.globals.set("_prescription_json", payload);
    const result = await runtime.runPythonAsync("trace_json(_prescription_json)");
    self.postMessage({ id, type: "result", result: JSON.parse(result) });
  } catch (error) {
    self.postMessage({ id, type: "error", message: error?.message || String(error) });
  } finally {
    runtime?.globals.delete("_prescription_json");
    busy = false;
  }
};
