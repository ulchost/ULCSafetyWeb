<?php
declare(strict_types=1);

namespace ULC\Modules\Orders;

use PDO;
use ULC\Core\Security;

class OrderModule
{
    public static function calculateTotals(array $items, float $flatRate, float $freeThreshold): array
    {
        $subtotal = 0.0;
        $vatTotal = 0.0;
        foreach ($items as $it) {
            $qty = max(1, (int)$it['quantity']);
            $unit = max(0.0, (float)$it['unitPrice']);
            $vat = max(0.0, (float)$it['vatRate']);
            $net = $unit * $qty;
            $subtotal += $net;
            $vatTotal += $net * ($vat / 100);
        }
        $subtotal = round($subtotal, 2);
        $vatTotal = round($vatTotal, 2);
        $pre = round($subtotal + $vatTotal, 2);
        $shipping = ($pre <= 0 || ($freeThreshold > 0 && $pre >= $freeThreshold)) ? 0.0 : round($flatRate, 2);
        return [
            'subtotal' => $subtotal,
            'vatTotal' => $vatTotal,
            'shippingCost' => $shipping,
            'grandTotal' => round($pre + $shipping, 2),
        ];
    }

    public static function trackVerified(PDO $db, string $orderCode, string $verifier): ?array
    {
        $stmt = $db->prepare('SELECT * FROM orders WHERE UPPER(order_code) = ? LIMIT 1');
        $stmt->execute([strtoupper(trim($orderCode))]);
        $order = $stmt->fetch();
        if (!$order) return null;

        $clean = strtolower(trim($verifier));
        $tokenMatch = strtolower((string)$order['tracking_token']) === $clean;
        $emailMatch = strtolower((string)$order['email']) === $clean;
        $phoneDigits = preg_replace('/\D/', '', (string)$order['phone']) ?? '';
        $verDigits = preg_replace('/\D/', '', $clean) ?? '';
        $phoneMatch = strlen($verDigits) >= 4 && ($phoneDigits === $verDigits || str_ends_with($phoneDigits, $verDigits));

        if (!$tokenMatch && !$emailMatch && !$phoneMatch) {
            return null;
        }
        $order['items'] = json_decode((string)$order['items_json'], true) ?: [];
        return $order;
    }

    public static function createOrderCodes(): array
    {
        return [
            'order_code' => Security::generateOrderCode('ULC'),
            'tracking_token' => Security::generateTrackingToken(),
        ];
    }
}
