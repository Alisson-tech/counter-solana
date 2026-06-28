import { createRequire } from "module";
const require = createRequire(import.meta.url);

import { Keypair, SystemProgram, Connection, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Importa anchor via require para evitar problema ESM/CJS
const anchor = require("@coral-xyz/anchor");

const CLUSTER = "devnet";
const RPC_URL = "https://api.devnet.solana.com";
const EXPLORER_BASE = "https://explorer.solana.com";

// Wallet
const walletPath = `${process.env.HOME}/.config/solana/id.json`;
const walletKeyData = JSON.parse(fs.readFileSync(walletPath, "utf-8"));
const walletKeypair = Keypair.fromSecretKey(new Uint8Array(walletKeyData));
console.log("🔑 Wallet:", walletKeypair.publicKey.toBase58());

// Provider
const connection = new Connection(RPC_URL, "confirmed");
const wallet = new anchor.Wallet(walletKeypair);
const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
anchor.setProvider(provider);

// Carrega IDL
const idl = JSON.parse(fs.readFileSync(path.join(__dirname, "target/idl/counter.json"), "utf-8"));
const programId = new PublicKey("CUC3uYmZae1Gm2uhFNtAcfEKaarRuEDw5ynSBdGGv7uC");
const program = new anchor.Program(idl, programId, provider);

console.log("📋 Program ID:", programId.toBase58());

// Verifica saldo
const balance = await connection.getBalance(walletKeypair.publicKey);
console.log(`💰 Saldo: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);

// Keypair da conta do contador
const counterKeypair = Keypair.generate();
console.log("\n📊 Counter Account:", counterKeypair.publicKey.toBase58());

// ─── 1. INITIALIZE ───────────────────────────────────
console.log("\n🚀 Chamando initialize...");
const initTx = await program.methods
  .initialize()
  .accounts({
    counter: counterKeypair.publicKey,
    authority: walletKeypair.publicKey,
    systemProgram: SystemProgram.programId,
  })
  .signers([counterKeypair])
  .rpc();

console.log("✅ initialize TX:", initTx);
console.log(`🔍 ${EXPLORER_BASE}/tx/${initTx}?cluster=${CLUSTER}`);
await connection.confirmTransaction(initTx, "confirmed");

let state = await program.account.counter.fetch(counterKeypair.publicKey);
console.log(`📈 Count após initialize: ${state.count.toNumber()}`);

// ─── 2. INCREMENT ─────────────────────────────────────
console.log("\n⬆️  Chamando increment...");
const incrTx = await program.methods
  .increment()
  .accounts({
    counter: counterKeypair.publicKey,
    authority: walletKeypair.publicKey,
  })
  .rpc();

console.log("✅ increment TX:", incrTx);
console.log(`🔍 ${EXPLORER_BASE}/tx/${incrTx}?cluster=${CLUSTER}`);
await connection.confirmTransaction(incrTx, "confirmed");

state = await program.account.counter.fetch(counterKeypair.publicKey);
console.log(`📈 Count após increment: ${state.count.toNumber()}`);

// ─── SALVA RESULTADO ─────────────────────────────────
const result = {
  programId: programId.toBase58(),
  counterAccount: counterKeypair.publicKey.toBase58(),
  deploySignature: "5FkundEsTYceUU2hPkGXY9wxsPf8s3iLGxb7sAXyeRoXvLieBmWQKXq2HYHzUdaTbgPkjPTtzNXdaN1UVZNf3gSF",
  initTx,
  incrTx,
  cluster: CLUSTER,
};
fs.writeFileSync(path.join(__dirname, "interaction_result.json"), JSON.stringify(result, null, 2));

console.log("\n" + "=".repeat(62));
console.log("🎉 INTERAÇÃO ON-CHAIN CONCLUÍDA COM SUCESSO!");
console.log("=".repeat(62));
console.log("Program ID:      ", programId.toBase58());
console.log("Counter Account: ", counterKeypair.publicKey.toBase58());
console.log(`\nLinks do Explorer:`);
console.log(`  Deploy:     ${EXPLORER_BASE}/address/${programId.toBase58()}?cluster=${CLUSTER}`);
console.log(`  Initialize: ${EXPLORER_BASE}/tx/${initTx}?cluster=${CLUSTER}`);
console.log(`  Increment:  ${EXPLORER_BASE}/tx/${incrTx}?cluster=${CLUSTER}`);
console.log("=".repeat(62));
console.log("\n💾 Resultado salvo em interaction_result.json");
