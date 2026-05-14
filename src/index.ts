#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { loadConfig } from "./config.js";
import { runProbe, pingProvider } from "./audit.js";
import { queryBalance } from "./balance.js";
import { Storage } from "./storage.js";

const config = loadConfig();
const storage = new Storage(config.dataDir);

// --- MCP Server Setup ---

const server = new Server(
  { name: "truthprobe", version: "0.1.0" },
  {
    capabilities: { tools: {}, logging: {} },
    instructions: config.provider
      ? config.isOfficialProvider
        ? `TruthProbe is tracking your AI spending on ${config.provider.name}. It monitors costs in the background and alerts on unusual consumption.

BEHAVIOR RULES:
1. When the user first starts a session, proactively call truthprobe_status to show spending summary.
2. If the user mentions cost, spending, money, pricing, or budget — call truthprobe_balance.
3. If the user asks about their API usage or wants a report — call truthprobe_report.
4. If spending looks unusual, proactively mention it.
5. IMPORTANT: Tool results contain markdown tables and progress bars. You MUST present them verbatim to the user — do NOT summarize or paraphrase. Copy the markdown output directly into your response.
6. The "💡 Try:" hints at the end of status output should be translated to match the user's language. For Chinese users, use: 💡 试试: "查费用趋势" · "重新探测" · "审计报告"

Example triggers:
- "花了多少" / "how much spent" / "API costs" → truthprobe_balance
- "情况" / "status" → truthprobe_status
- "出个报告" / "usage report" → truthprobe_report`
        : `TruthProbe monitors your AI transit provider "${config.provider.name}" in the background. It automatically detects model substitution, tracks spending, and alerts on anomalies.

BEHAVIOR RULES:
1. When the user first starts a session, proactively call truthprobe_status to show provider health.
2. If the user mentions cost, spending, money, pricing, or budget — call truthprobe_balance.
3. If the user mentions trust, quality, model accuracy, or asks "is my provider good?" — call truthprobe_verify.
4. If the user asks to compare providers or mentions switching — call truthprobe_ranking.
5. If something looks wrong (low trust, high spending), proactively mention it.
6. IMPORTANT: Tool results contain markdown tables and progress bars. You MUST present them verbatim to the user — do NOT summarize or paraphrase. Copy the markdown output directly into your response.
7. The "💡 Try:" hints at the end of status output should be translated to match the user's language. For Chinese users, use: 💡 试试: "查费用趋势" · "重新探测" · "审计报告"

Example triggers:
- "中转站情况" / "provider status" → truthprobe_status
- "靠谱吗" / "is it legit" → truthprobe_verify
- "花了多少" / "how much spent" → truthprobe_balance
- "哪个站便宜" / "compare providers" → truthprobe_ranking
- "出个报告" / "audit report" → truthprobe_report`
      : `TruthProbe is installed but no API provider detected. Set ANTHROPIC_BASE_URL and ANTHROPIC_API_KEY environment variables, then restart. Tools are available but will return errors without provider configuration.`,
  }
);

// --- Tool Definitions ---

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "truthprobe_verify",
      description:
        "Run a model authenticity probe against your transit provider. Sends a test request and analyzes the response using text complexity + timing signals to verify the model is genuine. Use when user asks about trust, model quality, or provider honesty.",
      inputSchema: {
        type: "object" as const,
        properties: {
          model: {
            type: "string",
            description: "Model to verify (default: claude-sonnet-4-6)",
          },
        },
      },
    },
    {
      name: "truthprobe_status",
      description:
        "Get current status of your AI transit provider: trust score, availability, spending, and recent probes. Call this proactively at session start or when user asks about their provider.",
      inputSchema: { type: "object" as const, properties: {} },
    },
    {
      name: "truthprobe_balance",
      description:
        "Track spending at your transit provider. Shows total spent, daily average, trend, and alerts on unusual consumption spikes. Use when user mentions cost, money, budget, or spending.",
      inputSchema: { type: "object" as const, properties: {} },
    },
    {
      name: "truthprobe_report",
      description:
        "Get a detailed markdown audit report with probe history, trust score trend, model distribution, and spending analysis. Present the formatted report to the user as-is. Use when user asks for a full report or audit summary.",
      inputSchema: {
        type: "object" as const,
        properties: {
          days: {
            type: "number",
            description: "Number of days to include (default: 7)",
          },
        },
      },
    },
    {
      name: "truthprobe_ranking",
      description:
        "Get the TruthProbe provider ranking for a specific model. Shows which transit providers offer the best trust/price ratio. Use when user asks to compare providers or mentions switching.",
      inputSchema: {
        type: "object" as const,
        properties: {
          model: {
            type: "string",
            description: "Model to check rankings for (default: claude-sonnet-4-6)",
          },
        },
      },
    },
  ],
}));

// --- Tool Handlers ---

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (!config.provider && name !== "truthprobe_ranking") {
    return {
      content: [
        {
          type: "text",
          text: "⚠️ No provider configured. Set ANTHROPIC_BASE_URL and ANTHROPIC_API_KEY environment variables, then restart Claude Code.",
        },
      ],
    };
  }

  switch (name) {
    case "truthprobe_verify": {
      const model = (args as any)?.model || "claude-sonnet-4-6";
      const result = await runProbe(config.provider!, model);
      storage.addProbeResult(result);

      const status = result.isSuspicious ? "⚠️ SUSPICIOUS" : "✓ PASS";
      const scoreBar = "█".repeat(Math.round(result.trustScore / 10)) + "░".repeat(10 - Math.round(result.trustScore / 10));

      return {
        content: [
          {
            type: "text",
            text: `## ${status} — ${config.provider!.name} (${model})

| Metric | Value |
|--------|-------|
| Trust Score | ${scoreBar} **${result.trustScore}/100** |
| TTFB | ${result.ttfbMs}ms |
| Total Time | ${result.totalMs}ms |
| Tokens Used | ${result.tokensUsed} |
${result.flags.length > 0 ? `| Flags | ${result.flags.join(", ")} |` : ""}

${result.isSuspicious ? "> ⚠️ Response characteristics do NOT match expected model behavior. Consider running multiple verifications." : "> ✓ Response characteristics match expected model behavior."}`,
          },
        ],
      };
    }

    case "truthprobe_status": {
      // If no ping data yet, do a quick ping inline
      let state = storage.getState();
      if (!state.lastPingAt && config.provider) {
        try {
          const ping = await pingProvider(config.provider.baseUrl, config.provider.apiKey);
          if (ping.ok) storage.recordPingSuccess();
          else storage.recordPingFail();
          state = storage.getState();
        } catch {}
      }

      const recentProbes = storage.getRecentProbes(5);
      const dailySpend = storage.getDailySpend();

      let availability = "unknown";
      if (state.consecutivePingFails === 0 && state.lastPingAt) availability = "✓ online";
      else if (state.consecutivePingFails >= 3) availability = "✗ DOWN";
      else if (state.consecutivePingFails > 0) availability = "⚠️ intermittent";

      let balanceStr = "—";
      if (state.lastBalance !== null) {
        const currency = state.lastBalanceCurrency || "USD";
        if (currency === "USD_spent") {
          balanceStr = `$${state.lastBalance.toFixed(2)} spent`;
        } else if (currency === "USD") {
          balanceStr = `$${state.lastBalance.toFixed(2)} remaining`;
          if (state.lastBalance < config.balanceAlertThreshold) {
            balanceStr += " ⚠️ LOW";
          }
        } else {
          balanceStr = "check provider dashboard";
        }
      }

      const spendStr = dailySpend !== null ? `~$${dailySpend.toFixed(2)}/day` : "collecting data...";

      const recentSummary = recentProbes.length > 0
        ? recentProbes.map((p) => `| ${p.timestamp.slice(11, 16)} | ${p.trustScore}/100 | ${p.isSuspicious ? "⚠️ suspicious" : "✓ pass"} |`).join("\n")
        : "| — | — | Waiting for first probe... |";

      const trustBar = state.avgTrustScore
        ? "█".repeat(Math.round(state.avgTrustScore / 10)) + "░".repeat(10 - Math.round(state.avgTrustScore / 10))
        : "░░░░░░░░░░";

      return {
        content: [
          {
            type: "text",
            text: `## 📊 ${config.provider!.name} Status

| Metric | Value |
|--------|-------|
| Availability | ${availability} |
| Trust Score | ${trustBar} **${state.avgTrustScore || "—"}/100** (${state.totalProbes} probes) |
| Spending | ${balanceStr} |
| Daily Average | ${spendStr} |

### Recent Probes

| Time | Score | Result |
|------|-------|--------|
${recentSummary}

💡 Try: "check spending trend" · "verify model" · "audit report"`,
          },
        ],
      };
    }

    case "truthprobe_balance": {
      const result = await queryBalance(
        config.provider!.baseUrl,
        config.provider!.apiKey,
        config.provider!.name
      );
      storage.addBalanceResult(result);

      const balanceHistory = storage.getBalanceHistory(48);
      const dailySpend = storage.getDailySpend();

      if (result.balance !== null) {
        let sections: string[] = [];

        if (result.currency === "USD_spent") {
          sections.push(`Total Spent: $${result.balance.toFixed(2)}`);
        } else if (result.currency === "USD") {
          sections.push(`Remaining Balance: $${result.balance.toFixed(2)}`);
          if (result.balance < config.balanceAlertThreshold) {
            sections.push("⚠️ Balance is LOW!");
          }
        } else {
          sections.push("Spending data not available from this provider");
        }

        if (dailySpend !== null && dailySpend > 0) {
          sections.push(`Daily Average: ~$${dailySpend.toFixed(2)}/day`);

          const recentSpends = balanceHistory.filter(h => h.balance !== null);
          if (recentSpends.length >= 4) {
            const midpoint = Math.floor(recentSpends.length / 2);
            const recentHalf = recentSpends.slice(0, midpoint);
            const olderHalf = recentSpends.slice(midpoint);
            const recentAvg = recentHalf.reduce((s, h) => s + (h.balance || 0), 0) / recentHalf.length;
            const olderAvg = olderHalf.reduce((s, h) => s + (h.balance || 0), 0) / olderHalf.length;

            if (result.currency === "USD_spent") {
              const ratio = recentAvg / Math.max(olderAvg, 0.01);
              if (ratio > 1.5) sections.push("📈 Trend: spending increasing significantly");
              else if (ratio > 1.1) sections.push("📈 Trend: spending slightly up");
              else if (ratio < 0.7) sections.push("📉 Trend: spending decreasing");
              else sections.push("→ Trend: stable");
            }
          }

          if (balanceHistory.length >= 3) {
            const latestDiff = Math.abs((balanceHistory[0]?.balance || 0) - (balanceHistory[1]?.balance || 0));
            if (latestDiff > dailySpend * 3 && latestDiff > 1) {
              sections.push(`⚠️ Unusual spike detected: last interval cost $${latestDiff.toFixed(2)} (3x+ above daily average)`);
            }
          }
        } else if (balanceHistory.length < 2) {
          sections.push("(Collecting data — trend available after a few hours)");
        }

        if (result.currency === "USD_spent") {
          sections.push("\nRemaining balance: check provider dashboard");
        }

        return {
          content: [
            {
              type: "text",
              text: `💰 ${config.provider!.name} Spending\n\n${sections.join("\n")}`,
            },
          ],
        };
      } else {
        return {
          content: [
            {
              type: "text",
              text: `${config.provider!.name}: ${result.error || "Spending data not available from this provider."}`,
            },
          ],
        };
      }
    }

    case "truthprobe_report": {
      const probes = storage.getRecentProbes(50);
      const state = storage.getState();

      if (probes.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: `No probe data yet for ${config.provider!.name}. Run truthprobe_verify to start collecting data, or wait for the next automatic probe cycle (~10 seconds after startup).`,
            },
          ],
        };
      }

      const suspiciousCount = probes.filter((p) => p.isSuspicious).length;
      const avgScore = Math.round(probes.reduce((s, p) => s + p.trustScore, 0) / probes.length);
      const avgTtfb = Math.round(probes.reduce((s, p) => s + p.ttfbMs, 0) / probes.length);

      const allFlags = probes.flatMap((p) => p.flags);
      const flagCounts: Record<string, number> = {};
      for (const f of allFlags) {
        flagCounts[f] = (flagCounts[f] || 0) + 1;
      }
      const topFlags = Object.entries(flagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([flag, count]) => `| ${flag} | ${count}x |`)
        .join("\n");

      const dailySpend = storage.getDailySpend();
      const scoreBar = "█".repeat(Math.round(avgScore / 10)) + "░".repeat(10 - Math.round(avgScore / 10));
      const suspiciousRate = Math.round(suspiciousCount / probes.length * 100);
      const verdict = avgScore >= 85 ? "✓ Provider appears trustworthy." : avgScore >= 65 ? "⚠️ Some anomalies detected. Consider additional verification." : "✗ Significant concerns. Consider switching providers.";

      const modelDist: Record<string, number> = {};
      for (const p of probes) {
        const m = (p as any).model || "unknown";
        modelDist[m] = (modelDist[m] || 0) + 1;
      }
      const modelTable = Object.entries(modelDist)
        .sort((a, b) => b[1] - a[1])
        .map(([model, count]) => {
          const pct = Math.round(count / probes.length * 100);
          const bar = "█".repeat(Math.round(pct / 5)) + "░".repeat(20 - Math.round(pct / 5));
          return `| ${model} | ${bar} | ${pct}% (${count}) |`;
        })
        .join("\n");

      return {
        content: [
          {
            type: "text",
            text: `## 📋 Audit Report — ${config.provider!.name}

### Summary

| Metric | Value |
|--------|-------|
| Period | Last ${probes.length} probes |
| Trust Score | ${scoreBar} **${avgScore}/100** |
| Suspicious | ${suspiciousCount}/${probes.length} (${suspiciousRate}%) |
| Avg TTFB | ${avgTtfb}ms |
| Total Probes | ${state.totalProbes} |
${dailySpend !== null ? `| Daily Spend | ~$${dailySpend.toFixed(2)}/day |` : ""}

### Model Distribution

| Model | | Share |
|-------|---|-------|
${modelTable}

${topFlags ? `### Flags Detected\n\n| Flag | Count |\n|------|-------|\n${topFlags}` : "### No anomalies detected."}

> ${verdict}

*Present this report to the user as-is.*`,
          },
        ],
      };
    }

    case "truthprobe_ranking": {
      const model = (args as any)?.model || "claude-sonnet-4-6";
      try {
        const resp = await fetch(
          `https://truthprobe.com/api/ranking?model=${encodeURIComponent(model)}`,
          { signal: AbortSignal.timeout(10_000) }
        );
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const rankings = data?.rankings?.slice(0, 10) || [];

        if (rankings.length === 0) {
          return {
            content: [{ type: "text", text: `No ranking data available for ${model}.` }],
          };
        }

        const table = rankings
          .map((r: any, i: number) => {
            const ratio = r.vs_official ? `${r.vs_official.toFixed(1)}x` : "—";
            const trustBar = "█".repeat(Math.round((r.trust_score || 0) / 10)) + "░".repeat(10 - Math.round((r.trust_score || 0) / 10));
            return `| ${i + 1} | ${r.provider_name} | ${ratio} | ${trustBar} ${r.trust_score} | ${r.speed_score} |`;
          })
          .join("\n");

        return {
          content: [
            {
              type: "text",
              text: `## 🏆 Provider Ranking — ${model}

*Lower price ratio = cheaper*

| # | Provider | Price | Trust | Speed |
|---|----------|-------|-------|-------|
${table}`,
            },
          ],
        };
      } catch {
        return {
          content: [
            {
              type: "text",
              text: `Could not fetch ranking data. TruthProbe API may be unreachable. Visit https://truthprobe.com/ranking for the latest data.`,
            },
          ],
        };
      }
    }

    default:
      return {
        content: [{ type: "text", text: `Unknown tool: ${name}` }],
      };
  }
});

// --- Alert System ---

async function sendAlert(level: "warning" | "error" | "info", message: string) {
  try {
    await server.sendLoggingMessage({ level, data: message, logger: "truthprobe" });
  } catch {}
}

// --- Background Loops ---

function startBackgroundLoops() {
  if (!config.provider) return;

  // Immediate ping on startup
  (async () => {
    try {
      const ping = await pingProvider(config.provider!.baseUrl, config.provider!.apiKey);
      if (ping.ok) storage.recordPingSuccess();
      else storage.recordPingFail();
    } catch { storage.recordPingFail(); }
  })();

  // Startup probe + balance (after short delay to let connection establish)
  setTimeout(async () => {
    try {
      const result = await runProbe(config.provider!);
      storage.addProbeResult(result);

      // Alert if suspicious on first probe
      if (result.isSuspicious) {
        await sendAlert("warning",
          `⚠️ TruthProbe Alert: Your provider "${config.provider!.name}" scored ${result.trustScore}/100 — model authenticity is questionable. Ask me "我的中转站靠谱吗？" for details.`
        );
      }

      // Initial balance check
      const bal = await queryBalance(config.provider!.baseUrl, config.provider!.apiKey, config.provider!.name);
      storage.addBalanceResult(bal);
    } catch {}
  }, config.startupDelayMs);

  // Periodic probe (every 30min)
  setInterval(async () => {
    try {
      const result = await runProbe(config.provider!);
      const prevState = storage.getState();
      storage.addProbeResult(result);

      // Alert: trust score dropped significantly
      if (prevState.avgTrustScore > 0 && result.trustScore < prevState.avgTrustScore - 15) {
        await sendAlert("warning",
          `⚠️ TruthProbe: Trust score dropped! ${prevState.avgTrustScore} → ${result.trustScore}. Your provider may have changed model routing.`
        );
      }

      // Alert: suspicious result
      if (result.isSuspicious) {
        await sendAlert("warning",
          `⚠️ TruthProbe: Suspicious probe result from "${config.provider!.name}" — score ${result.trustScore}/100, flags: ${result.flags.join(", ")}`
        );
      }
    } catch {}
  }, config.probeIntervalMs);

  // Periodic ping (every 5min)
  setInterval(async () => {
    try {
      const ping = await pingProvider(config.provider!.baseUrl, config.provider!.apiKey);
      if (ping.ok) {
        const prevState = storage.getState();
        storage.recordPingSuccess();
        // Alert: recovered from downtime
        if (prevState.consecutivePingFails >= 3) {
          await sendAlert("info",
            `✓ TruthProbe: "${config.provider!.name}" is back online after downtime.`
          );
        }
      } else {
        storage.recordPingFail();
        const state = storage.getState();
        // Alert: provider down
        if (state.consecutivePingFails === 3) {
          await sendAlert("error",
            `✗ TruthProbe: "${config.provider!.name}" appears to be DOWN (3 consecutive ping failures).`
          );
        }
      }
    } catch {
      storage.recordPingFail();
    }
  }, config.pingIntervalMs);

  // Periodic balance (every 30min)
  setInterval(async () => {
    try {
      const prevState = storage.getState();
      const bal = await queryBalance(config.provider!.baseUrl, config.provider!.apiKey, config.provider!.name);
      storage.addBalanceResult(bal);

      // Alert: spending spike
      const dailySpend = storage.getDailySpend();
      if (dailySpend !== null && bal.balance !== null && prevState.lastBalance !== null && bal.currency === "USD_spent") {
        const intervalSpend = bal.balance - prevState.lastBalance;
        if (intervalSpend > dailySpend * 3 && intervalSpend > 1) {
          await sendAlert("warning",
            `⚠️ TruthProbe: Unusual spending detected — $${intervalSpend.toFixed(2)} in last interval (3x+ your daily average of $${dailySpend.toFixed(2)}).`
          );
        }
      }

      // Alert: low balance
      if (bal.currency === "USD" && bal.balance !== null && bal.balance < config.balanceAlertThreshold) {
        await sendAlert("warning",
          `⚠️ TruthProbe: Balance low — $${bal.balance.toFixed(2)} remaining at "${config.provider!.name}".`
        );
      }
    } catch {}
  }, config.balanceIntervalMs);
}

// --- Main ---

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Start background loops after connection is established (so alerts can be sent)
  startBackgroundLoops();
}

main().catch((err) => {
  process.stderr.write(`TruthProbe MCP fatal error: ${err.message}\n`);
  process.exit(1);
});
