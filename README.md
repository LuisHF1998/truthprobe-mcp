<p align="center">
  <img src="https://truthprobe.com/logo.svg" width="48" alt="TruthProbe" />
</p>

<h1 align="center">TruthProbe MCP Server</h1>

<p align="center">
  <strong>Is your AI provider honest? Find out without writing any code.</strong>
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

## The Problem

You pay for `claude-opus-4-7`, but are you actually getting it? Many transit/relay API providers silently downgrade models — you pay premium prices for budget outputs. There's no way to tell from the response alone.

## The Solution

TruthProbe runs inside your AI coding tool as an MCP server. It monitors every interaction and tells you:

- **Are you getting what you paid for?** (model authenticity audit)
- **How much are you actually spending?** (real-time cost tracking)
- **Is your provider reliable?** (uptime monitoring & alerts)

Zero code changes. Zero config. Just install and ask.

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

That's it. Ask your AI: *"Is my provider honest?"*

### Where to add the config

| Tool | Config location |
|------|----------------|
| Claude Code | `.claude/settings.json` or project `.mcp.json` |
| Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Cursor | Settings > MCP Servers |
| Windsurf | Settings > MCP |
| Codex CLI | `.codex/config.json` |

TruthProbe auto-detects your provider from `OPENAI_BASE_URL` / `ANTHROPIC_BASE_URL` environment variables. No API key needed for the free tier.

## Features

### 5 Built-in Tools

| Tool | What it does |
|------|-------------|
| `truthprobe_verify` | Sends a probe request and analyzes if the response matches the claimed model |
| `truthprobe_status` | Shows provider trust score, uptime, and recent activity |
| `truthprobe_balance` | Tracks spending: today / this week / remaining balance |
| `truthprobe_report` | Full audit report with model distribution breakdown |
| `truthprobe_ranking` | Compare transit providers by trust score, speed, and price |

### Background Monitoring (automatic)

TruthProbe continuously works in the background:

- Probes your provider every **30 minutes**
- Pings for availability every **5 minutes**
- Checks balance changes every **30 minutes**
- **Alerts you proactively** if something goes wrong

You'll get notified automatically about:
- Suspected model substitution
- Trust score drops below threshold
- Spending spikes (3x your daily average)
- Provider downtime

### Natural Language

No commands to memorize. Just talk naturally:

| You say | TruthProbe does |
|---------|----------------|
| "Is my provider honest?" | Runs a verification probe |
| "How much have I spent today?" | Shows spending breakdown |
| "Give me an audit report" | Generates full report with charts |
| "Rank the providers" | Shows trust/price/speed comparison |
| "我的中转站靠谱吗？" | Works in Chinese too |

## How Detection Works

Multi-signal analysis on each probe response:

| Signal | Weight | Checks |
|--------|--------|--------|
| Text Analysis | 45% | Vocabulary depth, reasoning complexity, output patterns |
| Timing Analysis | 40% | Token generation speed, TTFB, consistency with claimed model |
| Metadata | 15% | API response headers, model field verification |

Combined confidence score: **85-97% accuracy** for cross-tier substitution (e.g., Opus → Sonnet).

Full methodology: [truthprobe.com/methodology](https://truthprobe.com/methodology)

## Privacy & Security

- All data stored **locally** at `~/.truthprobe/`
- Your API keys **never leave your machine**
- Zero telemetry, zero data upload
- Fully open source — audit the code yourself

## Example Output

When you ask "Is my provider honest?":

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

## Provider Rankings

See how transit providers compare on trust, speed, and price:

[truthprobe.com/ranking](https://truthprobe.com/ranking)

Contribute your own data to improve community rankings — all anonymous, all opt-in.

## FAQ

**Q: Does this slow down my requests?**
A: No. Probes run separately from your normal workflow. Zero latency impact.

**Q: Does it work with official APIs (OpenAI, Anthropic directly)?**
A: Yes — use it for spending tracking and anomaly alerts, even without transit providers.

**Q: What if my provider is honest?**
A: Great! You'll have a trust score to prove it. Peace of mind is valuable too.

**Q: Is it free?**
A: Yes. All 5 tools + background monitoring are free forever.

## Links

- [Website](https://truthprobe.com)
- [Documentation](https://truthprobe.com/docs)
- [Provider Rankings](https://truthprobe.com/ranking)
- [Methodology](https://truthprobe.com/methodology)
- [Report an Issue](https://github.com/LuisHF1998/truthprobe-mcp/issues)
- [Discussions](https://github.com/LuisHF1998/truthprobe-mcp/discussions)

## Contributing

Found a bug? Have a feature idea? Open an [issue](https://github.com/LuisHF1998/truthprobe-mcp/issues) or join the [discussion](https://github.com/LuisHF1998/truthprobe-mcp/discussions).

## License

MIT — do whatever you want with it.
