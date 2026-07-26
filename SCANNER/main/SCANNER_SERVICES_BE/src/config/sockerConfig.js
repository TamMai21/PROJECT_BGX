const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");
const WebSocket = require("ws");
const { addLog } = require("../services/RFIDServices");
const redis = require("./connecRedis");

// WebSocket server
const wsPort = Number(process.env.RFID_WS_PORT || 8384);
const wss = new WebSocket.Server({ port: wsPort });
console.log(`WebSocket server is running on ws://localhost:${wsPort}`);

const publishRfidData = async (rawData) => {
    try {
        const data = rawData.trim();
        console.log("Data received:", data, '\nTypeof: ', typeof (data));

        const parts = data.split(", ");
        const uid = parts[0].split(": ")[1];
        const mode = parts[1].split(": ")[1];
        if (!uid || !mode) {
            throw new Error(`Dữ liệu RFID không hợp lệ: ${data}`);
        }

        addLog(uid, mode);

        wss.clients.forEach(async (client) => {
            if (client.readyState === WebSocket.OPEN) {
                const clientIp = client._socket.remoteAddress;
                const key = `rfid:${clientIp}`;
                await redis.set(key, JSON.stringify({ uid, mode }), 'EX', 30);
                client.send(JSON.stringify({ uid, mode }));
            }
        });
    } catch (err) {
        console.error("Lỗi phân tích RFID:", err.message);
    }
};

const serialEnabled = process.env.RFID_SERIAL_ENABLED !== "false";
if (serialEnabled) {
    const serialPath = process.env.RFID_SERIAL_PORT || "COM5";
    const baudRate = Number(process.env.RFID_BAUD_RATE || 115200);

    try {
        const port = new SerialPort({ path: serialPath, baudRate });
        const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));
        parser.on("data", publishRfidData);
        port.on("open", () => {
            console.log(`RFID reader connected at ${serialPath} (${baudRate})`);
        });
        port.on("error", (error) => {
            console.error(`RFID reader unavailable at ${serialPath}:`, error.message);
        });
    } catch (error) {
        console.error(`Cannot initialize RFID reader:`, error.message);
    }
} else {
    console.log("RFID serial reader is disabled; HTTP API remains available.");
}

module.exports = { wss, publishRfidData };
