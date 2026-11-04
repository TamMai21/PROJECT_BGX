const normalizeText = (value = "") => value
  .toString()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/g, "d")
  .replace(/Đ/g, "D")
  .toLowerCase()
  .trim();

const detectIntent = (message) => {
  const text = normalizeText(message);

  if (/tao (phieu|yeu cau)|bao (loi|su co)|can ho tro|gui ho tro/.test(text)) return "support_request";
  if (/giao dich|nap tien|chuyen tien|bi tru|tru tien/.test(text)) return "transactions";
  if (/so du|vi dien tu|vi cua toi|tai khoan vi|con bao nhieu tien|co bao nhieu tien|con tien khong|tien trong vi|kiem tra (so du|vi)/.test(text)) return "wallet";
  if (/lich su|vao ra|gui xe gan day|luot gui/.test(text)) return "parking_history";
  if (/goi thanh vien|goi gui xe|goi do xe|membership|dang dung goi|dung goi nao|co dung goi|co goi nao|goi hien tai|goi nao khong/.test(text)) return "membership";
  if (/bai xe|cho trong|con cho|suc chua|dau xe o dau/.test(text)) return "parking_lots";
  if (/bien so|phuong tien|xe cua toi|xe toi|xe dang|dang ky xe/.test(text)) return "vehicles";
  if (/the rfid|ma rfid|thong tin rfid|rfid cua toi|ma the xe|the xe cua toi|the giu xe/.test(text)) return "rfid_info";
  if (/mat the|rfid|camera|nhan dien|quet the|scanner/.test(text)) return "incident_help";
  if (/xin chao|chao ban|hello|\bhi\b/.test(text)) return "greeting";
  return "general_help";
};

const contextualIntent = (message, history = []) => {
  const directIntent = detectIntent(message);
  if (directIntent !== "general_help") return directIntent;

  const text = normalizeText(message);
  const hasReference = /\b(no|cai do|muc do|lan do|luc do|chi tiet|them nua|gan nhat)\b/.test(text);
  if (!hasReference) return directIntent;

  const safeHistory = Array.isArray(history) ? history : [];
  const lastContent = safeHistory[safeHistory.length - 1]?.content;
  const excludesCurrentMessage = typeof lastContent === "string" && normalizeText(lastContent) === text;
  const previousMessages = [...(excludesCurrentMessage ? safeHistory.slice(0, -1) : safeHistory)].reverse();
  for (const item of previousMessages) {
    if (typeof item?.content !== "string") continue;
    const inferred = detectIntent(item.content);
    if (!["general_help", "greeting", "incident_help", "support_request"].includes(inferred)) return inferred;
  }
  return directIntent;
};

const detectSupportCategory = (message) => {
  const text = normalizeText(message);
  if (/mat the|rfid|quet the/.test(text)) return "RFID";
  if (/bien so|camera|nhan dien|scanner/.test(text)) return "PLATE_RECOGNITION";
  if (/vi|giao dich|tru tien|nap tien|chuyen tien/.test(text)) return "EWALLET";
  if (/lich su|vao ra/.test(text)) return "PARKING_HISTORY";
  if (/phuong tien|dang ky xe/.test(text)) return "VEHICLE";
  return "OTHER";
};

const sanitizeModelAnswer = (value = "") => {
  let answer = typeof value === "string" ? value.trim() : "";
  if (!answer) return "";

  answer = answer.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  answer = answer.replace(/^[\s\S]*?<\/think>/i, "").trim();
  if (/<think>/i.test(answer)) return "";

  const leaksReasoning = /^(okay[,. ]|alright[,. ]|hmm[,. ]|let me\b|we need\b|the user\b|i need to\b|chung ta can\b|toi can (xac dinh|suy nghi|phan tich)\b)/i;
  return leaksReasoning.test(normalizeText(answer)) ? "" : answer;
};

module.exports = {
  normalizeText,
  detectIntent,
  contextualIntent,
  detectSupportCategory,
  sanitizeModelAnswer,
};
