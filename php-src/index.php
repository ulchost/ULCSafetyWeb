<?php
declare(strict_types=1);

if (!file_exists(__DIR__ . '/config/config.php') && file_exists(__DIR__ . '/install.php')) {
    $baseDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
    header('Location: ' . ($baseDir === '' ? '' : $baseDir) . '/install.php');
    exit;
}

foreach ([__DIR__ . '/dist/index.html', __DIR__ . '/app.html'] as $entryHtml) {
    if (file_exists($entryHtml)) {
        header('Content-Type: text/html; charset=UTF-8');
        readfile($entryHtml);
        exit;
    }
}

http_response_code(503);
echo 'Build assets missing. Please upload dist/ inside the release package.';
