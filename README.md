<p align="center">
  <img src="https://truthprobe.com/logo.svg" width="48" alt="TruthProbe" />
</p>

<h1 align="center">TruthProbe MCP Server</h1>

<p align="center">
  <strong>Know exactly what your AI costs — and whether you're getting what you pay for.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/truthprobe-mcp"><img src="https://img.shields.io/npm/v/truthprobe-mcp?color=00a3ff&label=npm" alt="npm" /></a>
  <a href="https://truthprobe.com"><img src="https://img.shields.io/badge/website-truthprobe.com-27c93f" alt="website" /></a>
  <a href="#license"><img src="https://img.shields.io/badge/license-MIT-9b7cff" alt="MIT" /></a>
</p>

<p align="center">
  Works with <b>Claude Code</b> · <b>Codex CLI</b> · <b>Cursor</b> · <b>Windsurf</b> · <b>Hermes Agents</b> · and all <a href="https://modelcontextprotocol.io/">MCP-compatible tools</a>
</p>

<p align="center">
  <b>English</b> | <a href="./README_zh.md">中文</a>
</p>

---

## What it does

TruthProbe is a free MCP server that runs inside your AI coding tool. It gives you:

- **Spending intelligence** — Real-time cost tracking, daily/weekly trends, anomaly alerts
- **Budget protection** — Get warned when spending spikes 3x above your daily average
- **Model verification** — Detects if transit providers silently downgrade your model

Works whether you use official APIs (OpenAI, Anthropic, Google) or transit/relay providers.

## Quick Start

```bash
npm install -g truthprobe-mcp
```

Add to your AI tool's MCP config:

```json
{
  "mcpServers": {
    "truthprobe": {
      "command": "truthprobe-mcp"
    }
  }
}
```

Done. Ask your AI: *"How much have I spent today?"*

### Where to add the config

| Tool | Config location |
|------|----------------|
| Claude Code | `.claude/settings.json` or project `.mcp.json` |
| Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Cursor | Settings > MCP Servers |
| Windsurf | Settings > MCP |
| Codex CLI | `.codex/config.json` |

Auto-detects your provider from `OPENAI_BASE_URL` / `ANTHROPIC_BASE_URL`. No API key needed.

## Use Cases

### For everyone (official API or transit)

| Problem | TruthProbe helps |
|---------|-----------------|
| "How much is Claude actually costing me?" | Real-time spend tracking by day/week/model |
| "Something spiked my bill yesterday" | Auto-alerts on 3x spend anomalies |
| "Which model am I burning most money on?" | Model distribution breakdown in reports |
| "Is my API even working right now?" | Availability monitoring, pings every 5 min |

### For transit/relay users (API2D, OpenRouter, CloseAI, etc.)

| Problem | TruthProbe helps |
|---------|-----------------|
| "Am I actually getting Opus or is it Sonnet?" | Multi-signal model verification (85-97% accuracy) |
| "Which transit provider is most trustworthy?" | Community-powered rankings by trust/speed/price |
| "My provider seems slow lately" | Timing analysis + historical comparison |

## Features

### 5 Built-in Tools

| Tool | What it does |
|------|-------------|
| `truthprobe_balance` | Spending tracker — today, this week, remaining, daily average |
| `truthprobe_report` | Full report — model distribution, cost trends, anomalies |
| `truthprobe_status` | Provider health — uptime, trust score, recent activity |
| `truthprobe_verify` | Model verification — probe + multi-signal analysis |
| `truthprobe_ranking` | Provider comparison — trust, speed, price rankings |

### Background Monitoring (automatic)

Runs silently and alerts you when something needs attention:

- Balance checks every **30 minutes**
- Availability pings every **5 minutes**
- Model verification probes every **30 minutes**
- **Proactive alerts** pushed to your AI tool:
  - Spending spike (3x daily average)
  - Provider downtime
  - Trust score drop
  - Suspected model substitution

### Natural Language

No commands to memorize. Just ask:

| You say | TruthProbe does |
|---------|----------------|
| "How much have I spent today?" | Shows spending breakdown |
| "Give me a weekly report" | Generates cost + trust trends |
| "Is my provider honest?" | Runs model verification probe |
| "Compare transit providers" | Shows trust/price/speed ranking |
| "我今天花了多少？" | Works in Chinese too |

## Example Output

Ask *"How much have I spent?"*:

```
┌─────────────────────────────────────────┐
│ 💰 SPENDING SUMMARY                     │
├─────────────────────────────────────────┤
│ Today:       $4.82                      │
│ This week:   $23.40                     │
│ Daily avg:   $3.34                      │
│ Trend:       ↑ 44% vs last week        │
│                                         │
│ Top model:   claude-sonnet-4-6 (63%)    │
│ Provider:    OpenAI (direct)            │
│ Status:      Normal                     │
└─────────────────────────────────────────┘
```

Ask *"Is my provider honest?"* (transit users):

```
┌─────────────────────────────────────────┐
│ 🔍 VERIFICATION RESULT                  │
├─────────────────────────────────────────┤
│ Requested:  claude-sonnet-4-6           │
│ Detected:   claude-sonnet-4-6 ✓         │
│ Trust:      ████████░░ 82/100           │
│ Status:     PASS                        │
│ Provider:   API2D (api2d.com)           │
└─────────────────────────────────────────┘
```

## How Detection Works

For model verification, TruthProbe uses multi-signal analysis:

| Signal | Weight | Checks |
|--------|--------|--------|
| Text Analysis | 45% | Vocabulary depth, reasoning complexity, output patterns |
| Timing Analysis | 40% | Token generation speed, TTFB, model-specific signatures |
| Metadata | 15% | API response headers, model field verification |

**85-97% accuracy** for cross-tier substitution (Opus → Sonnet, GPT-4o → mini).

Full methodology: [truthprobe.com/methodology](https://truthprobe.com/methodology)

## Privacy & Security

- All data stored **locally** at `~/.truthprobe/`
- Your API keys **never leave your machine**
- Zero telemetry, zero data upload
- Fully open source — audit the code yourself

## FAQ

**Q: Does this slow down my requests?**
A: No. Monitoring runs separately from your workflow. Zero latency impact.

**Q: I use official APIs directly — is this useful?**
A: Yes. Spending tracking, anomaly alerts, and budget visibility work with any provider. Model verification is a bonus for transit users.

**Q: Is it free?**
A: Yes. All 5 tools + background monitoring are free forever.

**Q: What providers does it support?**
A: Any OpenAI-compatible API. Official (OpenAI, Anthropic, Google) and transit (API2D, OpenRouter, CloseAI, etc.).

## Provider Rankings

See how transit providers compare on trust, speed, and price:

[truthprobe.com/ranking](https://truthprobe.com/ranking)

## Links

- [Website](https://truthprobe.com)
- [Documentation](https://truthprobe.com/docs)
- [Provider Rankings](https://truthprobe.com/ranking)
- [Methodology](https://truthprobe.com/methodology)
- [Report an Issue](https://github.com/LuisHF1998/truthprobe-mcp/issues)
- [Discussions](https://github.com/LuisHF1998/truthprobe-mcp/discussions)

## Contributing

Found a bug? Have a feature idea? See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT — do whatever you want with it.
