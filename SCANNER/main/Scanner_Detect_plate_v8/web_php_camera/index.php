<?php
declare(strict_types=1);
?>
<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>License Plate Camera Gateway</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, sans-serif;
      margin: 0;
      background: #0f172a;
      color: #e2e8f0;
    }
    .wrap { max-width: 1020px; margin: 0 auto; padding: 20px; }

    /* ── cards ───────────────────────────────────────────────── */
    .card {
      background: #111827;
      border: 1px solid #1e293b;
      border-radius: 14px;
      padding: 18px 20px;
      margin-bottom: 16px;
      box-shadow: 0 4px 24px rgba(0,0,0,.4);
    }
    h1 { margin: 0 0 6px; font-size: 22px; letter-spacing: -.3px; }
    h2 { margin: 0 0 10px; font-size: 17px; color: #94a3b8; }
    .muted { color: #64748b; font-size: 13px; margin: 0 0 14px; }

    /* ── mode selector ───────────────────────────────────────── */
    .mode-bar {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 14px;
      padding: 12px 14px;
      background: #0f172a;
      border: 1px solid #1e3a5f;
      border-radius: 10px;
    }
    .mode-bar label {
      font-size: 13px;
      font-weight: 600;
      color: #93c5fd;
      white-space: nowrap;
    }
    #modeSelect {
      flex: 1;
      min-width: 180px;
      padding: 7px 12px;
      background: #1e293b;
      color: #e2e8f0;
      border: 1px solid #334155;
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;
      appearance: none;
      -webkit-appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='%2393c5fd'%3E%3Cpath d='M0 0l6 8 6-8z'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 10px center;
      padding-right: 30px;
    }
    #modeSelect:focus { outline: none; border-color: #3b82f6; }

    /* ── server status badge ─────────────────────────────────── */
    #serverBadge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: #1e293b;
      border: 1px solid #334155;
      color: #94a3b8;
      cursor: default;
      user-select: none;
      transition: all .3s;
    }
    #serverBadge .dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      background: #475569;
      flex-shrink: 0;
      transition: background .3s;
    }
    #serverBadge.online  { border-color: #16a34a; color: #4ade80; }
    #serverBadge.online  .dot { background: #22c55e; box-shadow: 0 0 6px #22c55e; }
    #serverBadge.offline { border-color: #dc2626; color: #f87171; }
    #serverBadge.offline .dot { background: #ef4444; }

    #checkServerBtn {
      font-size: 12px;
      padding: 5px 10px;
      background: #1e3a5f;
      color: #93c5fd;
      border: 1px solid #2563eb;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
    }
    #checkServerBtn:hover { background: #1d4ed8; color: #fff; }

    /* ── server URL input ────────────────────────────────── */
    #serverUrlRow {
      display: none;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
      flex-wrap: wrap;
    }
    #serverUrlRow label {
      font-size: 12px;
      color: #64748b;
      white-space: nowrap;
    }
    #serverUrlInput {
      flex: 1;
      min-width: 240px;
      padding: 6px 10px;
      background: #0f172a;
      color: #e2e8f0;
      border: 1px solid #334155;
      border-radius: 7px;
      font-size: 12px;
      font-family: monospace;
    }
    #serverUrlInput:focus { outline: none; border-color: #3b82f6; }
    #serverUrlInput.error { border-color: #ef4444; }

    /* ── video / canvas ──────────────────────────────────────── */
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    video, canvas {
      width: 100%;
      border-radius: 10px;
      border: 1px solid #334155;
      background: #020617;
    }

    /* ── controls ────────────────────────────────────────────── */
    .controls { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
    button {
      background: #22c55e;
      border: none;
      color: #052e16;
      font-weight: 700;
      padding: 10px 16px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      transition: opacity .2s, transform .1s;
    }
    button:active { transform: scale(.97); }
    button.secondary { background: #38bdf8; color: #082f49; }
    button:disabled { opacity: .45; cursor: default; pointer-events: none; }

    .status {
      margin-top: 10px;
      color: #93c5fd;
      min-height: 20px;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    #timingBadge {
      font-weight: 700;
      font-size: 13px;
      letter-spacing: .3px;
    }

    /* ── exec warning ─────────────────────────────────── */
    #execWarn {
      display: none;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 8px;
      padding: 10px 14px;
      background: rgba(234,179,8,.08);
      border: 1px solid rgba(234,179,8,.4);
      border-radius: 9px;
      font-size: 13px;
      color: #fde047;
    }
    #execWarn code {
      background: #1e293b;
      padding: 1px 6px;
      border-radius: 5px;
      font-size: 12px;
      color: #93c5fd;
    }

    /* ── results ─────────────────────────────────────────────── */
    ul { margin: 8px 0 0; padding-left: 18px; }
    li { margin-bottom: 6px; font-size: 14px; }
    .tag-exec { color: #fbbf24; font-size: 11px; font-weight: 700; }
    .tag-api  { color: #34d399; font-size: 11px; font-weight: 700; }

    @media (max-width: 680px) { .row { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>Camera → PHP → Python</h1>
      <p class="muted">Mở camera, chụp frame, gửi về API PHP – chọn chế độ xử lý bên dưới.</p>

      <!-- ── Chọn chế độ gửi ────────────────────────────── -->
      <div class="mode-bar">
        <label for="modeSelect">⚙ Chế độ gửi:</label>
        <select id="modeSelect">
          <option value="exec">🖥 Trực tiếp (exec) – gọi Python script</option>
          <option value="api">🌐 Python API Server – gửi HTTP request</option>
        </select>

        <span id="serverBadge">
          <span class="dot"></span>
          <span id="badgeText">Chưa kiểm tra</span>
        </span>
        <button id="checkServerBtn" type="button">🔄 Kiểm tra server</button>
      </div>

      <!-- ── URL input (hiện khi chọn API mode) ────────────────── -->
      <div id="serverUrlRow">
        <label for="serverUrlInput">🔗 URL server:</label>
        <input id="serverUrlInput" type="url"
          value="http://127.0.0.1:5001"
          placeholder="https://bib-realtime-api.onrender.com" />
      </div>

      <!-- ── Camera / Preview ───────────────────────────── -->
      <div class="row">
        <div><video id="video" autoplay playsinline muted></video></div>
        <div><canvas id="preview" width="640" height="360"></canvas></div>
      </div>

      <div class="controls">
        <button id="startBtn">📷 Mở camera</button>
        <button id="captureBtn" class="secondary" disabled>🔍 Chụp + Phân tích</button>
      </div>

      <div id="execWarn"></div>

      <div class="status" id="status">
        <span id="statusText"></span>
        <span id="timingBadge"></span>
      </div>
    </div>

    <div class="card">
      <h2>Kết quả biển số xe</h2>
      <ul id="results"></ul>
    </div>
  </div>

  <script src="assets/app.js"></script>
</body>
</html>
