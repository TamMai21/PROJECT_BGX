<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$config = require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'config.php';

// Ưu tiên URL từ query string (?url=...), fallback về config
$serverUrl = isset($_GET['url']) && $_GET['url'] !== ''
    ? rtrim((string) $_GET['url'], '/')
    : rtrim((string) $config['python_server_url'], '/');

$healthUrl = $serverUrl . '/health';

$context = stream_context_create([
    'http' => [
        'method'        => 'GET',
        'timeout'       => 5,
        'ignore_errors' => true,
    ],
]);

$result = @file_get_contents($healthUrl, false, $context);

if ($result === false) {
    echo json_encode([
        'running' => false,
        'url'     => $serverUrl,
        'detail'  => 'Không kết nối được tới server',
    ]);
    exit;
}

$data = json_decode($result, true);
echo json_encode([
    'running'      => isset($data['status']) && $data['status'] === 'ok',
    'url'          => $serverUrl,
    'model_loaded' => $data['model_loaded'] ?? false,
    'detail'       => $data,
]);

