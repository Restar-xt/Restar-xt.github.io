import { serializeLens } from "../lens/schema.mjs";
import { lookupGlass } from "../glass/match.mjs";

export function optilandPayload(system) {
  // Enrich a copy: catalog name-only surfaces must not silently become air.
  const copy = JSON.parse(serializeLens(system));
  for (const surface of copy.surfaces) {
    if (surface.thicknessVar && Number.isFinite(surface.thickness)
      && copy.zoom?.variables?.[surface.thicknessVar]?.some(Number.isFinite)) delete surface.thicknessVar;
    const m = surface.material;
    if (m?.kind !== "CATALOG") continue;
    const glass = lookupGlass(m.name || "");
    if (glass) {
      if (!Number.isFinite(m.nd)) m.nd = glass.nd;
      if (!Number.isFinite(m.vd)) m.vd = glass.vd;
    }
  }
  return JSON.stringify(copy);
}

export function createOptilandClient(workerUrl) {
  let worker;
  let pending;
  let sequence = 0;
  const stop = (message = "Cancelled") => {
    worker?.terminate();
    worker = null;
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new Error(message));
      pending = null;
    }
  };
  return {
    cancel: stop,
    trace(system, onProgress = () => {}) {
      if (pending) return Promise.reject(new Error("A trace is already running"));
      if (!worker) {
        worker = new Worker(workerUrl);
        worker.onerror = () => stop("Optiland worker could not start. Check network access and retry.");
        worker.onmessage = ({ data }) => {
          if (!pending || data.id !== pending.id) return;
          if (data.type === "progress") { pending.onProgress(data.stage); return; }
          const request = pending;
          pending = null;
          clearTimeout(request.timer);
          if (data.type === "result") request.resolve(data.result);
          else { worker.terminate(); worker = null; request.reject(new Error(data.message)); }
        };
      }
      return new Promise((resolve, reject) => {
        pending = { id: ++sequence, resolve, reject, onProgress,
          timer: setTimeout(() => stop("Optiland timed out. Check the CDN connection and prescription, then retry."), 240000) };
        try { worker.postMessage({ id: sequence, payload: optilandPayload(system) }); }
        catch (error) { stop(error.message); }
      });
    },
  };
}
