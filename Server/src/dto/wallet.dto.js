const { asPlainObject, compact, asId, asIsoDate } = require("./dtoUtils");

const toWalletDto = (source) => {
  const wallet = asPlainObject(source);
  return compact({
    id: asId(wallet.ewalletId || wallet.id),
    balance: wallet.balance,
    status: wallet.status,
    lastTransactionAt: asIsoDate(wallet.lastTransactionDate || wallet.lastTransactionAt),
  });
};

module.exports = { toWalletDto };
