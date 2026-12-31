<?php
declare(strict_types=1);

/**
 * Karira cloud sync API.
 *
 * Stores the whole workspace — including uploaded photos (they travel as
 * data:image/… URLs inside the JSON) — as one document in a SQL database.
 *
 *   GET  api.php?action=meta   → { success, data: { updatedAt, bytes } | null }
 *   GET  api.php?action=load   → { success, data: <export envelope> | null }
 *   POST api.php?action=save   → body: <export envelope> → { success, data: {…} }
 *
 * The karira_workspace table is created automatically on first use.
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$config = require __DIR__ . '/config.php';

function fail(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

function ok(array $extra = []): void
{
    echo json_encode(['success' => true] + $extra);
    exit;
}

/* -------------------------------------------------------------------------- */
/*  Optional shared-secret auth                                               */
/* -------------------------------------------------------------------------- */

$apiKey = (string) ($config['apiKey'] ?? '');
if ($apiKey !== '') {
    $provided = (string) ($_SERVER['HTTP_X_SYNC_KEY'] ?? '');
    if (!hash_equals($apiKey, $provided)) {
        fail(401, 'API key required or incorrect — enter it in the Cloud database card.');
    }
}

/* -------------------------------------------------------------------------- */
/*  Database (auto-creates the table)                                         */
/* -------------------------------------------------------------------------- */

function connect(array $config): PDO
{
    $useSqlite = ($config['driver'] ?? 'mysql') === 'sqlite';

    if ($useSqlite) {
        $path = (string) $config['sqlite']['path'];
        $dir = dirname($path);
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $pdo = new PDO('sqlite:' . $path);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS karira_workspace (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                payload TEXT NOT NULL,
                updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))
            )'
        );
        return $pdo;
    }

    $m = $config['mysql'];
    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $m['host'], $m['name']);
    $pdo = new PDO($dsn, (string) $m['user'], (string) $m['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_TIMEOUT => 15,
    ]);
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS karira_workspace (
            id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
            payload LONGTEXT NOT NULL,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
    return $pdo;
}

try {
    $pdo = connect($config);
} catch (Throwable $e) {
    error_log('karira api: ' . $e->getMessage());
    fail(500, 'Database connection failed — check the credentials in config.php.');
}

$action = (string) ($_GET['action'] ?? '');
$isSqlite = ($config['driver'] ?? 'mysql') === 'sqlite';

/* -------------------------------------------------------------------------- */
/*  meta — last save time + size, without transferring the payload            */
/* -------------------------------------------------------------------------- */

if ($action === 'meta') {
    $stmt = $pdo->query('SELECT updated_at, LENGTH(payload) AS bytes FROM karira_workspace WHERE id = 1');
    $row = $stmt ? $stmt->fetch(PDO::FETCH_ASSOC) : false;
    ok([
        'data' => $row
            ? ['updatedAt' => (string) $row['updated_at'], 'bytes' => (int) $row['bytes']]
            : null,
    ]);
}

/* -------------------------------------------------------------------------- */
/*  load — return the stored backup                                           */
/* -------------------------------------------------------------------------- */

if ($action === 'load') {
    $stmt = $pdo->query('SELECT payload, updated_at FROM karira_workspace WHERE id = 1');
    $row = $stmt ? $stmt->fetch(PDO::FETCH_ASSOC) : false;
    if (!$row) {
        ok(['data' => null]);
    }
    $envelope = json_decode((string) $row['payload'], true);
    if (!is_array($envelope)) {
        fail(500, 'The stored backup could not be decoded.');
    }
    ok(['data' => $envelope, 'updatedAt' => (string) $row['updated_at']]);
}

/* -------------------------------------------------------------------------- */
/*  save — replace the stored backup                                          */
/* -------------------------------------------------------------------------- */

if ($action === 'save') {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
        fail(405, 'Use POST to save a backup.');
    }

    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        fail(413, 'Empty request body — the backup probably exceeds this server’s upload limit (post_max_size).');
    }

    $body = json_decode($raw, true);
    if (!is_array($body)) {
        fail(400, 'Request body must be JSON.');
    }
    if (($body['app'] ?? '') !== 'karira-job-portal') {
        fail(400, 'Unrecognised backup format.');
    }
    if (!isset($body['schemaVersion']) || !isset($body['data']) || !is_array($body['data'])) {
        fail(400, 'Backup is missing schemaVersion or data.');
    }

    $payload = json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($payload === false) {
        fail(500, 'Could not encode the backup.');
    }
    if (strlen($payload) > 32 * 1024 * 1024) {
        fail(413, 'Backup is too large to store in one row (over 32 MB).');
    }

    if ($isSqlite) {
        $stmt = $pdo->prepare(
            "INSERT INTO karira_workspace (id, payload, updated_at) VALUES (1, :p, datetime('now'))
             ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = datetime('now')"
        );
    } else {
        $stmt = $pdo->prepare(
            'INSERT INTO karira_workspace (id, payload) VALUES (1, :p)
             ON DUPLICATE KEY UPDATE payload = VALUES(payload)'
        );
    }
    $stmt->execute([':p' => $payload]);

    ok(['data' => ['bytes' => strlen($payload), 'updatedAt' => gmdate('Y-m-d H:i:s')]]);
}

fail(404, 'Unknown action.');
