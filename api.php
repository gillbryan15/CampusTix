<?php
// CampusTix API: authentication (PHP sessions + users.json), role-based access control,
// event/registration storage (data.json), and local poster uploads (./uploads/).
//
// Auth endpoints:
//   GET  api.php?action=me      -> returns {ok, user}
//   POST api.php?action=login   -> {identifier, password, role?} -> sets session, returns {ok, user}
//   POST api.php?action=signup  -> {role, name, email, password, matric?, phone?, org?, inviteCode?}
//   POST api.php?action=logout  -> destroys session, returns {ok}
//
// Data endpoints:
//   GET  api.php                -> returns {init, events, regs, user} (regs scoped by role)
//   POST api.php                -> applies role-checked diffs to events/regs, returns state
//   POST api.php?action=upload  -> organizer-only multipart/form-data "image" saved in uploads/

ini_set('session.use_only_cookies', '1');
session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

header('Content-Type: application/json');

const ORG_INVITE_CODE = 'CAMPUSTIX-ORG';

$uploadsDir = __DIR__ . '/uploads';
$usersFile  = __DIR__ . '/users.json';
$dataFile   = __DIR__ . '/data.json';

function jsonOut(array $payload, int $code = 200): void {
    http_response_code($code);
    echo json_encode($payload);
    exit;
}

function publicUser(?array $u): ?array {
    if (!$u) return null;
    return [
        'id'     => $u['id'],
        'role'   => $u['role'],
        'name'   => $u['name'],
        'email'  => $u['email'],
        'matric' => $u['matric'] ?? '',
        'phone'  => $u['phone'] ?? '',
        'org'    => $u['org'] ?? '',
    ];
}

function loadUsersLocked($fp): array {
    rewind($fp);
    $raw = stream_get_contents($fp);
    $users = json_decode($raw, true);
    if (!is_array($users) || count($users) === 0) {
        $users = [
            [
                'id'     => 'u_demo_p',
                'role'   => 'participant',
                'name'   => 'Aisyah Ahmad',
                'email'  => 'student@campustix.edu',
                'matric' => 'BI2312345',
                'phone'  => '012-3456789',
                'org'    => '',
                'hash'   => password_hash('student123', PASSWORD_DEFAULT),
                'at'     => time(),
            ],
            [
                'id'     => 'u_demo_o',
                'role'   => 'organizer',
                'name'   => 'Campus Events Office',
                'email'  => 'organizer@campustix.edu',
                'matric' => '',
                'phone'  => '',
                'org'    => 'HEP / Urusetia',
                'hash'   => password_hash('organizer123', PASSWORD_DEFAULT),
                'at'     => time(),
            ],
        ];
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($users, JSON_PRETTY_PRINT));
    }
    return $users;
}

function getCurrentUser(string $usersFile): ?array {
    if (empty($_SESSION['uid'])) return null;
    $fp = fopen($usersFile, 'c+');
    flock($fp, LOCK_SH);
    $users = loadUsersLocked($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    foreach ($users as $u) {
        if ($u['id'] === $_SESSION['uid']) return $u;
    }
    unset($_SESSION['uid'], $_SESSION['role']);
    return null;
}

function filterStateForUser(array $state, ?array $user): array {
    $role = $user['role'] ?? null;
    $regsOut = [];
    if ($role === 'organizer') {
        $regsOut = $state['regs'];
    } elseif ($role === 'participant') {
        $myMatric = strtoupper($user['matric'] ?? '');
        $myUid = $user['id'] ?? '';
        foreach ($state['regs'] as $r) {
            $own = (!empty($r['uid']) && $r['uid'] === $myUid)
                || ($myMatric !== '' && strtoupper($r['matric'] ?? '') === $myMatric);
            $regsOut[] = $own ? $r : ['id' => $r['id'], 'eid' => $r['eid']];
        }
    } else {
        // Guests only receive anonymous seat counts (no participant PII)
        foreach ($state['regs'] as $r) {
            $regsOut[] = ['id' => $r['id'], 'eid' => $r['eid']];
        }
    }
    return [
        'init'   => !empty($state['init']),
        'events' => $state['events'],
        'regs'   => $regsOut,
        'user'   => publicUser($user),
    ];
}

$action = $_GET['action'] ?? '';

/* =========================================================
   AUTH ENDPOINTS
   ========================================================= */
if ($action === 'me') {
    $user = getCurrentUser($usersFile);
    jsonOut(['ok' => true, 'user' => publicUser($user)]);
}

if ($action === 'logout' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    jsonOut(['ok' => true]);
}

if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true) ?: [];
    $identifier = trim((string)($in['identifier'] ?? ''));
    $password   = (string)($in['password'] ?? '');
    $portalRole = trim((string)($in['role'] ?? ''));

    if ($identifier === '' || $password === '') {
        jsonOut(['ok' => false, 'error' => 'Enter your email/matric and password.'], 400);
    }

    $fp = fopen($usersFile, 'c+');
    flock($fp, LOCK_EX);
    $users = loadUsersLocked($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    $idLower = strtolower($identifier);
    $idUpper = strtoupper(preg_replace('/\s+/', '', $identifier));
    $matched = null;
    foreach ($users as $u) {
        if (strtolower($u['email']) === $idLower) { $matched = $u; break; }
        if ($u['role'] === 'participant' && !empty($u['matric']) && strtoupper($u['matric']) === $idUpper) {
            $matched = $u;
            break;
        }
    }

    if (!$matched || !password_verify($password, $matched['hash'])) {
        jsonOut(['ok' => false, 'error' => 'Incorrect credentials. Check your email/matric and password.'], 401);
    }

    if ($portalRole !== '' && in_array($portalRole, ['participant', 'organizer'], true) && $matched['role'] !== $portalRole) {
        $actualLabel = $matched['role'] === 'organizer' ? 'Organizer' : 'Participant';
        jsonOut([
            'ok'    => false,
            'error' => "This account is registered as {$actualLabel}. Switch to the {$actualLabel} tab to sign in.",
        ], 403);
    }

    session_regenerate_id(true);
    $_SESSION['uid']  = $matched['id'];
    $_SESSION['role'] = $matched['role'];

    jsonOut(['ok' => true, 'user' => publicUser($matched)]);
}

if ($action === 'signup' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true) ?: [];
    $role     = ($in['role'] ?? 'participant') === 'organizer' ? 'organizer' : 'participant';
    $name     = trim((string)($in['name'] ?? ''));
    $email    = strtolower(trim((string)($in['email'] ?? '')));
    $password = (string)($in['password'] ?? '');
    $matric   = strtoupper(preg_replace('/\s+/', '', trim((string)($in['matric'] ?? ''))));
    $phone    = trim((string)($in['phone'] ?? ''));
    $org      = trim((string)($in['org'] ?? ''));
    $invite   = strtoupper(trim((string)($in['inviteCode'] ?? '')));

    if ($name === '') jsonOut(['ok' => false, 'error' => 'Full name is required.'], 400);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) jsonOut(['ok' => false, 'error' => 'Enter a valid email address.'], 400);
    if (strlen($password) < 6) jsonOut(['ok' => false, 'error' => 'Password must be at least 6 characters.'], 400);

    if ($role === 'participant') {
        if ($matric === '') jsonOut(['ok' => false, 'error' => 'Matric number is required.'], 400);
        if ($phone === '' || !preg_match('/^[0-9+\-() ]{9,16}$/', $phone)) {
            jsonOut(['ok' => false, 'error' => 'Enter a valid phone number (9–15 digits).'], 400);
        }
    } else {
        if ($invite !== strtoupper(ORG_INVITE_CODE)) {
            jsonOut(['ok' => false, 'error' => 'Invalid Organizer invite code.'], 403);
        }
    }

    $fp = fopen($usersFile, 'c+');
    flock($fp, LOCK_EX);
    $users = loadUsersLocked($fp);

    foreach ($users as $u) {
        if (strtolower($u['email']) === $email) {
            flock($fp, LOCK_UN); fclose($fp);
            jsonOut(['ok' => false, 'error' => 'An account with this email already exists.'], 409);
        }
        if ($role === 'participant' && !empty($u['matric']) && strtoupper($u['matric']) === $matric) {
            flock($fp, LOCK_UN); fclose($fp);
            jsonOut(['ok' => false, 'error' => 'This matric number is already registered to an account.'], 409);
        }
    }

    $newUser = [
        'id'     => 'u_' . time() . '_' . bin2hex(random_bytes(4)),
        'role'   => $role,
        'name'   => $name,
        'email'  => $email,
        'matric' => $role === 'participant' ? $matric : '',
        'phone'  => $role === 'participant' ? $phone : '',
        'org'    => $role === 'organizer' ? ($org !== '' ? $org : 'Campus Organizer') : '',
        'hash'   => password_hash($password, PASSWORD_DEFAULT),
        'at'     => time(),
    ];
    $users[] = $newUser;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($users, JSON_PRETTY_PRINT));
    flock($fp, LOCK_UN);
    fclose($fp);

    session_regenerate_id(true);
    $_SESSION['uid']  = $newUser['id'];
    $_SESSION['role'] = $newUser['role'];

    jsonOut(['ok' => true, 'user' => publicUser($newUser)], 201);
}

/* =========================================================
   ORGANIZER-ONLY IMAGE UPLOAD
   ========================================================= */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'upload') {
    $user = getCurrentUser($usersFile);
    if (!$user || $user['role'] !== 'organizer') {
        jsonOut(['ok' => false, 'error' => 'Organizer sign-in required to upload images.'], 403);
    }

    if (empty($_FILES['image']) || !is_uploaded_file($_FILES['image']['tmp_name'])) {
        jsonOut(['ok' => false, 'error' => 'No image file received.'], 400);
    }

    $f = $_FILES['image'];
    if ($f['error'] !== UPLOAD_ERR_OK) {
        jsonOut(['ok' => false, 'error' => 'Upload failed (code ' . (int)$f['error'] . ').'], 400);
    }

    $maxBytes = 5 * 1024 * 1024; // 5 MB
    if ($f['size'] > $maxBytes) {
        jsonOut(['ok' => false, 'error' => 'Image must be 5 MB or smaller.'], 400);
    }

    $info = @getimagesize($f['tmp_name']);
    $extMap = [
        IMAGETYPE_JPEG => 'jpg',
        IMAGETYPE_PNG  => 'png',
        IMAGETYPE_WEBP => 'webp',
        IMAGETYPE_GIF  => 'gif',
    ];
    if (!$info || !isset($extMap[$info[2]])) {
        jsonOut(['ok' => false, 'error' => 'Unsupported image format. Use JPG, PNG, WebP, or GIF.'], 400);
    }

    if (!is_dir($uploadsDir) && !@mkdir($uploadsDir, 0755, true)) {
        jsonOut(['ok' => false, 'error' => 'Could not create uploads directory.'], 500);
    }

    $name = 'ev_' . time() . '_' . bin2hex(random_bytes(5)) . '.' . $extMap[$info[2]];
    $dest = $uploadsDir . '/' . $name;
    if (!move_uploaded_file($f['tmp_name'], $dest)) {
        jsonOut(['ok' => false, 'error' => 'Could not save uploaded image.'], 500);
    }

    jsonOut(['ok' => true, 'url' => 'uploads/' . $name]);
}

/* =========================================================
   SHARED EVENTS & REGISTRATIONS API (ROLE-ENFORCED)
   ========================================================= */
$user = getCurrentUser($usersFile);

$fp = fopen($dataFile, 'c+');
flock($fp, LOCK_EX);

$state = json_decode(stream_get_contents($fp), true);
if (!is_array($state)) $state = ['init' => false, 'events' => [], 'regs' => []];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true) ?: [];
    $evUpsert  = $in['events']['upsert'] ?? [];
    $evDelete  = $in['events']['delete'] ?? [];
    $regUpsert = $in['regs']['upsert'] ?? [];
    $regDelete = $in['regs']['delete'] ?? [];
    $isInitialSeed = !empty($in['init']) && empty($state['init']);

    if (!$isInitialSeed) {
        $hasEventWrite = !empty($evUpsert) || !empty($evDelete);
        $hasRegDelete  = !empty($regDelete);

        if ($hasEventWrite || $hasRegDelete) {
            if (!$user || $user['role'] !== 'organizer') {
                flock($fp, LOCK_UN); fclose($fp);
                jsonOut(['ok' => false, 'error' => 'Organizer access required for this action.'], 403);
            }
        }

        if (!empty($regUpsert)) {
            if (!$user) {
                flock($fp, LOCK_UN); fclose($fp);
                jsonOut(['ok' => false, 'error' => 'Please sign in to register for events.'], 401);
            }
            if ($user['role'] === 'participant') {
                $existingIds = array_column($state['regs'], 'id');
                foreach ($regUpsert as $idx => $item) {
                    if (in_array($item['id'] ?? '', $existingIds, true)) {
                        flock($fp, LOCK_UN); fclose($fp);
                        jsonOut(['ok' => false, 'error' => 'Only organizers can modify existing registrations.'], 403);
                    }
                    $eid = $item['eid'] ?? '';
                    $targetEvent = null;
                    foreach ($state['events'] as $ev) {
                        if ($ev['id'] === $eid) { $targetEvent = $ev; break; }
                    }
                    if (!$targetEvent) {
                        flock($fp, LOCK_UN); fclose($fp);
                        jsonOut(['ok' => false, 'error' => 'Event not found.'], 404);
                    }
                    $evRegCount = 0;
                    $myMatric = strtoupper(preg_replace('/\s+/', '', (string)($item['matric'] ?? $user['matric'] ?? '')));
                    foreach ($state['regs'] as $r) {
                        if ($r['eid'] === $eid) {
                            $evRegCount++;
                            if (strtoupper($r['matric'] ?? '') === $myMatric) {
                                flock($fp, LOCK_UN); fclose($fp);
                                jsonOut(['ok' => false, 'error' => "Matric {$myMatric} is already registered for this event."], 409);
                            }
                        }
                    }
                    if ($evRegCount >= (int)($targetEvent['cap'] ?? 0)) {
                        flock($fp, LOCK_UN); fclose($fp);
                        jsonOut(['ok' => false, 'error' => 'Sorry, this event is already full.'], 409);
                    }
                    // Bind registration cleanly to authenticated participant and prevent self check-in
                    $regUpsert[$idx]['uid']    = $user['id'];
                    $regUpsert[$idx]['matric'] = $myMatric;
                    $regUpsert[$idx]['in']     = null;
                }
                $in['regs']['upsert'] = $regUpsert;
            }
        }
    }

    $prevImages = [];
    foreach ($state['events'] as $ev) {
        if (!empty($ev['image']) && is_string($ev['image'])) $prevImages[] = $ev['image'];
    }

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

    // Clean up unreferenced local uploaded images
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
echo json_encode(filterStateForUser($state, $user));
