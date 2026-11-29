<?php
declare(strict_types=1);

namespace ULC\Core;

class Security
{
    public static function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function startSecureSession(): void
    {
        if (session_status() === PHP_SESSION_NONE) {
            $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
            session_set_cookie_params([
                'lifetime' => 0,
                'path' => '/',
                'secure' => $isHttps,
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
            session_start();
        }
    }

    public static function csrfToken(): string
    {
        self::startSecureSession();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }

    public static function verifyCsrf(?string $token): bool
    {
        self::startSecureSession();
        return is_string($token)
            && !empty($_SESSION['csrf_token'])
            && hash_equals($_SESSION['csrf_token'], $token);
    }

    public static function hashPassword(string $password): string
    {
        return password_hash($password, PASSWORD_DEFAULT);
    }

    public static function verifyPassword(string $password, string $hash): bool
    {
        return password_verify($password, $hash);
    }

    public static function generateOrderCode(string $prefix = 'ULC'): string
    {
        return sprintf('%s-%s-%s', $prefix, date('Y'), strtoupper(bin2hex(random_bytes(3))));
    }

    public static function generateTrackingToken(): string
    {
        return strtoupper(bin2hex(random_bytes(8)));
    }

    public static function signToken(array $payload, string $secret, int $ttl = 43200): string
    {
        $payload['exp'] = time() + $ttl;
        $body = rtrim(strtr(base64_encode((string)json_encode($payload)), '+/', '-_'), '=');
        $sig = rtrim(strtr(base64_encode(hash_hmac('sha256', $body, $secret, true)), '+/', '-_'), '=');
        return $body . '.' . $sig;
    }

    public static function verifyToken(string $token, string $secret): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 2) return null;
        [$body, $sig] = $parts;
        $expected = rtrim(strtr(base64_encode(hash_hmac('sha256', $body, $secret, true)), '+/', '-_'), '=');
        if (!hash_equals($expected, $sig)) return null;
        $decoded = json_decode((string)base64_decode(strtr($body, '-_', '+/')), true);
        if (!is_array($decoded) || ($decoded['exp'] ?? 0) < time()) return null;
        return $decoded;
    }

    public static function validateSqlImport(string $sql): array
    {
        if (trim($sql) === '' || strlen($sql) > 10 * 1024 * 1024) {
            return ['valid' => false, 'reason' => 'SQL dosyası boş veya 10 MB sınırını aşıyor.'];
        }
        if (preg_match('/\b(LOAD_FILE|INTO\s+OUTFILE|INTO\s+DUMPFILE|CREATE\s+USER|GRANT\s+ALL)\b/i', $sql)) {
            return ['valid' => false, 'reason' => 'Güvenlik politikası gereği tehlikeli SQL ifadeleri engellendi.'];
        }
        return ['valid' => true];
    }
}
