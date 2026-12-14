import {
  ComputeBudgetProgram,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import bs58 from "bs58";
import type { AnalystBias } from "./alpha-signals";

export const SPL_MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"
);

export const MAX_SOLANA_PACKET_BYTES = 1232;

export interface ProofOfCallMemoInput {
  symbol: string;
  bias: AnalystBias;
  spotPrice: number;
  turnoverZScore: number;
  convictionScore: number;
  sha256Hex: string;
}

export interface CompiledProofTransaction {
  transaction: Transaction;
  memoPayload: string;
  wireBytes: Uint8Array;
  wireByteLength: number;
  base64Wire: string;
  hexHeaderPreview: string;
  programIds: string[];
  recentBlockhash: string;
}

export interface SignedProofVerification {
  signature: string;
  signer: string;
  verified: boolean;
  wireByteLength: number;
  base64SignedTx: string;
  memoPayload: string;
  recentBlockhash: string;
}

function compactBiasCode(bias: AnalystBias): string {
  if (bias === "BULLISH THESIS") return "BULLISH";
  if (bias === "MEAN REVERSION") return "MEAN_REV";
  return "NEUTRAL";
}

function formatSpotCompact(price: number): string {
  if (price >= 100) return price.toFixed(2);
  if (price >= 1) return price.toFixed(4);
  if (price >= 0.01) return price.toFixed(5);
  return price.toPrecision(4);
}

/**
 * Formats the machine-parseable SolBrief Proof-of-Call SPL Memo payload:
 * solbrief:v1|sym=...|bias=...|spot=...|z=...|score=...|sha256=...
 */
export function formatProofOfCallMemo(input: ProofOfCallMemoInput): string {
  const sym = input.symbol.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  const bias = compactBiasCode(input.bias);
  const spot = formatSpotCompact(input.spotPrice);
  const z = `${input.turnoverZScore >= 0 ? "+" : ""}${input.turnoverZScore.toFixed(2)}`;
  const score = Math.round(input.convictionScore);
  const sha = input.sha256Hex.slice(0, 16).toLowerCase();
  return `solbrief:v1|sym=${sym}|bias=${bias}|spot=${spot}|z=${z}|score=${score}|sha256=${sha}`;
}

/**
 * Builds the 3-instruction Solana Devnet Proof-of-Call transaction:
 * 1. ComputeBudgetProgram.setComputeUnitLimit (120,000 CU)
 * 2. ComputeBudgetProgram.setComputeUnitPrice (25,000 micro-lamports)
 * 3. SPL Memo instruction anchoring the SHA-256 thesis fingerprint
 */
export function buildProofOfCallTransaction(params: {
  feePayer: PublicKey;
  recentBlockhash: string;
  memoInput: ProofOfCallMemoInput;
}): CompiledProofTransaction {
  const memoPayload = formatProofOfCallMemo(params.memoInput);
  const memoBytes = Buffer.from(memoPayload, "utf8");

  const tx = new Transaction({
    feePayer: params.feePayer,
    recentBlockhash: params.recentBlockhash,
  });

  tx.add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 25_000 }),
    new TransactionInstruction({
      programId: SPL_MEMO_PROGRAM_ID,
      keys: [
        {
          pubkey: params.feePayer,
          isSigner: true,
          isWritable: false,
        },
      ],
      data: memoBytes,
    })
  );

  const wireBytes = tx.serialize({
    requireAllSignatures: false,
    verifySignatures: false,
  });

  const base64Wire = Buffer.from(wireBytes).toString("base64");
  const hexHeaderPreview = Buffer.from(wireBytes.slice(0, 32))
    .toString("hex")
    .match(/.{1,2}/g)
    ?.join(" ") ?? "";

  return {
    transaction: tx,
    memoPayload,
    wireBytes,
    wireByteLength: wireBytes.length,
    base64Wire,
    hexHeaderPreview,
    programIds: [
      ComputeBudgetProgram.programId.toBase58(),
      ComputeBudgetProgram.programId.toBase58(),
      SPL_MEMO_PROGRAM_ID.toBase58(),
    ],
    recentBlockhash: params.recentBlockhash,
  };
}

/**
 * Signs a compiled Proof-of-Call transaction with an Ed25519 Keypair and verifies
 * cryptographic signature integrity via Transaction.from(bytes).verifySignatures().
 */
export function signAndVerifyProofOfCall(
  compiled: CompiledProofTransaction,
  signer: Keypair
): SignedProofVerification {
  const tx = Transaction.from(compiled.wireBytes);
  tx.sign(signer);
  const signedBytes = tx.serialize();
  const deserialized = Transaction.from(signedBytes);
  const verified = deserialized.verifySignatures();

  const rawSig = deserialized.signature;
  const signature = rawSig ? bs58.encode(rawSig) : "";

  return {
    signature,
    signer: signer.publicKey.toBase58(),
    verified,
    wireByteLength: signedBytes.length,
    base64SignedTx: Buffer.from(signedBytes).toString("base64"),
    memoPayload: compiled.memoPayload,
    recentBlockhash: compiled.recentBlockhash,
  };
}
