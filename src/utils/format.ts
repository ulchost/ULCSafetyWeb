export function formatTry(value: number | null | undefined): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export function formatTrDate(value: string | null | undefined): string {
  if (!value) return '-';
  const normalized = value.includes(' ') && !value.includes('T') ? value.replace(' ', 'T') : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: 'Ödeme Bekliyor',
  preparing: 'Hazırlanıyor',
  shipped: 'Kargoya Verildi',
  delivered: 'Teslim Edildi',
  cancelled: 'İptal Edildi',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Onay Bekliyor',
  paid: 'Ödendi',
  failed: 'Başarısız',
  refunded: 'İade Edildi',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  bank_transfer: 'Banka Havalesi / EFT',
  credit_card: 'Kredi Kartı',
  alternative: 'Kurumsal Cari / Alternatif',
  cash: 'Nakit',
  other: 'Diğer',
};

export const QUOTE_STATUS_LABELS: Record<string, string> = {
  new: 'Yeni',
  reviewing: 'İnceleniyor',
  preparing: 'Teklif Hazırlanıyor',
  sent: 'Müşteriye Gönderildi',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
  converted: 'İşe / Satışa Dönüştürüldü',
};
