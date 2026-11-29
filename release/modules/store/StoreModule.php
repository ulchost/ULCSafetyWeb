<?php
declare(strict_types=1);

namespace ULC\Modules\Store;

use PDO;

class StoreModule
{
    public static function getActiveCategories(PDO $db): array
    {
        return $db->query('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
    }

    public static function getActiveProducts(PDO $db): array
    {
        $sql = 'SELECT p.*, c.name AS category_name, c.slug AS category_slug
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                WHERE p.is_active = 1
                ORDER BY p.is_featured DESC, p.sort_order ASC, p.id DESC';
        return $db->query($sql)->fetchAll();
    }
}
