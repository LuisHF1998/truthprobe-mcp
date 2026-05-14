export interface BalanceResult {
  provider: string;
  balance: number | null;
  currency: string;
  raw?: number;
  error?: string;
  timestamp: string;
}

// Known provider quota units (how many units = $1 USD)
const PROVIDER_UNITS: Record<string, number> = {
  api2d: 500000,
  closeai: 10000,
  ohmygpt: 100,
};

// Known balance API patterns
const BALANCE_PATTERNS: Record<string, { path: string; extract: (data: any) => { value: number; type: "balance" | "usage" } | null }> = {
  default: {
    path: "/dashboard/billing/credit_grants",
    extract: (data) => {
      if (data?.total_available != null) return { value: parseFloat(data.total_available), type: "balance" };
      if (data?.data?.total_available != null) return { value: parseFloat(data.data.total_available), type: "balance" };
      return null;
    },
  },
  v2: {
    path: "/v1/dashboard/billing/subscription",
    extract: (data) => {
      // new-api framework returns fake hard_limit_usd (often 100M) — detect and skip
      if (data?.hard_limit_usd != null) {
        const hard = parseFloat(data.hard_limit_usd);
        const soft = parseFloat(data?.soft_limit_usd ?? 0);
        const sysHard = parseFloat(data?.system_hard_limit_usd ?? 0);
        // If all three limits are identical and > 10000, it's a new-api dummy value
        if (hard === soft && hard === sysHard && hard > 10000) return null;
        if (hard > 100000) return null;
        return { value: hard, type: "balance" };
      }
      return null;
    },
  },
  usage: {
    path: "/dashboard/billing/usage",
    extract: (data) => {
      // total_usage is in cents (1/100 dollar)
      if (data?.total_usage != null) return { value: parseFloat(data.total_usage) / 100, type: "usage" };
      return null;
    },
  },
};

function normalizeBalance(raw: number, providerName: string): { balance: number; currency: string } | null {
  const key = providerName.toLowerCase();

  // Check known provider unit mappings
  for (const [provider, units] of Object.entries(PROVIDER_UNITS)) {
    if (key.includes(provider)) {
      return { balance: raw / units, currency: "USD" };
    }
  }

  // Heuristic: if value looks like USD already (reasonable range for transit providers)
  if (raw > 0 && raw <= 100000) {
    return { balance: raw, currency: "USD" };
  }

  // Large values with unknown units — unreliable, skip
  return null;
}

export async function queryBalance(baseUrl: string, apiKey: string, providerName: string): Promise<BalanceResult> {
  const base = baseUrl.replace(/\/v1\/?$/, "").replace(/\/$/, "");
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  // Try to get quota_per_unit from /api/status (new-api framework)
  let quotaPerUnit: number | null = null;
  try {
    const statusResp = await fetch(base + "/api/status", {
      signal: AbortSignal.timeout(5_000),
    });
    if (statusResp.ok) {
      const statusData = await statusResp.json();
      quotaPerUnit = statusData?.data?.quota_per_unit ?? null;
    }
  } catch {}

  // Try each standard billing pattern
  for (const [, pattern] of Object.entries(BALANCE_PATTERNS)) {
    try {
      const resp = await fetch(base + pattern.path, {
        headers,
        signal: AbortSignal.timeout(8_000),
      });
      if (!resp.ok) continue;
      const data = await resp.json();
      const result = pattern.extract(data);
      if (result !== null) {
        if (result.type === "usage") {
          return {
            provider: providerName,
            balance: result.value,
            currency: "USD_spent",
            raw: result.value,
            timestamp: new Date().toISOString(),
          };
        }
        const normalized = normalizeBalance(result.value, providerName);
        if (normalized) {
          return {
            provider: providerName,
            balance: normalized.balance,
            currency: normalized.currency,
            raw: result.value,
            timestamp: new Date().toISOString(),
          };
        }
      }
    } catch {}
  }

  // Fallback: Chinese provider /api/user/self pattern (requires session token)
  try {
    const resp = await fetch(base + "/api/user/self", {
      headers,
      signal: AbortSignal.timeout(8_000),
    });
    if (resp.ok) {
      const data = await resp.json();
      const raw = data?.data?.quota ?? data?.data?.balance ?? data?.quota ?? data?.balance;
      if (raw != null) {
        const rawNum = parseFloat(raw);
        const divisor = quotaPerUnit || 500000;
        return {
          provider: providerName,
          balance: rawNum / divisor,
          currency: "USD",
          raw: rawNum,
          timestamp: new Date().toISOString(),
        };
      }
    }
  } catch {}

  return {
    provider: providerName,
    balance: null,
    currency: "USD",
    error: "Balance not available (API key doesn't have user-level access). Check balance on the provider's web dashboard.",
    timestamp: new Date().toISOString(),
  };
}
