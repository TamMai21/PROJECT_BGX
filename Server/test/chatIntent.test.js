const test = require("node:test");
const assert = require("node:assert/strict");
const {
  detectIntent,
  contextualIntent,
  detectSupportCategory,
  sanitizeModelAnswer,
} = require("../src/services/chatIntent");

test("detects Vietnamese parking intents with and without accents", () => {
  assert.equal(detectIntent("Số dư ví của tôi"), "wallet");
  assert.equal(detectIntent("Tôi còn bao nhiêu tiền"), "wallet");
  assert.equal(detectIntent("Trong ví còn tiền không?"), "wallet");
  assert.equal(detectIntent("bai nao con cho"), "parking_lots");
  assert.equal(detectIntent("Xe của tôi đang ở đâu?"), "vehicles");
  assert.equal(detectIntent("Xe tôi ở đâu"), "vehicles");
  assert.equal(detectIntent("Tôi có dùng gói nào không"), "membership");
  assert.equal(detectIntent("Tôi đang dùng gói gì?"), "membership");
  assert.equal(detectIntent("lịch sử gửi xe gần đây"), "parking_history");
});

test("removes or rejects model reasoning traces", () => {
  assert.equal(sanitizeModelAnswer("<think>internal reasoning</think>Số dư cần được lấy từ hệ thống."), "Số dư cần được lấy từ hệ thống.");
  assert.equal(sanitizeModelAnswer("Okay, let me try to figure this out. The user asks about balance."), "");
  assert.equal(sanitizeModelAnswer("<think>unfinished reasoning"), "");
});

test("uses previous conversation for a referential follow-up", () => {
  const history = [
    { role: "user", content: "Xe của tôi đang ở đâu?" },
    { role: "assistant", content: "Xe đang ở bãi M001." },
    { role: "user", content: "Cho tôi xem chi tiết nó" },
  ];
  assert.equal(contextualIntent("Cho tôi xem chi tiết nó", history), "vehicles");
  assert.equal(contextualIntent("Cho tôi xem chi tiết nó", history.slice(0, -1)), "vehicles");
});

test("classifies support ticket categories", () => {
  assert.equal(detectSupportCategory("Camera đọc sai biển số"), "PLATE_RECOGNITION");
  assert.equal(detectSupportCategory("Tôi bị trừ tiền sai"), "EWALLET");
  assert.equal(detectSupportCategory("Tôi mất thẻ RFID"), "RFID");
});
