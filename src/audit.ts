import type { ProviderConfig } from "./config.js";

export interface AuditResult {
  timestamp: string;
  provider: string;
  model: string;
  trustScore: number;
  isSuspicious: boolean;
  flags: string[];
  ttfbMs: number;
  totalMs: number;
  tokensUsed: number;
  responseLength: number;
}

// Model profiles: expected behavior characteristics
const MODEL_PROFILES: Record<string, { minTtfb: number; maxTtfb: number; minComplexity: number; tokensPerSec: [number, number] }> = {
  "claude-opus-4-7": { minTtfb: 300, maxTtfb: 4000, minComplexity: 7.5, tokensPerSec: [15, 50] },
  "claude-opus-4-6": { minTtfb: 300, maxTtfb: 4000, minComplexity: 7.5, tokensPerSec: [15, 50] },
  "claude-sonnet-4-6": { minTtfb: 150, maxTtfb: 2500, minComplexity: 6.0, tokensPerSec: [30, 80] },
  "claude-haiku-4-5": { minTtfb: 50, maxTtfb: 1000, minComplexity: 4.0, tokensPerSec: [60, 150] },
  "gpt-4o": { minTtfb: 200, maxTtfb: 3000, minComplexity: 6.5, tokensPerSec: [25, 70] },
  "gpt-4.1": { minTtfb: 200, maxTtfb: 3000, minComplexity: 6.5, tokensPerSec: [25, 70] },
  "gpt-4o-mini": { minTtfb: 50, maxTtfb: 1000, minComplexity: 4.0, tokensPerSec: [60, 150] },
  "deepseek-v3": { minTtfb: 100, maxTtfb: 2000, minComplexity: 5.5, tokensPerSec: [30, 90] },
  "deepseek-r1": { minTtfb: 200, maxTtfb: 5000, minComplexity: 7.0, tokensPerSec: [15, 60] },
};

// Probe prompts — short, varied, designed to reveal model capability
const PROBE_PROMPTS = [
  "Explain Gödel's incompleteness theorems in exactly 3 sentences. Then identify the weakest assumption.",
  "A ship replaces one plank at a time over 20 years. Is it the same ship? Give your strongest argument and its best counterargument.",
  "Write a Python function that determines if a number is prime using 6k±1 optimization. Include a subtle intentional bug, then explain where it is.",
  "Translate '人工智能的本质是什么' to English, then critique the translation's philosophical accuracy.",
  "If P=NP, what's the most surprising real-world consequence? Answer in under 50 words.",
];

function analyzeTextComplexity(text: string): number {
  if (!text || text.length < 20) return 0;

  const words = text.split(/\s+/);
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  const lexicalDiversity = uniqueWords.size / Math.max(words.length, 1);

  const sentences = text.split(/[.!?。！？]+/).filter((s) => s.trim().length > 0);
  const avgSentenceLen = words.length / Math.max(sentences.length, 1);

  const complexMarkers = [
    "however", "furthermore", "nevertheless", "consequently", "notwithstanding",
    "paradoxically", "fundamentally", "inherently", "nuanced", "implications",
    "因此", "然而", "本质上", "从而", "进而",
  ];
  const markerCount = complexMarkers.filter((m) => text.toLowerCase().includes(m)).length;

  let score = 0;
  score += Math.min(lexicalDiversity * 10, 3); // 0-3
  score += Math.min(avgSentenceLen / 8, 3); // 0-3
  score += Math.min(markerCount * 0.8, 2.5); // 0-2.5
  score += sentences.length > 3 ? 1.5 : sentences.length > 1 ? 0.8 : 0;

  return Math.min(10, Math.round(score * 10) / 10);
}

function analyzeTimingSignal(model: string, ttfbMs: number, totalMs: number, tokens: number): { score: number; flags: string[] } {
  const profile = MODEL_PROFILES[model];
  if (!profile) return { score: 75, flags: [] };

  const flags: string[] = [];
  let score = 100;

  // Detect high-latency proxy (CN proxies typically have TTFB > 5000ms)
  const isHighLatencyProxy = ttfbMs > 5000;
  // For high-latency proxies, widen acceptable timing thresholds
  const ttfbMultiplier = isHighLatencyProxy ? 4.0 : 1.5;

  // TTFB analysis
  if (ttfbMs < profile.minTtfb * 0.5) {
    flags.push("ttfb_too_fast");
    score -= 30;
  } else if (ttfbMs > profile.maxTtfb * ttfbMultiplier) {
    flags.push("ttfb_too_slow");
    score -= isHighLatencyProxy ? 5 : 10;
  }

  // Tokens per second — high-latency proxies may batch/buffer, widening the range
  const tpsMultiplier = isHighLatencyProxy ? 2.5 : 1.5;
  const durationSec = (totalMs - ttfbMs) / 1000;
  if (durationSec > 0 && tokens > 0) {
    const tps = tokens / durationSec;
    if (tps > profile.tokensPerSec[1] * tpsMultiplier) {
      flags.push("generation_too_fast");
      score -= isHighLatencyProxy ? 5 : 20;
    } else if (tps < profile.tokensPerSec[0] * 0.3) {
      flags.push("generation_too_slow");
      score -= 5;
    }
  }

  return { score: Math.max(0, score), flags };
}

export async function runProbe(provider: ProviderConfig, model?: string): Promise<AuditResult> {
  const targetModel = model || "claude-sonnet-4-6";
  const prompt = PROBE_PROMPTS[Math.floor(Math.random() * PROBE_PROMPTS.length)];

  const url = provider.baseUrl.replace(/\/$/, "") + "/chat/completions";
  const payload = JSON.stringify({
    model: targetModel,
    messages: [{ role: "user", content: prompt }],
    max_tokens: 300,
    temperature: 0.7,
  });

  const start = performance.now();
  let ttfbMs = 0;
  let totalMs = 0;
  let responseText = "";
  let returnedModel = "";
  let tokensUsed = 0;

  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: payload,
    });

    ttfbMs = performance.now() - start;

    if (!resp.ok) {
      totalMs = performance.now() - start;
      return {
        timestamp: new Date().toISOString(),
        provider: provider.name,
        model: targetModel,
        trustScore: 0,
        isSuspicious: true,
        flags: [`http_${resp.status}`],
        ttfbMs,
        totalMs,
        tokensUsed: 0,
        responseLength: 0,
      };
    }

    const data = await resp.json();
    totalMs = performance.now() - start;

    responseText = data?.choices?.[0]?.message?.content || "";
    returnedModel = data?.model || "";
    tokensUsed = data?.usage?.total_tokens || Math.ceil(responseText.length / 4);
  } catch (err: any) {
    totalMs = performance.now() - start;
    return {
      timestamp: new Date().toISOString(),
      provider: provider.name,
      model: targetModel,
      trustScore: 0,
      isSuspicious: true,
      flags: [`error:${err.message?.slice(0, 50)}`],
      ttfbMs,
      totalMs,
      tokensUsed: 0,
      responseLength: 0,
    };
  }

  // Analyze signals
  const flags: string[] = [];

  // Signal 1: Text complexity
  const complexity = analyzeTextComplexity(responseText);
  const profile = MODEL_PROFILES[targetModel];
  let textScore = 100;
  if (profile && complexity < profile.minComplexity) {
    flags.push("text_quality_low");
    textScore = Math.max(30, 100 - (profile.minComplexity - complexity) * 15);
  }

  // Signal 2: Timing
  const timing = analyzeTimingSignal(targetModel, ttfbMs, totalMs, tokensUsed);
  flags.push(...timing.flags);

  // Signal 3: Model field mismatch
  if (returnedModel && !returnedModel.includes(targetModel.replace(/-/g, "")) && returnedModel !== targetModel) {
    // Loose check — many providers return different format
    const normalized = returnedModel.toLowerCase().replace(/[^a-z0-9]/g, "");
    const expected = targetModel.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!normalized.includes(expected) && !expected.includes(normalized)) {
      flags.push("model_field_mismatch");
    }
  }

  // Weighted score: text 45%, timing 40%, model field 15%
  const modelFieldScore = flags.includes("model_field_mismatch") ? 40 : 100;
  const trustScore = Math.round(textScore * 0.45 + timing.score * 0.4 + modelFieldScore * 0.15);
  const severeFlags = flags.filter((f) => f === "text_quality_low" || f === "model_field_mismatch");
  const isSuspicious = trustScore < 70 || severeFlags.length > 0;

  return {
    timestamp: new Date().toISOString(),
    provider: provider.name,
    model: targetModel,
    trustScore,
    isSuspicious,
    flags,
    ttfbMs: Math.round(ttfbMs),
    totalMs: Math.round(totalMs),
    tokensUsed,
    responseLength: responseText.length,
  };
}

export async function pingProvider(baseUrl: string, apiKey: string): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const url = baseUrl.replace(/\/$/, "") + "/models";
  const start = performance.now();
  try {
    const resp = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    });
    const latencyMs = Math.round(performance.now() - start);
    return { ok: resp.ok, latencyMs };
  } catch (err: any) {
    const latencyMs = Math.round(performance.now() - start);
    return { ok: false, latencyMs, error: err.message?.slice(0, 100) };
  }
}
