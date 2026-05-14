import { existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from "fs";
import { join } from "path";
import type { AuditResult } from "./audit.js";
import type { BalanceResult } from "./balance.js";

export interface StorageState {
  lastProbeAt: string | null;
  lastPingAt: string | null;
  lastBalanceAt: string | null;
  lastBalance: number | null;
  lastBalanceCurrency: string;
  totalProbes: number;
  avgTrustScore: number;
  consecutivePingFails: number;
  providerName: string | null;
}

export class Storage {
  private dir: string;
  private stateFile: string;
  private probeHistoryFile: string;
  private balanceHistoryFile: string;
  private state: StorageState;

  constructor(dataDir: string) {
    this.dir = dataDir;
    this.stateFile = join(dataDir, "state.json");
    this.probeHistoryFile = join(dataDir, "probe_history.jsonl");
    this.balanceHistoryFile = join(dataDir, "balance_history.jsonl");

    if (!existsSync(dataDir)) {
      mkdirSync(dataDir, { recursive: true });
    }

    this.state = this.loadState();
  }

  private loadState(): StorageState {
    if (existsSync(this.stateFile)) {
      try {
        return JSON.parse(readFileSync(this.stateFile, "utf-8"));
      } catch {}
    }
    return {
      lastProbeAt: null,
      lastPingAt: null,
      lastBalanceAt: null,
      lastBalance: null,
      lastBalanceCurrency: "USD",
      totalProbes: 0,
      avgTrustScore: 0,
      consecutivePingFails: 0,
      providerName: null,
    };
  }

  private saveState(): void {
    writeFileSync(this.stateFile, JSON.stringify(this.state, null, 2));
  }

  getState(): StorageState {
    return { ...this.state };
  }

  addProbeResult(result: AuditResult): void {
    appendFileSync(this.probeHistoryFile, JSON.stringify(result) + "\n");
    this.state.lastProbeAt = result.timestamp;
    this.state.totalProbes++;
    this.state.providerName = result.provider;

    // Running average
    const n = this.state.totalProbes;
    this.state.avgTrustScore = Math.round(
      ((this.state.avgTrustScore * (n - 1)) + result.trustScore) / n
    );

    this.saveState();
  }

  addBalanceResult(result: BalanceResult): void {
    appendFileSync(this.balanceHistoryFile, JSON.stringify(result) + "\n");
    this.state.lastBalanceAt = result.timestamp;
    if (result.balance !== null) {
      this.state.lastBalance = result.balance;
      this.state.lastBalanceCurrency = result.currency;
    }
    this.saveState();
  }

  recordPingSuccess(): void {
    this.state.lastPingAt = new Date().toISOString();
    this.state.consecutivePingFails = 0;
    this.saveState();
  }

  recordPingFail(): void {
    this.state.lastPingAt = new Date().toISOString();
    this.state.consecutivePingFails++;
    this.saveState();
  }

  getRecentProbes(limit: number = 20): AuditResult[] {
    if (!existsSync(this.probeHistoryFile)) return [];
    try {
      const lines = readFileSync(this.probeHistoryFile, "utf-8").trim().split("\n");
      return lines
        .slice(-limit)
        .map((line) => JSON.parse(line))
        .reverse();
    } catch {
      return [];
    }
  }

  getBalanceHistory(limit: number = 48): BalanceResult[] {
    if (!existsSync(this.balanceHistoryFile)) return [];
    try {
      const lines = readFileSync(this.balanceHistoryFile, "utf-8").trim().split("\n");
      return lines
        .slice(-limit)
        .map((line) => JSON.parse(line))
        .reverse();
    } catch {
      return [];
    }
  }

  getDailySpend(): number | null {
    const history = this.getBalanceHistory(48);
    const validEntries = history.filter((h) => h.balance !== null);
    if (validEntries.length < 2) return null;

    const newest = validEntries[0];
    const oldest = validEntries[validEntries.length - 1];

    if (newest.balance === null || oldest.balance === null) return null;

    // For "USD_spent" (cumulative spend), newer values are larger, so diff = newest - oldest.
    // For "USD" (remaining balance), newer values are smaller, so diff = oldest - newest.
    const currency = newest.currency || this.state.lastBalanceCurrency;
    const diffBalance = currency === "USD_spent"
      ? newest.balance - oldest.balance
      : oldest.balance - newest.balance;

    const diffHours =
      (new Date(newest.timestamp).getTime() - new Date(oldest.timestamp).getTime()) / (1000 * 60 * 60);

    if (diffHours < 1) return null;
    return Math.round((diffBalance / diffHours) * 24 * 100) / 100;
  }
}
