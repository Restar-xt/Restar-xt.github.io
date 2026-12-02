import { it } from "node:test";
import assert from "node:assert/strict";
import { createOptilandClient } from "../optics/optiland-client.mjs";
import { createLensSystem } from "../lens/schema.mjs";

it("Optiland worker supports progress, result, cancellation, late replies and retry", async t => {
  const workers = [];
  class FakeWorker {
    constructor(url) { this.url = url; workers.push(this); }
    postMessage(data) { this.request = data; }
    terminate() { this.terminated = true; }
    send(data) { this.onmessage({ data }); }
  }
  const previous = globalThis.Worker;
  globalThis.Worker = FakeWorker;
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const client = createOptilandClient("/optics/optiland.worker.js");
  t.after(() => client.cancel());
  const stages = [];
  const first = client.trace(createLensSystem(), stage => stages.push(stage));
  await assert.rejects(client.trace(createLensSystem()), /already running/);
  const worker = workers[0], id = worker.request.id;
  worker.send({ id, type: "progress", stage: "trace" });
  worker.send({ id, type: "result", result: { efl: 100 } });
  assert.deepEqual(await first, { efl: 100 });
  assert.deepEqual(stages, ["trace"]);
  const pending = client.trace(createLensSystem());
  const cancelled = assert.rejects(pending, /Cancelled/);
  client.cancel();
  await cancelled;
  assert.equal(worker.terminated, true);
  const next = client.trace(createLensSystem());
  worker.send({ id, type: "result", result: { efl: -1 } });
  workers[1].send({ id: workers[1].request.id, type: "result", result: { efl: 50 } });
  assert.deepEqual(await next, { efl: 50 });
});
