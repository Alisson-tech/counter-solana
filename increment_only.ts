import * as anchor from "@coral-xyz/anchor";
import { Keypair, Connection, PublicKey } from "@solana/web3.js";
import fs from "fs";
import { Counter } from "./target/types/counter";

async function main() {
  // 1. Configura sua carteira
  const walletKeyData = JSON.parse(fs.readFileSync(`${process.env.HOME}/.config/solana/id.json`, "utf-8"));
  const walletKeypair = Keypair.fromSecretKey(new Uint8Array(walletKeyData));
  
  const connection = new Connection("https://api.devnet.solana.com", "confirmed");
  const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(walletKeypair), { commitment: "confirmed" });
  anchor.setProvider(provider);

  const program = anchor.workspace.Counter as anchor.Program<Counter>;

  // 2. Aponta para a conta que VOCÊ já criou antes!
  const existingCounterPubkey = new PublicKey("9rBZxUSZNoSDAG298XzQwxUcpTRWkppLYDNzVkr28E7V");

  console.log("\n⬆️ Chamando SÓ o increment para a conta " + existingCounterPubkey.toBase58() + "...");
  
  // 3. Chama o Increment
  const tx = await program.methods
    .increment()
    .accounts({
      counter: existingCounterPubkey,
      authority: walletKeypair.publicKey,
    })
    .rpc();

  console.log("✅ Increment TX:", tx);
  console.log(`🔍 https://explorer.solana.com/tx/${tx}?cluster=devnet`);

  // 4. Lê o valor atualizado na blockchain
  let state = await program.account.counter.fetch(existingCounterPubkey);
  console.log(`📈 Count ATUALIZADO: ${state.count.toNumber()}`);
}

main().catch(console.error);
