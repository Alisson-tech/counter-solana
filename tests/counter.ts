import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Counter } from "../target/types/counter";
import { Keypair, SystemProgram } from "@solana/web3.js";
import { assert } from "chai";

describe("counter", () => {
  // Configura o provider usando o cluster do Anchor.toml
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Counter as Program<Counter>;

  // Keypair da conta do contador (criada a cada teste)
  const counterKeypair = Keypair.generate();

  it("Inicializa o contador com count = 0", async () => {
    // ─── Chama a instrução initialize ───────────────────────────────
    const tx = await program.methods
      .initialize()
      .accounts({
        counter: counterKeypair.publicKey,
        authority: provider.wallet.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([counterKeypair])
      .rpc();

    console.log("✅ initialize tx:", tx);

    // ─── Lê a conta on-chain e valida ───────────────────────────────
    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.ok(
      counterAccount.authority.equals(provider.wallet.publicKey),
      "Authority deve ser o wallet do provider"
    );
    assert.equal(
      counterAccount.count.toNumber(),
      0,
      "Count inicial deve ser 0"
    );
    console.log("✅ Count após initialize:", counterAccount.count.toNumber());
  });

  it("Incrementa o contador de 0 para 1", async () => {
    // ─── Chama a instrução increment ────────────────────────────────
    const tx = await program.methods
      .increment()
      .accounts({
        counter: counterKeypair.publicKey,
        authority: provider.wallet.publicKey,
      })
      .rpc();

    console.log("✅ increment tx:", tx);

    // ─── Valida que count foi para 1 ────────────────────────────────
    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.equal(
      counterAccount.count.toNumber(),
      1,
      "Count após increment deve ser 1"
    );
    console.log("✅ Count após increment:", counterAccount.count.toNumber());
  });

  it("Incrementa múltiplas vezes (fluxo completo)", async () => {
    // Incrementa mais 4 vezes → total esperado: 5
    for (let i = 0; i < 4; i++) {
      await program.methods
        .increment()
        .accounts({
          counter: counterKeypair.publicKey,
          authority: provider.wallet.publicKey,
        })
        .rpc();
    }

    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.equal(
      counterAccount.count.toNumber(),
      5,
      "Count após 5 incrementos deve ser 5"
    );
    console.log(
      "✅ Count após 5 incrementos totais:",
      counterAccount.count.toNumber()
    );
  });
});
