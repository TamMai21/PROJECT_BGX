const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");
const WebSocket = require("ws");
const { addLog } = require("../services/RFIDServices");
const redis = require("./connecRedis");

let wss = null;

let lastUID = "";
let lastMode = "";
let lastTime = 0;

const publishRfidData = async (rawData) => {
    try {
        const data = rawData.trim();
        if (!data) return;

        // Bỏ qua tin nhắn reset/bootloader của phần cứng thiết bị quét (ESP32/Arduino)
        const lowerData = data.toLowerCase();
        if (lowerData.includes("rst:") || lowerData.includes("boot:") || lowerData.includes("poweron") || lowerData.includes("reset")) {
            console.log("ℹ️ Bỏ qua thông điệp reset/bootloader thiết bị:", data);
            return;
        }

        let uid = "";
        let mode = "";

        if (data.includes("UID:") && data.includes("Mode:")) {
            // Định dạng legacy: "UID: 5D54C101, Mode: IN"
            const parts = data.split(",");
            uid = parts[0].split(":")[1] || "";
            mode = parts[1].split(":")[1] || "";
        } else if (data.includes(",")) {
            // Định dạng CSV mới: "5D54C101,IN"
            const parts = data.split(",");
            uid = parts[0] || "";
            mode = parts[1] || "";
        }

        uid = uid.replace(/[^a-zA-Z0-9]/g, '').trim().toUpperCase();
        mode = mode.replace(/[^a-zA-Z0-9]/g, '').trim().toUpperCase();

        if (!uid || !mode) return;

        // Đảm bảo Mode bắt buộc phải là IN hoặc OUT
        if (mode !== "IN" && mode !== "OUT") {
            return;
        }

        // Bỏ qua nếu UID không hợp lệ (chuẩn mã thẻ RFID tối thiểu 8 ký tự HEX, hoặc chứa chuỗi rác)
        const minUidLength = Number(process.env.RFID_MIN_UID_LENGTH || 8);
        if (uid.length < minUidLength || uid.length > 20 || uid.includes("POWERONRESET") || uid.includes("BOOT")) {
            return;
        }

        // Anti-spam debounce: cùng 1 thẻ + chế độ trong vòng 2 giây sẽ bỏ qua
        const now = Date.now();
        if (uid === lastUID && mode === lastMode && (now - lastTime < 2000)) {
            return;
        }

        lastUID = uid;
        lastMode = mode;
        lastTime = now;

        console.log(`[RFID Read] Card UID: ${uid} | Mode: ${mode}`);

        addLog(uid, mode);

        if (!wss) return;
        wss.clients.forEach(async (client) => {
            if (client.readyState === WebSocket.OPEN) {
                try {
                    const clientIp = client._socket.remoteAddress;
                    const key = `rfid:${clientIp}`;
                    if (redis && typeof redis.set === 'function') {
                        await redis.set(key, JSON.stringify({ uid, mode }), 'EX', 30);
                    }
                } catch (rErr) {
                    console.warn("⚠️ Không lưu được vào Redis tạm:", rErr.message);
                }
                client.send(JSON.stringify({ uid, mode }));
            }
        });
    } catch (err) {
        console.error("Lỗi phân tích RFID:", err.message);
    }
};

const startRfidSocket = (httpServer) => {
    if (wss) return wss;

    wss = new WebSocket.Server({ server: httpServer, path: "/rfid" });

    const serialEnabled = process.env.RFID_SERIAL_ENABLED !== "false";
    if (serialEnabled) {
        const serialPath = process.env.RFID_SERIAL_PORT || "COM13";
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
            console.error("Cannot initialize RFID reader:", error.message);
        }
    } else {
        console.log("RFID serial reader is disabled; HTTP API remains available.");
    }

    return wss;
};

module.exports = { startRfidSocket, publishRfidData };
