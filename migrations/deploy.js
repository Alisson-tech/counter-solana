// Anchor migration script
// Este arquivo é executado durante o `anchor migrate`
// Para este projeto simples, não há migrações necessárias.

const anchor = require("@coral-xyz/anchor");

module.exports = async function (provider) {
  anchor.setProvider(provider);
  console.log("Migration concluída. Nenhuma migração necessária para o counter.");
};
