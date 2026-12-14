import { Connection, PublicKey, type ConfirmedSignatureInfo } from "@solana/web3.js";

export const DEFAULT_DEVNET_RPCS = [
  "https://api.devnet.solana.com",
  "https://rpc.ankr.com/solana_devnet",
];

export interface DevnetHealthStatus {
  endpoint: string;
  slot: number;
  latencyMs: number;
  ok: boolean;
}

export interface RpcAttemptResult<T> {
  value: T;
  endpoint: string;
  latencyMs: number;
}

export function getConfiguredDevnetRpcs(): string[] {
  const envRaw =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPCS
      : undefined;
  if (!envRaw) return DEFAULT_DEVNET_RPCS;
  const parsed = envRaw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.startsWith("http"));
  return parsed.length > 0 ? parsed : DEFAULT_DEVNET_RPCS;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`RPC timeout after ${timeoutMs}ms`)),
      timeoutMs
    );
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Multi-RPC Solana Devnet client with per-call timeout, 429/network failover,
 * and exponential backoff.
 */
export class DevnetFallbackRpc {
  private endpoints: string[];
  private connections: Map<string, Connection> = new Map();
  private timeoutMs: number;
  private maxRounds: number;

  constructor(
    endpoints: string[] = getConfiguredDevnetRpcs(),
    timeoutMs = 12000,
    maxRounds = 3
  ) {
    this.endpoints = endpoints.length > 0 ? endpoints : DEFAULT_DEVNET_RPCS;
    this.timeoutMs = timeoutMs;
    this.maxRounds = Math.max(1, maxRounds);
  }

  private getConnection(endpoint: string): Connection {
    let conn = this.connections.get(endpoint);
    if (!conn) {
      conn = new Connection(endpoint, "confirmed");
      this.connections.set(endpoint, conn);
    }
    return conn;
  }

  async execute<T>(
    fn: (conn: Connection, endpoint: string) => Promise<T>
  ): Promise<RpcAttemptResult<T>> {
    let lastError: unknown;
    let attempt = 0;
    for (let round = 0; round < this.maxRounds; round++) {
      for (let i = 0; i < this.endpoints.length; i++) {
        const endpoint = this.endpoints[i];
        const conn = this.getConnection(endpoint);
        const start = Date.now();
        attempt += 1;
        try {
          const value = await withTimeout(fn(conn, endpoint), this.timeoutMs);
          return {
            value,
            endpoint,
            latencyMs: Math.max(1, Date.now() - start),
          };
        } catch (err) {
          lastError = err;
          await new Promise((r) =>
            setTimeout(r, Math.min(1200, 200 * attempt))
          );
        }
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("All Solana Devnet RPC endpoints failed");
  }

  async getHealth(): Promise<DevnetHealthStatus> {
    const res = await this.execute((conn) => conn.getSlot("confirmed"));
    return {
      endpoint: res.endpoint,
      slot: res.value,
      latencyMs: res.latencyMs,
      ok: true,
    };
  }

  async getLatestBlockhash(): Promise<{
    blockhash: string;
    lastValidBlockHeight: number;
    endpoint: string;
    latencyMs: number;
  }> {
    const res = await this.execute((conn) =>
      conn.getLatestBlockhash("confirmed")
    );
    return {
      blockhash: res.value.blockhash,
      lastValidBlockHeight: res.value.lastValidBlockHeight,
      endpoint: res.endpoint,
      latencyMs: res.latencyMs,
    };
  }

  async getBalanceSol(pubkey: PublicKey): Promise<number> {
    const res = await this.execute((conn) => conn.getBalance(pubkey, "confirmed"));
    return res.value / 1_000_000_000;
  }

  async getRecentSignatures(
    pubkey: PublicKey,
    limit = 6
  ): Promise<ConfirmedSignatureInfo[]> {
    const res = await this.execute((conn) =>
      conn.getSignaturesForAddress(pubkey, { limit }, "confirmed")
    );
    return res.value;
  }

  async tryAirdrop(pubkey: PublicKey, sol = 0.05): Promise<boolean> {
    try {
      const res = await this.execute((conn) =>
        conn.requestAirdrop(pubkey, Math.round(sol * 1_000_000_000))
      );
      await this.execute((conn) =>
        conn.confirmTransaction(res.value, "confirmed")
      );
      return true;
    } catch {
      return false;
    }
  }

  async sendAndConfirmRaw(rawTx: Uint8Array): Promise<{
    signature: string;
    endpoint: string;
  }> {
    const res = await this.execute(async (conn) => {
      const sig = await conn.sendRawTransaction(rawTx, {
        skipPreflight: false,
        preflightCommitment: "confirmed",
      });
      await conn.confirmTransaction(sig, "confirmed");
      return sig;
    });
    return {
      signature: res.value,
      endpoint: res.endpoint,
    };
  }
}

export const solanaDevnetRpc = new DevnetFallbackRpc();

export function solscanTxUrl(signature: string): string {
  return `https://solscan.io/tx/${signature}?cluster=devnet`;
}

export function solscanAddressUrl(address: string): string {
  return `https://solscan.io/account/${address}?cluster=devnet`;
}
