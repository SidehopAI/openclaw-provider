import { defineSingleProviderPluginEntry } from "openclaw/plugin-sdk/provider-entry";
import manifest from "./openclaw.plugin.json" with { type: "json" };
import { projectModels } from "./models.js";

export default defineSingleProviderPluginEntry({
  id: "sidehop",
  name: "Sidehop",
  description: manifest.description,
  manifest,
  provider: {
    label: "Sidehop",
    docsPath: "/providers/sidehop",
    manifestAuth: { defaultModel: "sidehop/deepseek-v4.1-flash-1214" },
    catalog: {
      liveModelDiscovery: {
        projectRows: (rows, fallback) => projectModels(rows, fallback),
      },
    },
  },
});
