<?php

declare(strict_types=1);

return [
    // -----------------------------------------------------------------------
    // Chế độ exec trực tiếp (gọi Python script qua exec())
    // -----------------------------------------------------------------------
    'python_bin'     => 'python',
    'project_root'   => dirname(__DIR__),
    'python_script'  => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'src' . DIRECTORY_SEPARATOR . 'analyze_image_api.py',
    'temp_dir'       => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'outputs' . DIRECTORY_SEPARATOR . 'php_uploads',
    'vehicle_model'  => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'yolov8n.pt',
    'plate_model'    => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'plate_model.onnx',
    'vehicle_conf'   => '0.25',
    'plate_conf'     => '0.25',
    'ocr_conf'       => '0.10',

    // -----------------------------------------------------------------------
    // Chế độ API Server (PHP gửi HTTP request tới Python server)
    // Chạy server: python src/python_server.py
    // -----------------------------------------------------------------------
    'python_server_url'  => 'http://192.168.230.128:5001',

    // Chế độ mặc định: 'exec' hoặc 'api'
    'default_mode'       => 'api',
];
