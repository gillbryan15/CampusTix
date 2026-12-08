<?php
// CampusTix shared data API: stores events and registrations in data.json,
// and persists uploaded event cover images locally in ./uploads/.
// GET  api.php                -> returns the full state
// POST api.php                -> applies {events:{upsert,delete}, regs:{upsert,delete}, init} then returns the full state
// POST api.php?action=upload  -> accepts multipart/form-data "image" and saves it in uploads/
header('Content-Type: application/json');

$uploadsDir = __DIR__ . '/uploads';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_GET['action'] ?? '') === 'upload') {
    if (empty($_FILES['image']) || !is_uploaded_file($_FILES['image']['tmp_name'])) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'No image file received.']);
        exit;
    }

    $f = $_FILES['image'];
    if ($f['error'] !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Upload failed (code ' . (int)$f['error'] . ').']);
        exit;
    }

    $maxBytes = 5 * 1024 * 1024; // 5 MB
    if ($f['size'] > $maxBytes) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Image must be 5 MB or smaller.']);
        exit;
    }

    $info = @getimagesize($f['tmp_name']);
    $extMap = [
        IMAGETYPE_JPEG => 'jpg',
        IMAGETYPE_PNG  => 'png',
        IMAGETYPE_WEBP => 'webp',
        IMAGETYPE_GIF  => 'gif',
    ];
    if (!$info || !isset($extMap[$info[2]])) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Unsupported image format. Use JPG, PNG, WebP, or GIF.']);
        exit;
    }

    if (!is_dir($uploadsDir) && !@mkdir($uploadsDir, 0755, true)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Could not create uploads directory.']);
        exit;
    }

    $name = 'ev_' . time() . '_' . bin2hex(random_bytes(5)) . '.' . $extMap[$info[2]];
    $dest = $uploadsDir . '/' . $name;
    if (!move_uploaded_file($f['tmp_name'], $dest)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Could not save uploaded image.']);
        exit;
    }

    echo json_encode(['ok' => true, 'url' => 'uploads/' . $name]);
    exit;
}

$file = __DIR__ . '/data.json';
$fp = fopen($file, 'c+');
flock($fp, LOCK_EX); // one request at a time, so simultaneous users don't clobber each other

$state = json_decode(stream_get_contents($fp), true);
if (!is_array($state)) $state = ['init' => false, 'events' => [], 'regs' => []];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $prevImages = [];
    foreach ($state['events'] as $ev) {
        if (!empty($ev['image']) && is_string($ev['image'])) $prevImages[] = $ev['image'];
    }

    $in = json_decode(file_get_contents('php://input'), true) ?: [];
    foreach (['events', 'regs'] as $col) {
        $changes = $in[$col] ?? [];
        foreach ($changes['upsert'] ?? [] as $item) {
            $found = false;
            foreach ($state[$col] as $i => $existing) {
                if ($existing['id'] === $item['id']) { $state[$col][$i] = $item; $found = true; break; }
            }
            if (!$found) $state[$col][] = $item;
        }
        $deleteIds = $changes['delete'] ?? [];
        if ($deleteIds) {
            $state[$col] = array_values(array_filter($state[$col], fn($x) => !in_array($x['id'], $deleteIds, true)));
        }
    }
    if (!empty($in['init'])) $state['init'] = true;

    ftruncate($fp, 0); rewind($fp);
    fwrite($fp, json_encode($state));

    // Clean up local uploaded images that are no longer referenced by any event
    $activeImages = [];
    foreach ($state['events'] as $ev) {
        if (!empty($ev['image']) && is_string($ev['image'])) $activeImages[$ev['image']] = true;
    }
    $uploadsReal = realpath($uploadsDir);
    if ($uploadsReal) {
        foreach (array_unique($prevImages) as $img) {
            if (!isset($activeImages[$img]) && preg_match('#^uploads/ev_[a-zA-Z0-9_]+\.(jpg|png|webp|gif)$#', $img)) {
                $target = realpath(__DIR__ . '/' . $img);
                if ($target && strpos($target, $uploadsReal . DIRECTORY_SEPARATOR) === 0) {
                    @unlink($target);
                }
            }
        }
    }
}

flock($fp, LOCK_UN);
fclose($fp);
echo json_encode($state);
