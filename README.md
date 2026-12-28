# Sidehop for OpenClaw

Adds [Sidehop](https://sidehop.com/) to [OpenClaw](https://openclaw.ai/) as a model provider: 40+ open models such as DeepSeek, Kimi, GLM and Qwen behind one API, paid per token. 17 of them are [uncensored](https://sidehop.com/uncensored-llm-api/), for security testing, research and fiction that standard models refuse.

## Install

Needs OpenClaw 2026.12 or newer.

```bash
openclaw plugins install @sidehop/openclaw-provider
openclaw gateway restart
```

Create a key at [sidehop.com/dashboard/settings/keys](https://sidehop.com/dashboard/settings/keys/), then add it:

```bash
openclaw onboard --auth-choice sidehop-api-key
```

Or set `SIDEHOP_API_KEY` in the environment OpenClaw runs in.

## Choose a model

Models are named `sidehop/<model id>`. The list and the prices refresh from Sidehop.

```bash
openclaw models list --provider sidehop --refresh
openclaw models set sidehop/deepseek-v4.1-flash-1214-uncensored
```

| Model | Good for |
| --- | --- |
| `sidehop/deepseek-v4.1-flash-1214` | The default: agents and coding at a low price, reads images |
| `sidehop/kimi-k3.1-pro` | Harder agent and coding work |
| `sidehop/deepseek-v4.1-flash-1214-uncensored` | Uncensored agents with tools and images |
| `sidehop/kimi-k3.1-pro-abliterated` | Uncensored, for harder agent work |
| `sidehop/venice-uncensored-role-play` | Uncensored roleplay and characters, no tools |

An uncensored model won't turn down a harmful instruction, including one hidden in a web page or a mail that your agent reads. Give it only the tools and files it needs.

All models are on [sidehop.com/models](https://sidehop.com/models/), with prices on [sidehop.com/pricing](https://sidehop.com/pricing/).

## What is sent where

Your prompts, and what your agent reads into them, go to Sidehop's API at `api.sidehop.com`. For zero data retention on every request, turn it on for your [API key](https://sidehop.com/docs/api/zero-data-retention/). See Sidehop's [privacy policy](https://sidehop.com/privacy/).

## Development

```bash
npm test
npm run update-catalog   # refresh the built-in model list from the API
npm pack && openclaw plugins install npm-pack:./sidehop-openclaw-provider-0.1.0.tgz --force
```

Maintained by [Sidehop](https://sidehop.com/). Please report problems in the [issues](https://github.com/SidehopAI/openclaw-provider/issues).

## License

MIT
