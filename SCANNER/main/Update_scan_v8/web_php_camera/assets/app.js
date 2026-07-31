// ── Element refs ────────────────────────────────────────────────────────────
const video          = document.getElementById('video');
const preview        = document.getElementById('preview');
const statusEl       = document.getElementById('status');
const resultsEl      = document.getElementById('results');
const startBtn       = document.getElementById('startBtn');
const captureBtn     = document.getElementById('captureBtn');
const modeSelect     = document.getElementById('modeSelect');
const serverBadge    = document.getElementById('serverBadge');
const badgeText      = document.getElementById('badgeText');
const checkServerBtn = document.getElementById('checkServerBtn');
const execWarnEl     = document.getElementById('execWarn');
const timingEl       = document.getElementById('timingBadge');
const serverUrlRow   = document.getElementById('serverUrlRow');
const serverUrlInput = document.getElementById('serverUrlInput');

let stream = null;

// ── Helpers ────────────────────────────────────────────────────────────

function getServerUrl() {
  const raw = (serverUrlInput ? serverUrlInput.value : '').trim();
  return raw.replace(/\/$/, '') || 'http://127.0.0.1:5001';
}

function toggleUrlRow() {
  if (!serverUrlRow) return;
  serverUrlRow.style.display = modeSelect.value === 'api' ? 'flex' : 'none';
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const statusTextEl = document.getElementById('statusText') ?? statusEl;

function setStatus(text, color = '#93c5fd') {
  statusTextEl.textContent = text;
  statusTextEl.style.color = color;
}

function setServerBadge(state) {
  // state: 'unknown' | 'online' | 'offline' | 'checking'
  serverBadge.classList.remove('online', 'offline');
  if (state === 'online') {
    serverBadge.classList.add('online');
    badgeText.textContent = 'Server: Online ✓';
  } else if (state === 'offline') {
    serverBadge.classList.add('offline');
    badgeText.textContent = 'Server: Offline ✗';
  } else if (state === 'checking') {
    badgeText.textContent = 'Đang kiểm tra…';
  } else {
    badgeText.textContent = 'Chưa kiểm tra';
  }
  updateExecWarn();
}

function updateExecWarn() {
  const isExec     = modeSelect.value === 'exec';
  const isOnline   = serverBadge.classList.contains('online');
  if (execWarnEl) {
    execWarnEl.style.display = (isExec) ? 'flex' : 'none';
    if (isExec && isOnline) {
      execWarnEl.innerHTML = '⚠️ <strong>Chế độ exec rất chậm (20-30s)</strong> vì phải load model mỗi lần. '
        + 'Python Server đang Online – <button onclick="switchToApi()" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:3px 10px;cursor:pointer;font-weight:700">Chuyển sang API ngay</button>';
    } else if (isExec) {
      execWarnEl.innerHTML = '⚠️ Chế độ exec: mỗi lần chụp phải khởi động lại Python + load model (∼20-30s). Hãy chạy <code>python src/python_server.py</code> rồi chọn API Server.';
    }
  }
}

window.switchToApi = function() {
  modeSelect.value = 'api';
  updateExecWarn();
  checkServer();
};

function renderResults(payload, mode) {
  resultsEl.innerHTML = '';
  const modeTag = mode === 'api'
    ? '<span class="tag-api">[API Server]</span>'
    : '<span class="tag-exec">[exec]</span>';

  if (!payload || !payload.ok) {
    resultsEl.innerHTML = `<li>${modeTag} Không có kết quả hợp lệ</li>`;
    return;
  }
  if (!payload.predictions || payload.predictions.length === 0) {
    resultsEl.innerHTML = `<li>${modeTag} Không phát hiện được Phương tiện nào</li>`;
    return;
  }
  payload.predictions.forEach((item, index) => {
    const li = document.createElement('li');
    li.innerHTML = `${modeTag} ${index + 1}. plate=<strong>${item.plate_number}</strong> `
      + `conf=${Number(item.ocr_confidence).toFixed(2)} method=${item.method}`;
    resultsEl.appendChild(li);
  });
}

// ── Camera ───────────────────────────────────────────────────────────────────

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

// ── Check server status ───────────────────────────────────────────────────────

async function checkServer() {
  setServerBadge('checking');
  checkServerBtn.disabled = true;
  try {
    const url  = getServerUrl();
    const res  = await fetch(`api/server_status.php?url=${encodeURIComponent(url)}`);
    const data = await res.json();
    setServerBadge(data.running ? 'online' : 'offline');
    // Tự động chuyển sang API mode nếu server online
    if (data.running && modeSelect.value === 'exec') {
      modeSelect.value = 'api';
      toggleUrlRow();
      updateExecWarn();
    }
  } catch {
    setServerBadge('offline');
  } finally {
    checkServerBtn.disabled = false;
  }
}

// Tự động kiểm tra khi chọn chế độ API
modeSelect.addEventListener('change', () => {
  toggleUrlRow();
  if (modeSelect.value === 'api') {
    checkServer();
  } else {
    updateExecWarn();
  }
});

// ── Capture & Analyze ────────────────────────────────────────────────────────

async function captureAndAnalyze() {
  if (!stream) {
    setStatus('Chưa mở camera', '#f87171');
    return;
  }

  const ctx = preview.getContext('2d');
  const srcW = video.videoWidth  || 640;
  const srcH = video.videoHeight || 360;

  // Giới hạn độ rộng tối đa 800px để giảm payload gửi lên server
  const MAX_W = 800;
  const scale = srcW > MAX_W ? MAX_W / srcW : 1;
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);

  preview.width  = w;
  preview.height = h;
  ctx.drawImage(video, 0, 0, w, h);

  // Quality 0.80: ảnh vẫn rõ nhưng nhẹ hơn ~30-40% so với 0.92
  const dataUrl = preview.toDataURL('image/jpeg', 0.80);
  const mode    = modeSelect.value;

  const modeLabel = mode === 'api' ? `API (${getServerUrl()})` : 'exec trực tiếp';
  setStatus(`[${modeLabel}] Đang gửi backend phân tích…`, '#fbbf24');
  if (timingEl) timingEl.textContent = '';

  const t0 = performance.now();

  try {
    const response = await fetch('api/analyze.php', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        image_base64: dataUrl,
        mode,
        server_url: mode === 'api' ? getServerUrl() : undefined,
      }),
    });

    const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
    const payload = await response.json();

    if (timingEl) {
      timingEl.textContent = `⏱ ${elapsed}s`;
      timingEl.style.color = elapsed > 5 ? '#f87171' : elapsed > 2 ? '#fbbf24' : '#4ade80';
    }

    if (!response.ok || !payload.ok) {
      setStatus(`Phân tích thất bại: ${payload.error || response.statusText}`, '#f87171');
      renderResults(payload, mode);
      return;
    }

    setStatus(`[${modeLabel}] Xong. Số Phương tiện: ${payload.count}`, '#4ade80');
    renderResults(payload, mode);
  } catch (err) {
    const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
    if (timingEl) { timingEl.textContent = `⏱ ${elapsed}s`; timingEl.style.color = '#f87171'; }
    setStatus(`Lỗi kết nối API: ${err.message}`, '#f87171');
  }
}

// ── Event listeners ──────────────────────────────────────────────────────────

startBtn.addEventListener('click', startCamera);
captureBtn.addEventListener('click', captureAndAnalyze);
checkServerBtn.addEventListener('click', checkServer);

// Kiểm tra server ngay khi tải trang + hiển URL row nếu đang ở API mode
toggleUrlRow();
checkServer();
