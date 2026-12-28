// Turns rows of Sidehop's GET /v1/models into OpenClaw model rows.

// The API lowers a larger max_tokens to the model's own cap.
const MAX_TOKENS = 32768;

function isChat(row) {
  return typeof row?.id === "string" && (row.endpoint ?? "/v1/chat/completions") === "/v1/chat/completions";
}

export function isUncensored(row) {
  return /uncensored|abliterat|heretic/i.test(row.id) || row.owned_by === "Abliteration AI";
}

// What the listing itself knows. It has no display names, image support or
// thinking levels, so those come from the catalog in openclaw.plugin.json.
function fromListing(row) {
  const { input = 0, output = 0, cached_input: cached = input } = row.pricing ?? {};
  return {
    ...(row.context_length ? { contextWindow: row.context_length } : {}),
    maxTokens: Math.min(MAX_TOKENS, row.context_length ?? MAX_TOKENS),
    cost: { input, output, cacheRead: cached, cacheWrite: input },
  };
}

/** @param rows raw rows of the listing @param known catalog rows, matched by id */
export function projectModels(rows, known = []) {
  const byId = new Map(known.map((model) => [model.id, model]));
  return rows.filter(isChat).map((row) => {
    const listed = fromListing(row);
    const model = byId.get(row.id);
    if (model) return { ...model, ...listed };
    return {
      id: row.id,
      name: row.id,
      input: ["text"],
      // Unknown until this plugin is updated. "true" would make OpenClaw send a
      // thinking level that the model may refuse.
      reasoning: false,
      ...listed,
      compat: {
        supportsUsageInStreaming: true,
        ...(row.capabilities?.tool_calls === false ? { supportsTools: false } : {}),
      },
    };
  });
}
