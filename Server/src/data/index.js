const store = String(process.env.DATA_STORE || "mongodb").toLowerCase();

module.exports = store === "mongodb"
  ? require("./mongoLegacyAdapter")
  : require("../models");
