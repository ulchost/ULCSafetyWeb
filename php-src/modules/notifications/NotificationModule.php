<?php
declare(strict_types=1);

namespace ULC\Modules\Notifications;

use PDO;

/**
 * Modular SMS (Netgsm, İleti Merkezi, Verimor) and SMTP notification adapter layer.
 * Live dispatch requires valid provider credentials and active operator contracts.
 */
class NotificationModule
{
    public static function dispatchOrLog(PDO $db, string $channel, string $recipient, string $templateKey, string $subject, string $body): void
    {
        $stmt = $db->prepare('INSERT INTO notification_logs (channel, recipient, template_key, subject, body, status) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$channel, $recipient, $templateKey, $subject, $body, 'logged_simulation']);
    }
}
