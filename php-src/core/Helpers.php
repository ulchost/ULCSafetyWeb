<?php
declare(strict_types=1);

namespace ULC\Core;

use PDO;

class Helpers
{
    public static function jsonResponse(mixed $data, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }

    public static function readJsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if (!$raw) return [];
        $parsed = json_decode($raw, true);
        return is_array($parsed) ? $parsed : [];
    }

    public static function slugify(string $text): string
    {
        $map = ['ç'=>'c','ğ'=>'g','ı'=>'i','İ'=>'i','ö'=>'o','ş'=>'s','ü'=>'u','Ç'=>'c','Ğ'=>'g','Ö'=>'o','Ş'=>'s','Ü'=>'u'];
        $text = strtr($text, $map);
        $text = strtolower(trim($text));
        $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
        return trim($text, '-');
    }

    public static function audit(PDO $db, string $actor, string $action, string $entity, string $entityId, string $details): void
    {
        $stmt = $db->prepare('INSERT INTO audit_logs (actor_username, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$actor, $action, $entity, $entityId, $details, $_SERVER['REMOTE_ADDR'] ?? '']);
    }
}
