import * as anchor from "@coral-xyz/anchor";
import { Keypair, SystemProgram, Connection, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import fs from "fs";
import path from "path";
import { Counter } from "./target/types/counter";

const CLUSTER = "devnet";
const RPC_URL = "https://api.devnet.solana.com";
const EXPLORER_BASE = "https://explorer.solana.com";

async function main() {
  const walletPath = `${process.env.HOME}/.config/solana/id.json`;
  const walletKeyData = JSON.parse(fs.readFileSync(walletPath, "utf-8"));
  const walletKeypair = Keypair.fromSecretKey(new Uint8Array(walletKeyData));
  console.log("🔑 Wallet:", walletKeypair.publicKey.toBase58());

  const connection = new Connection(RPC_URL, "confirmed");
  const wallet = new anchor.Wallet(walletKeypair);
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  anchor.setProvider(provider);

  const programId = new PublicKey("CUC3uYmZae1Gm2uhFNtAcfEKaarRuEDw5ynSBdGGv7uC");
  
  // Use anchor.workspace to load the program automatically
  const program = anchor.workspace.Counter as anchor.Program<Counter>;
  console.log("📋 Program ID:", program.programId.toBase58());

  const balance = await connection.getBalance(walletKeypair.publicKey);
  console.log(`💰 Saldo: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);

  const counterKeypair = Keypair.generate();
  console.log("\n📊 Counter Account:", counterKeypair.publicKey.toBase58());

  console.log("\n🚀 Chamando initialize...");
  const initTx = await program.methods
    .initialize()
    .accounts({
      counter: counterKeypair.publicKey,
      authority: walletKeypair.publicKey,
    })
    .signers([counterKeypair])
    .rpc();

  console.log("✅ initialize TX:", initTx);
  console.log(`🔍 ${EXPLORER_BASE}/tx/${initTx}?cluster=${CLUSTER}`);
  await connection.confirmTransaction(initTx, "confirmed");

  let state = await program.account.counter.fetch(counterKeypair.publicKey);
  console.log(`📈 Count após initialize: ${state.count.toNumber()}`);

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

  const result = {
    programId: programId.toBase58(),
    counterAccount: counterKeypair.publicKey.toBase58(),
    deploySignature: "2EaqdeUZYYddZhpxd2XvYc6oFphvTymrpjpEyctgAK8SGGwS4mZdYfN7PzMdR6caQnadDnoGYQRxaZpvp79RBAyA",
    initTx,
    incrTx,
    cluster: CLUSTER,
  };
  fs.writeFileSync("interaction_result.json", JSON.stringify(result, null, 2));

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
}

main().catch(console.error);
