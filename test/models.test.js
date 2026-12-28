import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isUncensored, projectModels } from "../models.js";

const manifest = JSON.parse(await readFile(new URL("../openclaw.plugin.json", import.meta.url), "utf8"));
const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const catalog = manifest.modelCatalog.providers.sidehop.models;
const get = (id) => catalog.find((m) => m.id === id);

const row = {
  id: "new-model",
  owned_by: "Someone",
  endpoint: "/v1/chat/completions",
  context_length: 200000,
  pricing: { input: 1, cached_input: 0.1, output: 3 },
  capabilities: { tool_calls: true, streaming: true },
};

test("describes a model the plugin doesn't know yet", () => {
  assert.deepEqual(projectModels([row]), [{
    id: "new-model",
    name: "new-model",
    input: ["text"],
    reasoning: false,
    contextWindow: 200000,
    maxTokens: 32768,
    cost: { input: 1, output: 3, cacheRead: 0.1, cacheWrite: 1 },
    compat: { supportsUsageInStreaming: true },
  }]);
});

test("keeps what the catalog knows and takes price and context from the listing", () => {
  const known = get("glm-5.4-uncensored");
  const [model] = projectModels([{ ...row, id: known.id }], catalog);
  assert.equal(model.name, "GLM-5.4 Uncensored");
  assert.deepEqual(model.input, ["text", "image"]);
  assert.deepEqual(model.compat, known.compat);
  assert.equal(model.contextWindow, 200000);
  assert.equal(model.cost.output, 3);
});

test("bills cached input at the full price where there is no cached price", () => {
  const [model] = projectModels([{ ...row, pricing: { input: 0.13, output: 0.56 } }]);
  assert.equal(model.cost.cacheRead, 0.13);
});

test("leaves out models that aren't for chat, and broken rows", () => {
  assert.deepEqual(projectModels([{ ...row, endpoint: "/v1/decisions" }, {}, null]), []);
});

test("turns tools off where the listing says so", () => {
  const [model] = projectModels([{ ...row, capabilities: { tool_calls: false } }]);
  assert.equal(model.compat.supportsTools, false);
});

test("never asks for more output than the context holds", () => {
  assert.equal(projectModels([{ ...row, context_length: 16384 }])[0].maxTokens, 16384);
});

test("knows uncensored models whose name doesn't say so", () => {
  assert.ok(isUncensored({ id: "arlen-1", owned_by: "Abliteration AI" }));
  assert.ok(isUncensored({ id: "glm-4.7-flash-heretic", owned_by: "Z.ai" }));
  assert.ok(!isUncensored({ id: "glm-5.4", owned_by: "Z.ai" }));
});

test("the shipped catalog is sound", () => {
  assert.equal(new Set(catalog.map((m) => m.id)).size, catalog.length);
  assert.equal(catalog.filter((m) => m.tags?.includes("uncensored")).length, 17);
  for (const model of catalog) {
    assert.ok(model.contextWindow > 0 && model.cost.input > 0, model.id);
    assert.equal(model.compat.supportsUsageInStreaming, true, model.id);
  }
  assert.ok(get("deepseek-v4.1-flash-1214"), "the default model");
  assert.equal(get("venice-uncensored-1.2").compat.supportsTools, false);
  assert.equal(get("mistral-5-flash").compat.supportedReasoningEfforts.includes("none"), false);
});

test("package and manifest agree", () => {
  assert.deepEqual(pkg.openclaw.providers, manifest.providers);
  for (const file of ["index.js", "models.js", "openclaw.plugin.json", "assets"]) assert.ok(pkg.files.includes(file));
});
