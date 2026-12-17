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
//   GET  api.php                  -> returns {init, events, regs, user} (regs scoped by role)
//   POST api.php                  -> applies role-checked diffs to events/regs, returns state
//   POST api.php?action=upload    -> organizer-only multipart/form-data "image" saved in uploads/
//
// Private Team GTM Analytics endpoints (gated by GTM_ADMIN_KEY session):
//   GET  api.php?action=gtm_session    -> {ok, authenticated, storage, usingDefaultPin}
//   POST api.php?action=gtm_auth       -> {passcode} -> unlocks private team dashboard
//   POST api.php?action=gtm_logout     -> locks private team dashboard
//   GET  api.php?action=gtm_stats      -> live KPIs, role/channel breakdowns & masked rows
//   GET  api.php?action=gtm_export_csv -> downloads masked CSV for Task 3 submission

ini_set('session.use_only_cookies', '1');
session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

header('Content-Type: application/json');

const ORG_INVITE_CODE = 'CAMPUSTIX-ORG';
const DEFAULT_GTM_PIN = 'CAMPUSTIX-TEAM26';

$uploadsDir    = __DIR__ . '/uploads';
$usersFile     = __DIR__ . '/users.json';
$dataFile      = __DIR__ . '/data.json';
$gtmLocalFile  = __DIR__ . '/gtm_signups.json';

// Optional local-only env file (ignored by git; Render env vars always take precedence)
$localEnvPath = __DIR__ . '/.env.local';
if (is_file($localEnvPath) && is_readable($localEnvPath)) {
    foreach (file($localEnvPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || strpos($line, '=') === false) continue;
        [$k, $v] = array_map('trim', explode('=', $line, 2));
        $v = trim($v, "\"'");
        if ($k !== '' && getenv($k) === false) {
            putenv("{$k}={$v}");
        }
    }
}

function envStr(string $key, string $default = ''): string {
    $v = getenv($key);
    return ($v !== false && trim($v) !== '') ? trim($v) : $default;
}

function supabaseConfig(): array {
    $url = rtrim(envStr('SUPABASE_URL'), '/');
    $key = envStr('SUPABASE_SERVICE_ROLE_KEY', envStr('SUPABASE_SECRET_KEY'));
    return [
        'enabled' => ($url !== '' && $key !== ''),
        'url'     => $url,
        'key'     => $key,
    ];
}

function gtmAdminPin(): array {
    $envPin = envStr('GTM_ADMIN_KEY');
    if ($envPin !== '') return ['pin' => $envPin, 'isDefault' => false];
    return ['pin' => DEFAULT_GTM_PIN, 'isDefault' => true];
}

function normalizeChannel(string $raw): string {
    $k = strtolower(trim($raw));
    if ($k === '') return 'Direct';
    $map = [
        'tiktok' => 'TikTok', 'tt' => 'TikTok', 'tik tok' => 'TikTok',
        'instagram' => 'Instagram', 'ig' => 'Instagram', 'reels' => 'Instagram', 'ig_story' => 'Instagram', 'ig_feed' => 'Instagram',
        'whatsapp' => 'WhatsApp', 'wa' => 'WhatsApp', 'ws' => 'WhatsApp', 'whatsapp_group' => 'WhatsApp', 'whatsapp_status' => 'WhatsApp',
        'wechat' => 'WeChat', 'wc' => 'WeChat', 'weixin' => 'WeChat',
        'walkup' => 'Campus Walk-Up', 'walk-up' => 'Campus Walk-Up', 'campus walk-up' => 'Campus Walk-Up', 'campus' => 'Campus Walk-Up', 'booth' => 'Campus Walk-Up', 'f2f' => 'Campus Walk-Up',
        'referral' => 'Friend Referral', 'friend' => 'Friend Referral', 'friend referral' => 'Friend Referral', 'club' => 'Friend Referral',
        'direct' => 'Direct', 'other' => 'Direct',
    ];
    return $map[$k] ?? 'Direct';
}

function supabaseHttp(string $method, string $path, ?array $body = null, array $extraHeaders = []): array {
    $cfg = supabaseConfig();
    if (!$cfg['enabled']) return ['ok' => false, 'status' => 0, 'data' => null, 'error' => 'Supabase not configured'];

    $endpoint = $cfg['url'] . $path;
    $isNewKeyFormat = str_starts_with($cfg['key'], 'sb_secret_') || str_starts_with($cfg['key'], 'sb_publishable_');
    $baseHeaders = [
        'apikey: ' . $cfg['key'],
        'Content-Type: application/json',
        'Accept: application/json',
    ];
    // New sb_secret_* keys are non-JWT and must ONLY be sent in the `apikey` header;
    // legacy JWT service_role keys require `Authorization: Bearer ...` as well.
    if (!$isNewKeyFormat) {
        $baseHeaders[] = 'Authorization: Bearer ' . $cfg['key'];
    }
    $headers = array_merge($baseHeaders, $extraHeaders);

    $payload = $body !== null ? json_encode($body) : null;

    if (function_exists('curl_init')) {
        $ch = curl_init($endpoint);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST  => $method,
            CURLOPT_HTTPHEADER     => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 8,
            CURLOPT_CONNECTTIMEOUT => 5,
        ]);
        if ($payload !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        }
        $resp = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err  = curl_error($ch);
        curl_close($ch);
        if ($resp === false) return ['ok' => false, 'status' => 0, 'data' => null, 'error' => $err];
        $decoded = json_decode($resp, true);
        return ['ok' => $code >= 200 && $code < 300, 'status' => $code, 'data' => $decoded, 'raw' => $resp];
    }

    $opts = [
        'http' => [
            'method'        => $method,
            'header'        => implode("\r\n", $headers),
            'timeout'       => 8,
            'ignore_errors' => true,
        ],
    ];
    if ($payload !== null) $opts['http']['content'] = $payload;
    $ctx = stream_context_create($opts);
    $resp = @file_get_contents($endpoint, false, $ctx);
    $code = 0;
    if (!empty($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
        $code = (int)$m[1];
    }
    if ($resp === false) return ['ok' => false, 'status' => $code, 'data' => null, 'error' => 'HTTP request failed'];
    return ['ok' => $code >= 200 && $code < 300, 'status' => $code, 'data' => json_decode($resp, true), 'raw' => $resp];
}

function recordGtmSignup(array $entry, string $gtmLocalFile): void {
    $row = [
        'user_id'    => (string)($entry['user_id'] ?? ''),
        'role'       => ($entry['role'] ?? 'participant') === 'organizer' ? 'organizer' : 'participant',
        'name'       => (string)($entry['name'] ?? ''),
        'email'      => strtolower((string)($entry['email'] ?? '')),
        'matric'     => strtoupper((string)($entry['matric'] ?? '')),
        'phone'      => (string)($entry['phone'] ?? ''),
        'org'        => (string)($entry['org'] ?? ''),
        'channel'    => normalizeChannel((string)($entry['channel'] ?? 'Direct')),
        'utm_source' => substr(trim((string)($entry['utm_source'] ?? '')), 0, 64),
        'source'     => (string)($entry['source'] ?? 'account_signup'),
    ];

    // 1. Persist to Supabase if configured (durable across Render restarts)
    if (supabaseConfig()['enabled']) {
        @supabaseHttp(
            'POST',
            '/rest/v1/gtm_signups',
            $row,
            ['Prefer: resolution=ignore-duplicates,return=minimal']
        );
    }

    // 2. Also keep local fallback file for dev/offline inspection
    $fp = @fopen($gtmLocalFile, 'c+');
    if ($fp) {
        flock($fp, LOCK_EX);
        rewind($fp);
        $list = json_decode((string)stream_get_contents($fp), true);
        if (!is_array($list)) $list = [];
        $exists = false;
        foreach ($list as $item) {
            if (strtolower($item['email'] ?? '') === $row['email']) { $exists = true; break; }
        }
        if (!$exists) {
            $row['id'] = count($list) + 1;
            $row['created_at'] = gmdate('c');
            $list[] = $row;
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, json_encode($list, JSON_PRETTY_PRINT));
        }
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}

function fetchGtmRows(string $gtmLocalFile): array {
    if (supabaseConfig()['enabled']) {
        $res = supabaseHttp(
            'GET',
            '/rest/v1/gtm_signups?select=id,created_at,role,name,email,matric,phone,org,channel,utm_source,source&order=created_at.desc&limit=500'
        );
        if ($res['ok'] && is_array($res['data'])) {
            return ['storage' => 'supabase', 'rows' => $res['data']];
        }
        return ['storage' => 'supabase_error', 'error' => $res['error'] ?? ('HTTP ' . $res['status']), 'rows' => []];
    }

    if (!is_file($gtmLocalFile)) return ['storage' => 'local', 'rows' => []];
    $list = json_decode((string)@file_get_contents($gtmLocalFile), true);
    if (!is_array($list)) $list = [];
    usort($list, fn($a, $b) => strcmp((string)($b['created_at'] ?? ''), (string)($a['created_at'] ?? '')));
    return ['storage' => 'local', 'rows' => $list];
}

function maskName(string $name): string {
    $parts = preg_split('/\s+/', trim($name)) ?: [];
    $masked = [];
    foreach ($parts as $p) {
        if ($p === '') continue;
        $len = function_exists('mb_strlen') ? mb_strlen($p) : strlen($p);
        $first = function_exists('mb_substr') ? mb_substr($p, 0, 1) : substr($p, 0, 1);
        $masked[] = $len <= 1 ? $first . '*' : $first . str_repeat('*', min(4, $len - 1));
    }
    return implode(' ', $masked);
}

function maskEmail(string $email): string {
    $email = trim($email);
    if ($email === '' || strpos($email, '@') === false) return '';
    [$local, $domain] = explode('@', $email, 2);
    $show = substr($local, 0, min(2, strlen($local)));
    return $show . '***@' . $domain;
}

function maskPhone(string $phone): string {
    $digits = preg_replace('/\D+/', '', $phone);
    if (strlen($digits) < 6) return $phone !== '' ? '***' : '';
    return substr($digits, 0, 3) . '-***' . substr($digits, -4);
}

function maskMatric(string $matric): string {
    $m = strtoupper(trim($matric));
    if (strlen($m) <= 4) return $m !== '' ? '***' : '';
    return substr($m, 0, 4) . '***' . substr($m, -2);
}

function formatMyt(string $iso): string {
    try {
        $dt = new DateTime($iso);
        $dt->setTimezone(new DateTimeZone('Asia/Kuala_Lumpur'));
        return $dt->format('Y-m-d H:i');
    } catch (Throwable $e) {
        return $iso;
    }
}

function buildGtmPayload(string $gtmLocalFile): array {
    $fetched = fetchGtmRows($gtmLocalFile);
    $rawRows = $fetched['rows'];
    $total = count($rawRows);
    $goal = 50;
    $participants = 0;
    $organizers = 0;

    $channelOrder = ['TikTok', 'WhatsApp', 'Instagram', 'WeChat', 'Campus Walk-Up', 'Friend Referral', 'Direct'];
    $channelCounts = array_fill_keys($channelOrder, 0);
    $dayCounts = [];
    $maskedRows = [];

    foreach ($rawRows as $r) {
        $role = ($r['role'] ?? 'participant') === 'organizer' ? 'organizer' : 'participant';
        if ($role === 'organizer') $organizers++; else $participants++;

        $ch = normalizeChannel((string)($r['channel'] ?? 'Direct'));
        $channelCounts[$ch] = ($channelCounts[$ch] ?? 0) + 1;

        $myt = formatMyt((string)($r['created_at'] ?? ''));
        $day = substr($myt, 0, 10);
        if ($day !== '') $dayCounts[$day] = ($dayCounts[$day] ?? 0) + 1;

        $maskedRows[] = [
            'id'            => $r['id'] ?? '',
            'created_at'    => (string)($r['created_at'] ?? ''),
            'time_myt'      => $myt,
            'role'          => $role,
            'name_masked'   => maskName((string)($r['name'] ?? '')),
            'email_masked'  => maskEmail((string)($r['email'] ?? '')),
            'matric_masked' => maskMatric((string)($r['matric'] ?? '')),
            'phone_masked'  => maskPhone((string)($r['phone'] ?? '')),
            'org'           => (string)($r['org'] ?? ''),
            'channel'       => $ch,
            'utm_source'    => (string)($r['utm_source'] ?? ''),
        ];
    }

    arsort($channelCounts);
    $topChannel = 'None yet';
    $topChannelCount = 0;
    foreach ($channelCounts as $ch => $cnt) {
        if ($cnt > 0) { $topChannel = $ch; $topChannelCount = $cnt; break; }
    }

    $byChannel = [];
    foreach ($channelCounts as $ch => $cnt) {
        $byChannel[] = [
            'channel' => $ch,
            'count'   => $cnt,
            'pct'     => $total > 0 ? round(($cnt / $total) * 100) : 0,
        ];
    }

    ksort($dayCounts);
    $byDay = [];
    foreach ($dayCounts as $d => $cnt) {
        $byDay[] = ['day' => $d, 'count' => $cnt];
    }

    $pinInfo = gtmAdminPin();
    return [
        'ok'              => true,
        'storage'         => $fetched['storage'],
        'storageError'    => $fetched['error'] ?? '',
        'usingDefaultPin' => $pinInfo['isDefault'],
        'goal'            => $goal,
        'total'           => $total,
        'pct'             => min(100, (int)round(($total / $goal) * 100)),
        'participants'    => $participants,
        'organizers'      => $organizers,
        'topChannel'      => $topChannel,
        'topChannelCount' => $topChannelCount,
        'byRole'          => [
            ['key' => 'participant', 'label' => 'UMS Student Participant', 'count' => $participants, 'pct' => $total > 0 ? round(($participants / $total) * 100) : 0],
            ['key' => 'organizer',   'label' => 'Campus Club Organizer',   'count' => $organizers,   'pct' => $total > 0 ? round(($organizers / $total) * 100) : 0],
        ],
        'byChannel'       => $byChannel,
        'byDay'           => $byDay,
        'rows'            => $maskedRows,
    ];
}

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
   PRIVATE TEAM GTM ANALYTICS ENDPOINTS (PASSCODE-GATED)
   ========================================================= */
if ($action === 'gtm_session') {
    $pinInfo = gtmAdminPin();
    jsonOut([
        'ok'              => true,
        'authenticated'   => !empty($_SESSION['gtm_admin']),
        'storage'         => supabaseConfig()['enabled'] ? 'supabase' : 'local',
        'usingDefaultPin' => $pinInfo['isDefault'],
    ]);
}

if ($action === 'gtm_auth' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true) ?: [];
    $passcode = trim((string)($in['passcode'] ?? ''));
    $expected = gtmAdminPin()['pin'];
    if ($passcode === '' || !hash_equals($expected, $passcode)) {
        jsonOut(['ok' => false, 'error' => 'Incorrect team admin passcode.'], 403);
    }
    session_regenerate_id(true);
    $_SESSION['gtm_admin'] = true;
    jsonOut(['ok' => true]);
}

if ($action === 'gtm_logout' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    unset($_SESSION['gtm_admin']);
    jsonOut(['ok' => true]);
}

if ($action === 'gtm_stats') {
    if (empty($_SESSION['gtm_admin'])) {
        jsonOut(['ok' => false, 'error' => 'Team admin authentication required.'], 403);
    }
    jsonOut(buildGtmPayload($gtmLocalFile));
}

if ($action === 'gtm_export_csv') {
    if (empty($_SESSION['gtm_admin'])) {
        jsonOut(['ok' => false, 'error' => 'Team admin authentication required.'], 403);
    }
    $payload = buildGtmPayload($gtmLocalFile);
    $fname = 'campustix-gtm-signups-masked-' . date('Y-m-d') . '.csv';
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $fname . '"');
    $out = fopen('php://output', 'w');
    fputcsv($out, ['No', 'Timestamp (MYT)', 'Role', 'Masked Name', 'Masked Email', 'Masked Matric', 'Masked Phone', 'Club / Org', 'Referral Channel', 'UTM Ref']);
    foreach ($payload['rows'] as $i => $r) {
        fputcsv($out, [
            $i + 1,
            $r['time_myt'],
            $r['role'] === 'organizer' ? 'Club Organizer' : 'Student Participant',
            $r['name_masked'],
            $r['email_masked'],
            $r['matric_masked'],
            $r['phone_masked'],
            $r['org'],
            $r['channel'],
            $r['utm_source'],
        ]);
    }
    fclose($out);
    exit;
}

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
    $channel  = normalizeChannel((string)($in['channel'] ?? ($in['utmSource'] ?? 'Direct')));
    $utmSrc   = substr(trim((string)($in['utmSource'] ?? '')), 0, 64);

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
        'id'      => 'u_' . time() . '_' . bin2hex(random_bytes(4)),
        'role'    => $role,
        'name'    => $name,
        'email'   => $email,
        'matric'  => $role === 'participant' ? $matric : '',
        'phone'   => $role === 'participant' ? $phone : '',
        'org'     => $role === 'organizer' ? ($org !== '' ? $org : 'Campus Organizer') : '',
        'channel' => $channel,
        'hash'    => password_hash($password, PASSWORD_DEFAULT),
        'at'      => time(),
    ];
    $users[] = $newUser;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($users, JSON_PRETTY_PRINT));
    flock($fp, LOCK_UN);
    fclose($fp);

    // Record persistent GTM acquisition telemetry (Supabase + local fallback)
    recordGtmSignup([
        'user_id'    => $newUser['id'],
        'role'       => $newUser['role'],
        'name'       => $newUser['name'],
        'email'      => $newUser['email'],
        'matric'     => $newUser['matric'],
        'phone'      => $newUser['phone'],
        'org'        => $newUser['org'],
        'channel'    => $channel,
        'utm_source' => $utmSrc,
        'source'     => 'account_signup',
    ], $gtmLocalFile);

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
