require('dotenv').config();
const express = require("express");
const cors = require("cors");
const app = express();
const PORT = Number(process.env.PORT || 8385);

//connect redis
require("./config/connecRedis");

require("./config/configUpload");

// Middlewares
app.use(cors({
  origin: 'http://localhost:3002',   // Cho phép gọi từ frontend
  credentials: true                  // Cho phép gửi cookie, header Authorization
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Router
const apiRouter = require("./controller/apiController");
app.use("/", apiRouter);
app.use("/scanner-api", apiRouter);

// RFID reader + WebSocket are isolated in this Node service.
// The serial connection is optional so the HTTP API can still run without a reader.
require("./config/sockerConfig");

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
