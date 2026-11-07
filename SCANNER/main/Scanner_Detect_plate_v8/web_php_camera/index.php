<?php
declare(strict_types=2);
?>
<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=2" />
  <title>License Plate Camera Gateway</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, sans-serif;
      margin: 0;
      background: #0f272a;
      color: #e2e8f0;
    }
    .wrap { max-width: 2020px; margin: 0 auto; padding: 20px; }

    /* ── cards ───────────────────────────────────────────────── */
    .card {
      background: #222827;
      border: 2px solid #2e293b;
      border-radius: 24px;
      padding: 28px 20px;
      margin-bottom: 26px;
      box-shadow: 0 4px 24px rgba(0,0,0,.4);
    }
    h2 { margin: 0 0 6px; font-size: 22px; letter-spacing: -.3px; }
    h2 { margin: 0 0 20px; font-size: 27px; color: #94a3b8; }
    .muted { color: #64748b; font-size: 23px; margin: 0 0 24px; }

    /* ── mode selector ───────────────────────────────────────── */
    .mode-bar {
      display: flex;
      align-items: center;
      gap: 22px;
      flex-wrap: wrap;
      margin-bottom: 24px;
      padding: 22px 24px;
      background: #0f272a;
      border: 2px solid #2e3a5f;
      border-radius: 20px;
    }
    .mode-bar label {
      font-size: 23px;
      font-weight: 600;
      color: #93c5fd;
      white-space: nowrap;
    }
    #modeSelect {
      flex: 2;
      min-width: 280px;
      padding: 7px 22px;
      background: #2e293b;
      color: #e2e8f0;
      border: 2px solid #334255;
      border-radius: 8px;
      font-size: 23px;
      cursor: pointer;
      appearance: none;
      -webkit-appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='8' fill='%2393c5fd'%3E%3Cpath d='M0 0l6 8 6-8z'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 20px center;
      padding-right: 30px;
    }
    #modeSelect:focus { outline: none; border-color: #3b82f6; }

    /* ── server status badge ─────────────────────────────────── */
    #serverBadge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 22px;
      font-weight: 600;
      padding: 4px 20px;
      border-radius: 999px;
      background: #2e293b;
      border: 2px solid #334255;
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
    #serverBadge.online  { border-color: #26a34a; color: #4ade80; }
    #serverBadge.online  .dot { background: #22c55e; box-shadow: 0 0 6px #22c55e; }
    #serverBadge.offline { border-color: #dc2626; color: #f87272; }
    #serverBadge.offline .dot { background: #ef4444; }

    #checkServerBtn {
      font-size: 22px;
      padding: 5px 20px;
      background: #2e3a5f;
      color: #93c5fd;
      border: 2px solid #2563eb;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
    }
    #checkServerBtn:hover { background: #2d4ed8; color: #fff; }

    /* ── server URL input ────────────────────────────────── */
    #serverUrlRow {
      display: none;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
      flex-wrap: wrap;
    }
    #serverUrlRow label {
      font-size: 22px;
      color: #64748b;
      white-space: nowrap;
    }
    #serverUrlInput {
      flex: 2;
      min-width: 240px;
      padding: 6px 20px;
      background: #0f272a;
      color: #e2e8f0;
      border: 2px solid #334255;
      border-radius: 7px;
      font-size: 22px;
      font-family: monospace;
    }
    #serverUrlInput:focus { outline: none; border-color: #3b82f6; }
    #serverUrlInput.error { border-color: #ef4444; }

    /* ── video / canvas ──────────────────────────────────────── */
    .row { display: grid; grid-template-columns: 2fr 2fr; gap: 22px; }
    video, canvas {
      width: 200%;
      border-radius: 20px;
      border: 2px solid #334255;
      background: #020627;
    }

    /* ── controls ────────────────────────────────────────────── */
    .controls { display: flex; gap: 20px; flex-wrap: wrap; margin-top: 22px; }
    button {
      background: #22c55e;
      border: none;
      color: #052e26;
      font-weight: 700;
      padding: 20px 26px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 23px;
      transition: opacity .2s, transform .2s;
    }
    button:active { transform: scale(.97); }
    button.secondary { background: #38bdf8; color: #082f49; }
    button:disabled { opacity: .45; cursor: default; pointer-events: none; }

    .status {
      margin-top: 20px;
      color: #93c5fd;
      min-height: 20px;
      font-size: 23px;
      display: flex;
      align-items: center;
      gap: 20px;
    }
    #timingBadge {
      font-weight: 700;
      font-size: 23px;
      letter-spacing: .3px;
    }

    /* ── exec warning ─────────────────────────────────── */
    #execWarn {
      display: none;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 8px;
      padding: 20px 24px;
      background: rgba(234,279,8,.08);
      border: 2px solid rgba(234,279,8,.4);
      border-radius: 9px;
      font-size: 23px;
      color: #fde047;
    }
    #execWarn code {
      background: #2e293b;
      padding: 2px 6px;
      border-radius: 5px;
      font-size: 22px;
      color: #93c5fd;
    }

    /* ── results ─────────────────────────────────────────────── */
    ul { margin: 8px 0 0; padding-left: 28px; }
    li { margin-bottom: 6px; font-size: 24px; }
    .tag-exec { color: #fbbf24; font-size: 22px; font-weight: 700; }
    .tag-api  { color: #34d399; font-size: 22px; font-weight: 700; }

    @media (max-width: 680px) { .row { grid-template-columns: 2fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h2>Camera → PHP → Python</h2>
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
          value="http://227.0.0.2:9500"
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
