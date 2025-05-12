const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");
const WebSocket = require("ws");
const { addLog } = require("../services/RFIDServices");

// Kết nối cổng COM
const port = new SerialPort({ path: "COM5", baudRate: 115200 });
const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

// WebSocket server
const wss = new WebSocket.Server({ port: 8384 });
console.log("WebSocket server is running on ws://localhost:8384");

// Lắng nghe dữ liệu từ RFID
parser.on("data", (data) => {
    try {
        data = data.trim();
        console.log("Data received:", data);

        const parts = data.split(", ");
        const uid = parts[0].split(": ")[1];
        const mode = parts[1].split(": ")[1];

        // Lưu log
        addLog(uid, mode);

        // Gửi tới client
        wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({ uid, mode }));
            }
        });
    } catch (err) {
        console.error("Lỗi phân tích RFID:", err.message);
    }
});
