<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$config = require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
if ($raw === false || $raw === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Empty payload']);
    exit;
}

$body = json_decode($raw, true);
if (!is_array($body) || !isset($body['image_base64'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'image_base64 is required']);
    exit;
}

// -----------------------------------------------------------------------
// Xác định chế độ: "exec" (trực tiếp) hoặc "api" (Python server)
// Ưu tiên giá trị gửi từ request, fallback về config
// -----------------------------------------------------------------------
$mode = isset($body['mode']) && in_array($body['mode'], ['exec', 'api'], true)
    ? $body['mode']
    : (string) ($config['default_mode'] ?? 'exec');

// URL server: ưu tiên từ request (user nhập), fallback về config
$serverUrl = isset($body['server_url']) && $body['server_url'] !== ''
    ? rtrim((string) $body['server_url'], '/')
    : rtrim((string) $config['python_server_url'], '/');


$imageBase64 = (string) $body['image_base64'];
if (str_starts_with($imageBase64, 'data:image')) {
    $parts = explode(',', $imageBase64, 2);
    $imageBase64 = $parts[1] ?? '';
}

$imageBinary = base64_decode($imageBase64, true);
if ($imageBinary === false) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid base64 image']);
    exit;
}

// -----------------------------------------------------------------------
// Chế độ API Server: gửi HTTP request tới Python server
// -----------------------------------------------------------------------
if ($mode === 'api') {
    $analyzeUrl = $serverUrl . '/analyze';

    $payload = json_encode([
        'image_base64' => 'data:image/jpeg;base64,' . $imageBase64,
    ]);

    $context = stream_context_create([
        'http' => [
            'method'          => 'POST',
            'header'          => "Content-Type: application/json\r\nAccept: application/json",
            'content'         => $payload,
            'timeout'         => 60,
            'ignore_errors'   => true,
        ],
    ]);

    $result = @file_get_contents($analyzeUrl, false, $context);

    if ($result === false) {
        http_response_code(502);
        echo json_encode([
            'ok'    => false,
            'error' => 'Không thể kết nối tới Python API server tại ' . $serverUrl
                     . '. Hãy chạy: python src/python_server.py',
            'mode'  => 'api',
        ]);
        exit;
    }

    // Trả nguyên kết quả từ Python server về cho browser
    echo $result;
    exit;
}

// -----------------------------------------------------------------------
// Chế độ exec: gọi trực tiếp Python script qua exec()
// -----------------------------------------------------------------------
if (!is_dir($config['temp_dir'])) {
    mkdir($config['temp_dir'], 0777, true);
}

$token      = uniqid('cam_', true);
$imagePath  = $config['temp_dir'] . DIRECTORY_SEPARATOR . $token . '.jpg';
$resultPath = $config['temp_dir'] . DIRECTORY_SEPARATOR . $token . '.json';

file_put_contents($imagePath, $imageBinary);

$cmdParts = [
    escapeshellarg((string) $config['python_bin']),
    escapeshellarg((string) $config['python_script']),
    '--image',        escapeshellarg($imagePath),
    '--out-json',     escapeshellarg($resultPath),
    '--vehicle-model', escapeshellarg((string) $config['vehicle_model']),
    '--vehicle-conf',  escapeshellarg((string) $config['vehicle_conf']),
    '--plate-conf',    escapeshellarg((string) $config['plate_conf']),
    '--ocr-conf',      escapeshellarg((string) $config['ocr_conf']),
];

if (!empty($config['plate_model'])) {
    $cmdParts[] = '--plate-model';
    $cmdParts[] = escapeshellarg((string) $config['plate_model']);
}

$command  = implode(' ', $cmdParts);
$output   = [];
$exitCode = 0;
exec($command, $output, $exitCode);

if (!file_exists($resultPath)) {
    http_response_code(500);
    echo json_encode([
        'ok'        => false,
        'error'     => 'Python result file was not generated',
        'exit_code' => $exitCode,
        'stdout'    => implode("\n", $output),
        'mode'      => 'exec',
    ]);
    @unlink($imagePath);
    exit;
}

$resultJson = file_get_contents($resultPath);
if ($resultJson === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Cannot read Python result']);
    @unlink($imagePath);
    @unlink($resultPath);
    exit;
}

echo $resultJson;

@unlink($imagePath);
@unlink($resultPath);
