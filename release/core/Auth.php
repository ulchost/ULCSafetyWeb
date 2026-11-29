<?php
declare(strict_types=1);

namespace ULC\Core;

class Auth
{
    public static function currentUser(string $secret): ?array
    {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? '';

        if ($authHeader === '' && function_exists('getallheaders')) {
            $headers = getallheaders();
            foreach ($headers as $k => $v) {
                if (strtolower((string)$k) === 'authorization') {
                    $authHeader = (string)$v;
                    break;
                }
            }
        }

        if (str_starts_with($authHeader, 'Bearer ')) {
            $token = trim(substr($authHeader, 7));
            return Security::verifyToken($token, $secret);
        }
        return null;
    }

    public static function requireAuth(string $secret): array
    {
        $user = self::currentUser($secret);
        if (!$user) {
            http_response_code(401);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['error' => 'Oturum açmanız gerekiyor.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        return $user;
    }

    public static function requireAdmin(string $secret): array
    {
        $user = self::currentUser($secret);
        if (!$user || !in_array($user['role'] ?? '', ['super_admin', 'admin', 'staff'], true)) {
            http_response_code(403);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['error' => 'Bu işlem için yönetici yetkisi gereklidir.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        return $user;
    }
}
