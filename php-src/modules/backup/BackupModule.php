<?php
declare(strict_types=1);

namespace ULC\Modules\Backup;

use PDO;
use ULC\Core\Security;

class BackupModule
{
    public static function exportSql(PDO $db): string
    {
        $tables = $db->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        $out = ["-- ULC İŞ GÜVENLİĞİ MYSQL BACKUP", "-- Date: " . date('Y-m-d H:i:s'), "SET FOREIGN_KEY_CHECKS=0;"];
        foreach ($tables as $table) {
            $rows = $db->query("SELECT * FROM `{$table}`")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($rows as $row) {
                $cols = array_map(fn($c) => "`{$c}`", array_keys($row));
                $vals = array_map(fn($v) => $v === null ? 'NULL' : $db->quote((string)$v), array_values($row));
                $out[] = sprintf("REPLACE INTO `%s` (%s) VALUES (%s);", $table, implode(', ', $cols), implode(', ', $vals));
            }
        }
        $out[] = "SET FOREIGN_KEY_CHECKS=1;";
        return implode("\n", $out);
    }

    public static function importSql(PDO $db, string $sql): array
    {
        $check = Security::validateSqlImport($sql);
        if (!$check['valid']) {
            return $check;
        }
        $db->beginTransaction();
        try {
            $db->exec($sql);
            $db->commit();
            return ['valid' => true];
        } catch (\Throwable $e) {
            $db->rollBack();
            return ['valid' => false, 'reason' => $e->getMessage()];
        }
    }
}
