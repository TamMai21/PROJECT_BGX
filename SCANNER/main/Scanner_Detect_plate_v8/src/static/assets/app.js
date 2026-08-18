// app.js – Render static frontend
// Gọi thẳng FastAPI: POST /analyze, GET /health (không qua PHP)

// ── Element refs ─────────────────────────────────────────────────────────────
const video          = document.getElementById('video');
const preview        = document.getElementById('preview');
const statusEl       = document.getElementById('status');
const statusTextEl   = document.getElementById('statusText');
const resultsEl      = document.getElementById('results');
const startBtn       = document.getElementById('startBtn');
const captureBtn     = document.getElementById('captureBtn');
const serverBadge    = document.getElementById('serverBadge');
const badgeText      = document.getElementById('badgeText');
const checkServerBtn = document.getElementById('checkServerBtn');
const timingEl       = document.getElementById('timingBadge');
const slowWarnEl     = document.getElementById('slowWarn');

let stream = null;

// ── Helpers ───────────────────────────────────────────────────────────────────

function setStatus(text, color = '#93c5fd') {
  if (statusTextEl) { statusTextEl.textContent = text; statusTextEl.style.color = color; }
}

function setServerBadge(state) {
  serverBadge.classList.remove('online', 'offline');
  if (state === 'online') {
    serverBadge.classList.add('online');
    badgeText.textContent = 'Server: Online ✓';
    slowWarnEl.style.display = 'none';
  } else if (state === 'offline') {
    serverBadge.classList.add('offline');
    badgeText.textContent = 'Server: Offline ✗';
  } else if (state === 'checking') {
    badgeText.textContent = 'Đang kết nối…';
  } else {
    badgeText.textContent = 'Chưa kiểm tra';
  }
}

function renderResults(payload) {
  resultsEl.innerHTML = '';
  if (!payload || !payload.ok) {
    resultsEl.innerHTML = '<li>Không có kết quả hợp lệ</li>';
    return;
  }
  if (!payload.predictions || payload.predictions.length === 0) {
    resultsEl.innerHTML = '<li>Không phát hiện được VĐV nào</li>';
    return;
  }
  payload.predictions.forEach((item, index) => {
    const li = document.createElement('li');
    li.innerHTML = `${index + 1}. bib=<strong>${item.bib_number}</strong> `
      + `conf=${Number(item.ocr_confidence).toFixed(2)} method=${item.method}`;
    resultsEl.appendChild(li);
  });
}

// ── Camera ────────────────────────────────────────────────────────────────────

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'environment' },
      audio: false,
    });
    video.srcObject = stream;
    captureBtn.disabled = false;
    setStatus('Camera đã sẵn sàng', '#4ade80');
  } catch (err) {
    setStatus(`Không mở được camera: ${err.message}`, '#f87171');
  }
}

// ── Server health check ───────────────────────────────────────────────────────

async function checkServer() {
  setServerBadge('checking');
  checkServerBtn.disabled = true;
  try {
    const res  = await fetch('/health', { signal: AbortSignal.timeout(5000) });
    const data = await res.json();
    setServerBadge(data.status === 'ok' ? 'online' : 'offline');
  } catch {
    setServerBadge('offline');
  } finally {
    checkServerBtn.disabled = false;
  }
}

// ── Capture & Analyze ─────────────────────────────────────────────────────────

async function captureAndAnalyze() {
  if (!stream) { setStatus('Chưa mở camera', '#f87171'); return; }

  const ctx  = preview.getContext('2d');
  const srcW = video.videoWidth  || 640;
  const srcH = video.videoHeight || 360;

  // Resize về tối đa 800px để giảm payload
  const MAX_W = 800;
  const scale = srcW > MAX_W ? MAX_W / srcW : 1;
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);

  preview.width  = w;
  preview.height = h;
  ctx.drawImage(video, 0, 0, w, h);

  const dataUrl = preview.toDataURL('image/jpeg', 0.80);
  setStatus('Đang gửi phân tích…', '#fbbf24');
  if (timingEl) timingEl.textContent = '';

  // Hiện slow-warn sau 3s để báo người dùng có thể chờ lâu
  const slowTimer = setTimeout(() => {
    if (slowWarnEl) slowWarnEl.style.display = 'block';
  }, 3000);

  const t0 = performance.now();

  try {
    const response = await fetch('/analyze', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ image_base64: dataUrl, fast_mode: true }),
    });

    clearTimeout(slowTimer);
    if (slowWarnEl) slowWarnEl.style.display = 'none';

    const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
    const payload = await response.json();

    if (timingEl) {
      timingEl.textContent = `⏱ ${elapsed}s`;
      timingEl.style.color = elapsed > 10 ? '#f87171' : elapsed > 4 ? '#fbbf24' : '#4ade80';
    }

    if (!response.ok || !payload.ok) {
      setStatus(`Phân tích thất bại: ${payload.error || response.statusText}`, '#f87171');
      renderResults(payload);
      return;
    }

    setStatus(`Xong. Số VĐV: ${payload.count}`, '#4ade80');
    renderResults(payload);
  } catch (err) {
    clearTimeout(slowTimer);
    if (slowWarnEl) slowWarnEl.style.display = 'none';
    const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
    if (timingEl) { timingEl.textContent = `⏱ ${elapsed}s`; timingEl.style.color = '#f87171'; }
    setStatus(`Lỗi: ${err.message}`, '#f87171');
  }
}

// ── Event listeners ───────────────────────────────────────────────────────────

startBtn.addEventListener('click', startCamera);
captureBtn.addEventListener('click', captureAndAnalyze);
checkServerBtn.addEventListener('click', checkServer);

// Kiểm tra server ngay khi tải trang
checkServer();
