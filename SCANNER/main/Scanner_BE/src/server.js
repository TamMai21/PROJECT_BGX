require('dotenv').config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT || 8386);

//connect redis
require("./config/connecRedis");

require("./config/configUpload");

// Middlewares
app.use(cors({
  origin: (process.env.SCANNER_CLIENT_URL || 'http://localhost:3002').split(',').map(value => value.trim()),
  credentials: true                  // Cho phép gửi cookie, header Authorization
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Router
const apiRouter = require("./controller/apiController");
app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));
app.use("/scanner-api", apiRouter);

// RFID WebSocket shares port 8386 with the HTTP API at /rfid.
// The serial connection is optional so the HTTP API can still run without a reader.
require("./config/sockerConfig").startRfidSocket(server);

server.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
  console.log(`RFID WebSocket is running at ws://localhost:${PORT}/rfid`);
});

const ALT_PORT = PORT === 8386 ? 9386 : 8386;
try {
  http.createServer(app).listen(ALT_PORT, () => {
    console.log(`Scanner API is also accessible at http://localhost:${ALT_PORT}`);
  }).on('error', () => {});
} catch (e) {}
