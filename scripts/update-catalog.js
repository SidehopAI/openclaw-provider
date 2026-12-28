// Rewrites the model catalog in openclaw.plugin.json from the live model list.
// Names, image support and thinking levels are kept by hand below: the API
// doesn't list them. Run with: npm run update-catalog
import { readFile, writeFile } from "node:fs/promises";
import { isUncensored, projectModels } from "../models.js";

const BASE_URL = "https://api.sidehop.com/v1";
const manifestUrl = new URL("../openclaw.plugin.json", import.meta.url);

// Each checked against the API on 2026-12-28.
const TEXT_ONLY = new Set([
  "deepseek-v4-pro-0813", "deepseek-v4-pro", "deepseek-v4-flash-0731", "deepseek-v3.2",
  "glm-5.3", "glm-5.2", "ergo-1.0", "gpt-oss-120b", "gpt-oss-20b", "qwen3-235b-a22b-2507",
  "glm-5.3-uncensored", "abliterated-large-v2", "gemma-4-26b-a4b-uncensored", "glm-4.7-flash-heretic",
]);
const NO_THINKING = new Set([
  "qwen3-235b-a22b-2507", "gemma-4-26b-a4b-uncensored", "venice-uncensored-1.2", "venice-uncensored-role-play",
]);
// These think, but ignore reasoning_effort.
const FIXED_THINKING = new Set(["gpt-oss-120b", "gpt-oss-20b", "gemma-4-31b", "gemma-4-26b-a4b"]);
// These answer reasoning_effort "none" with an error.
const ALWAYS_THINKS = new Set(["mistral-5-flash", "muse-glimmer-1.5"]);

const NAMES = {
  "arlen-1": "Arlen-1",
  "glm-4.7-flash-heretic": "GLM 4.7 Flash Heretic",
  "gpt-oss-120b": "gpt-oss-120b",
  "gpt-oss-20b": "gpt-oss-20b",
  "kimi-k3.1-pro-abliterated": "Kimi K3.1 Pro Abliterated",
  "qwen3-235b-a22b-2507": "Qwen3 235B A22B 2507",
  "venice-uncensored-role-play": "Venice Role Play Uncensored",
};
const WORDS = { deepseek: "DeepSeek", glm: "GLM", minimax: "MiniMax" };

function displayName(id) {
  if (NAMES[id]) return NAMES[id];
  const name = id.split("-").map((word) => {
    if (WORDS[word]) return WORDS[word];
    if (/^([akmv]?\d|\d+b$)/.test(word)) return word.toUpperCase();
    return word[0].toUpperCase() + word.slice(1);
  }).join(" ");
  return name.replace(/^GLM (?=\d)/, "GLM-");
}

function thinking(id) {
  if (NO_THINKING.has(id)) return { reasoning: false };
  if (FIXED_THINKING.has(id)) return { reasoning: true, compat: { supportsReasoningEffort: false } };
  const efforts = ["low", "medium", "high", "xhigh", "max"];
  if (ALWAYS_THINKS.has(id)) {
    return { reasoning: true, compat: { supportsReasoningEffort: true, supportedReasoningEfforts: efforts, thinkingRequired: true } };
  }
  return {
    reasoning: true,
    compat: {
      supportsReasoningEffort: true,
      supportedReasoningEfforts: ["none", ...efforts],
      reasoningEffortMap: { off: "none" },
    },
  };
}

const response = await fetch(`${BASE_URL}/models`);
if (!response.ok) throw new Error(`GET /models answered ${response.status}`);
const { data } = await response.json();
const rows = new Map(data.map((row) => [row.id, row]));

const models = projectModels(data).map((model) => {
  const { reasoning, compat } = thinking(model.id);
  return {
    id: model.id,
    name: displayName(model.id),
    reasoning,
    input: TEXT_ONLY.has(model.id) ? ["text"] : ["text", "image"],
    contextWindow: model.contextWindow,
    maxTokens: model.maxTokens,
    cost: model.cost,
    ...(isUncensored(rows.get(model.id)) ? { tags: ["uncensored"] } : {}),
    compat: { ...model.compat, ...compat },
  };
});

const manifest = JSON.parse(await readFile(manifestUrl, "utf8"));
manifest.modelCatalog = {
  providers: { sidehop: { baseUrl: BASE_URL, api: "openai-completions", models } },
  discovery: { sidehop: "refreshable" },
};
await writeFile(manifestUrl, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${models.length} models, ${models.filter((m) => m.tags).length} uncensored`);
