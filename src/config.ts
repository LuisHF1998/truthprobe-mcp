import { readFileSync, existsSync } from "fs";
import { homedir } from "os";
import { join } from "path";

export interface ProviderConfig {
  name: string;
  baseUrl: string;
  apiKey: string;
  source: string;
}

export interface AppConfig {
  provider: ProviderConfig | null;
  isOfficialProvider: boolean;
  dataDir: string;
  probeIntervalMs: number;
  pingIntervalMs: number;
  balanceIntervalMs: number;
  balanceAlertThreshold: number;
  startupDelayMs: number;
}

const DATA_DIR = join(homedir(), ".truthprobe");

function detectProvider(): ProviderConfig | null {
  // Priority chain: check common env vars used by AI tools
  const envChain = [
    { url: "ANTHROPIC_BASE_URL", key: "ANTHROPIC_API_KEY", name: "anthropic" },
    { url: "OPENAI_BASE_URL", key: "OPENAI_API_KEY", name: "openai" },
    { url: "OPENAI_API_BASE", key: "OPENAI_API_KEY", name: "openai" },
  ];

  for (const { url, key, name } of envChain) {
    const baseUrl = process.env[url];
    const apiKey = process.env[key];
    if (baseUrl && apiKey) {
      // Extract provider name from URL
      let providerName = name;
      try {
        const hostname = new URL(baseUrl).hostname;
        if (hostname.includes("api2d")) providerName = "API2D";
        else if (hostname.includes("closeai")) providerName = "CloseAI";
        else if (hostname.includes("openrouter")) providerName = "OpenRouter";
        else if (hostname.includes("aihubmix")) providerName = "AIHubMix";
        else if (hostname.includes("siliconflow")) providerName = "SiliconFlow";
        else providerName = hostname.split(".")[0];
      } catch {}
      return { name: providerName, baseUrl, apiKey, source: `env:${url}` };
    }
  }

  // Fallback: check ~/.truthprobe/config.json
  const configPath = join(DATA_DIR, "config.json");
  if (existsSync(configPath)) {
    try {
      const cfg = JSON.parse(readFileSync(configPath, "utf-8"));
      if (cfg.base_url && cfg.api_key) {
        return {
          name: cfg.name || "configured",
          baseUrl: cfg.base_url,
          apiKey: cfg.api_key,
          source: "config.json",
        };
      }
    } catch {}
  }

  return null;
}

const OFFICIAL_HOSTS = ["api.openai.com", "api.anthropic.com", "generativelanguage.googleapis.com"];

function isOfficial(provider: ProviderConfig | null): boolean {
  if (!provider) return false;
  try {
    const hostname = new URL(provider.baseUrl).hostname;
    return OFFICIAL_HOSTS.some(h => hostname === h || hostname.endsWith("." + h));
  } catch { return false; }
}

export function loadConfig(): AppConfig {
  const provider = detectProvider();
  return {
    provider,
    isOfficialProvider: isOfficial(provider),
    dataDir: DATA_DIR,
    probeIntervalMs: 30 * 60 * 1000, // 30 minutes
    pingIntervalMs: 5 * 60 * 1000, // 5 minutes
    balanceIntervalMs: 30 * 60 * 1000, // 30 minutes
    balanceAlertThreshold: parseFloat(process.env.TRUTHPROBE_BALANCE_ALERT || "50"),
    startupDelayMs: 10_000, // 10 seconds
  };
}
