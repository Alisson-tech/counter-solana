use anchor_lang::prelude::*;

declare_id!("CUC3uYmZae1Gm2uhFNtAcfEKaarRuEDw5ynSBdGGv7uC");

#[program]
pub mod counter {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let counter_account = &mut ctx.accounts.counter;
        counter_account.count = 0;
        counter_account.authority = ctx.accounts.authority.key();
        msg!("Counter initialized! Count: {}", counter_account.count);
        Ok(())
    }

    pub fn increment(ctx: Context<Increment>) -> Result<()> {
        let counter_account = &mut ctx.accounts.counter;
        counter_account.count = counter_account
            .count
            .checked_add(1)
            .ok_or(ErrorCode::Overflow)?;
        msg!("Counter incremented! Count: {}", counter_account.count);
        Ok(())
    }
}

// ──────────────────────────────────────────────────────
// Contextos de instruções
// ──────────────────────────────────────────────────────

#[derive(Accounts)]
pub struct Initialize<'info> {
    /// A conta do contador a ser criada.
    /// `init` = Anchor cria e paga rent automaticamente.
    /// `space = 8 (discriminator) + 8 (count u64) + 32 (authority pubkey)`
    #[account(
        init,
        payer = authority,
        space = 8 + 8 + 32
    )]
    pub counter: Account<'info, Counter>,

    /// Quem paga pela criação da conta (precisa assinar).
    #[account(mut)]
    pub authority: Signer<'info>,

    /// Programa de sistema da Solana (necessário para criar contas).
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Increment<'info> {
    /// A conta do contador existente (mutável para atualizar o valor).
    #[account(mut)]
    pub counter: Account<'info, Counter>,

    /// Quem chama o increment (deve ser a authority original).
    pub authority: Signer<'info>,
}

// ──────────────────────────────────────────────────────
// Estrutura da conta on-chain
// ──────────────────────────────────────────────────────

#[account]
pub struct Counter {
    pub count: u64,
    pub authority: Pubkey,
}

// ──────────────────────────────────────────────────────
// Erros customizados
// ──────────────────────────────────────────────────────

#[error_code]
pub enum ErrorCode {
    #[msg("Overflow ao incrementar o contador")]
    Overflow,
}
