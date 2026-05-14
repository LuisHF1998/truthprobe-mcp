# TruthProbe MCP Server

AI model authenticity verification & spending tracker for your MCP-compatible tools.

Works with **Claude Code**, **Cursor**, **Windsurf**, **Codex CLI**, and any tool that supports [Model Context Protocol](https://modelcontextprotocol.io/).

## What it does

- **Trust Audit** — Verifies your provider actually serves the model you pay for
- **Spending Tracker** — Tracks cumulative spend, daily average, and detects anomalies
- **Availability Monitor** — Pings your provider and alerts on downtime
- **Provider Rankings** — Compare transit providers by trust, speed, and price
- **Background Monitoring** — Runs probes every 30 minutes automatically

## Install

```bash
npm install -g truthprobe-mcp
```

## Setup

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

TruthProbe auto-detects your provider from `ANTHROPIC_BASE_URL` / `OPENAI_BASE_URL` environment variables. No additional configuration needed.

### Config file locations

| Tool | Config path |
|------|-------------|
| Claude Code | `.claude/settings.json` or project `.mcp.json` |
| Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Cursor | Cursor Settings > MCP |

## Tools

| Tool | Description |
|------|-------------|
| `truthprobe_verify` | Run a model authenticity probe |
| `truthprobe_status` | Provider health overview |
| `truthprobe_balance` | Spending tracking & trends |
| `truthprobe_report` | Full audit report with model distribution |
| `truthprobe_ranking` | Compare providers by trust & price |

## Usage

Just talk to your AI naturally:

- "Is my provider honest?" / "我的中转站靠谱吗？"
- "How much have I spent?" / "花了多少钱？"
- "Give me an audit report" / "出个审计报告"

TruthProbe also monitors in the background and proactively alerts on:
- Suspicious model substitution
- Trust score drops
- Spending spikes (3x daily average)
- Provider downtime

## How it works

Multi-signal detection analyzes each probe response:

| Signal | Weight | What it checks |
|--------|--------|----------------|
| Text Analysis | 45% | Response complexity, vocabulary depth, reasoning patterns |
| Timing Variance | 40% | Token generation speed, TTFB consistency |
| Model Field | 15% | API response metadata verification |

## Data & Privacy

- All data stays local (`~/.truthprobe/`)
- Your API key never leaves your machine
- No telemetry, no data upload
- Open source methodology: [truthprobe.com/methodology](https://truthprobe.com/methodology)

## Links

- Website: [truthprobe.com](https://truthprobe.com)
- Rankings: [truthprobe.com/ranking](https://truthprobe.com/ranking)
- Docs: [truthprobe.com/docs](https://truthprobe.com/docs)

## License

MIT
