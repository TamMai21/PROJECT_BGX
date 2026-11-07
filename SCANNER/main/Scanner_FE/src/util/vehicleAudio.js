/**
 * Module phát âm thanh cảnh báo (MP3 Alert) từ thư mục Scanner_FE/public/sounds/
 * 1. success.mp3: Toast xanh (Hội viên / Vé tháng vào-ra thành công)
 * 2. warning.mp3: Toast vàng (Khách vãng lai / cần thu phí)
 * 3. error.mp3:   Toast đỏ (Lỗi / Biển số không hợp lệ / Thất bại)
 */

let currentAudio = null;

export const playGateAlert = (type = 'success') => {
  if (typeof window === "undefined") return;

  const validTypes = ['success', 'warning', 'error'];
  const soundName = validTypes.includes(type) ? type : (type.includes('warn') || type.includes('vãng lai') ? 'warning' : 'error');

  // Dừng âm thanh trước nếu đang phát
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch (e) {}
    currentAudio = null;
  }

  // Hủy toàn bộ SpeechSynthesis nếu có
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
  }

  try {
    const publicUrl = process.env.PUBLIC_URL || '';
    const audio = new Audio(`${publicUrl}/sounds/${soundName}.mp3`);
    currentAudio = audio;
    audio.play().catch((err) => {
      console.warn(`Could not play ${soundName}.mp3:`, err);
    });
  } catch (err) {
    console.warn("Audio play error:", err);
  }
};

/**
 * Tương thích với các lời gọi announceVehicleStatus cũ
 */
export const announceVehicleStatus = (typeOrMsg) => {
  const text = String(typeOrMsg || '').toLowerCase();

  // Khách vãng lai / Thu phí -> phát warning
  if (text === 'warning' || text.includes('vãng lai') || text.includes('thu phí') || text.includes('thu tiền')) {
    playGateAlert('warning');
  } 
  // Thành công -> phát success
  else if (text === 'success' || text.includes('thành công')) {
    playGateAlert('success');
  } 
  // Còn lại lỗi / thất bại -> phát error
  else {
    playGateAlert('error');
  }
};
