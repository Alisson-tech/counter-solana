# Solana Zero to Hero #2: On-chain na Prática - Desafio Counter

Este repositório contém a submissão para o bounty do workshop "Solana Zero to Hero #2", com um smart contract escrito em Rust (utilizando o framework Anchor) que implementa um contador simples na rede Solana (Devnet).

## 🏆 Detalhes da Submissão (Requisitos do Desafio)

Todos os requisitos do desafio foram cumpridos e validados na **Devnet**:

1. **Program ID deployado na devnet:**
   `CUC3uYmZae1Gm2uhFNtAcfEKaarRuEDw5ynSBdGGv7uC`

2. **Link do Deploy (Solana Explorer):**
   [Ver Deploy no Explorer](https://explorer.solana.com/address/CUC3uYmZae1Gm2uhFNtAcfEKaarRuEDw5ynSBdGGv7uC?cluster=devnet)
   > Validação: Este link mostra que o programa foi alocado on-chain com sucesso e é um executável BPF válido.

3. **Link da Transação de Incremento (Solana Explorer):**
   [Ver Transação de Increment no Explorer](https://explorer.solana.com/tx/3Ru7sztQ5nxc1WDh9y4pkv1qKm5fPJjG9FfFXtJ2YVXJWJAKgqX3czHf81jjPs3zYFBRS6bjDYX65o8c8n75CTuW?cluster=devnet)
   > Validação: Na página desta transação, navegando na seção "Instruction Logs", você verá as mensagens de log (program logs) informando que o método `increment` foi chamado e o contador aumentou com sucesso. (Ex: `Program log: Counter incremented! Count: 1`)

---

## 📖 Detalhes do Contrato Inteligente (Smart Contract)

O contrato foi desenvolvido utilizando Anchor e está localizado em `programs/counter/src/lib.rs`. Ele possui a seguinte arquitetura:

### 1. Estado da Conta (`Counter`)
```rust
#[account]
pub struct Counter {
    pub count: u64,
    pub authority: Pubkey,
}
```
A conta on-chain armazena dois dados:
- `count`: Um número inteiro de 64 bits (unsigned) que guarda o valor atual do contador.
- `authority`: A chave pública (`Pubkey`) do dono da conta (quem pagou e inicializou o contador).

### 2. Instrução `initialize`
Cria a conta do contador e define seu estado inicial.
```rust
pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
    let counter_account = &mut ctx.accounts.counter;
    counter_account.count = 0; // Inicia em 0
    counter_account.authority = ctx.accounts.authority.key();
    msg!("Counter initialized! Count: {}", counter_account.count);
    Ok(())
}
```
- A macro `#[account(init, payer = authority, space = 8 + 8 + 32)]` na struct `Initialize` diz ao Anchor para pedir para o `System Program` criar a conta automaticamente, e cobra o aluguel (rent) da carteira assinante (`authority`). O espaço reservado é 48 bytes (8 do discriminador + 8 do `u64` + 32 da `Pubkey`).

### 3. Instrução `increment`
Pega o contador existente, lê o valor atual e adiciona +1 utilizando matemática segura para evitar estouro de limite (overflow).
```rust
pub fn increment(ctx: Context<Increment>) -> Result<()> {
    let counter_account = &mut ctx.accounts.counter;
    counter_account.count = counter_account
        .count
        .checked_add(1)
        .ok_or(ErrorCode::Overflow)?;
    msg!("Counter incremented! Count: {}", counter_account.count);
    Ok(())
}
```

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) v18+
- [Solana CLI](https://docs.solana.com/cli/install-solana-cli-tools)
- [Anchor CLI](https://www.anchor-lang.com/docs/installation) v0.31+

### Passos para Testar e Interagir

1. **Instalar Dependências**
   Abra o terminal na pasta `counter` e execute:
   ```bash
   npm install
   ```

2. **Rodar os Testes**
   O Anchor irá executar um ambiente local, testar a função `initialize` e validar a integridade através do `ts-mocha` de múltiplos incrementos seguidos (`tests/counter.ts`):
   ```bash
   anchor test
   ```
   > Os testes garantem o fluxo requisitado: de que a conta é inicializada em `0` e que os incrementos refletem corretamente no estado on-chain.

3. **Rodar o Script de Interação (interact.ts)**
   Para testar na prática a conexão e assinar transações na rede Devnet, criei um script de interação escrito em TypeScript que chama o contrato real já em produção na devnet.

   Execute o script usando o `ts-node`:
   ```bash
   npx ts-node interact.ts
   ```
   
   O que esse script faz:
   - Lê a sua chave local (`~/.config/solana/id.json`).
   - Gera um novo `Keypair` exclusivo para ser uma nova conta de Contador na Blockchain.
   - Pede para o programa `CUC3uYmZae...` inicializar esse contador (executa `initialize`).
   - Assina, envia a transação e aguarda a confirmação da Solana.
   - Mostra o valor de "Count = 0" no terminal.
   - Pede para o programa incrementar o contador (executa `increment`).
   - Ao final, ele imprime os links da interação no console e os salva em `interaction_result.json`.
