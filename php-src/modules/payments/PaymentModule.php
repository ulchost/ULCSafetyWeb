<?php
declare(strict_types=1);

namespace ULC\Modules\Payments;

/**
 * Modular Turkish Payment Gateway Adapter (Havale/EFT, iyzico, PayTR, Param, Virtual POS).
 * Credit card numbers are NEVER stored in the database.
 */
class PaymentModule
{
    public static function sanitizePublicConfig(array $raw): array
    {
        return [
            'bankTransferEnabled' => (bool)($raw['bankTransferEnabled'] ?? true),
            'bankAccounts' => $raw['bankAccounts'] ?? [],
            'creditCardEnabled' => (bool)($raw['creditCardEnabled'] ?? true),
            'creditCardProvider' => $raw['creditCardProvider'] ?? 'iyzico',
            'creditCardMode' => $raw['creditCardMode'] ?? 'test',
            'cardNote' => $raw['cardNote'] ?? 'Canlı tahsilat için sağlayıcı sözleşmesi ve API anahtarları gereklidir.',
            'alternativeMethods' => $raw['alternativeMethods'] ?? [],
        ];
    }
}
