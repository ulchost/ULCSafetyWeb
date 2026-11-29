import crypto from 'node:crypto';

export interface CartLineInput {
  productId: number;
  name: string;
  unitPrice: number;
  vatRate: number;
  quantity: number;
}

export interface OrderCalculationResult {
  subtotal: number;
  vatTotal: number;
  shippingCost: number;
  discountTotal: number;
  grandTotal: number;
}

export interface ShippingConfig {
  flatRate: number;
  freeThreshold: number;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateOrderTotals(
  lines: CartLineInput[],
  shipping: ShippingConfig,
  discountTotal = 0
): OrderCalculationResult {
  let subtotal = 0;
  let vatTotal = 0;

  for (const line of lines) {
    const qty = Math.max(0, Math.floor(line.quantity));
    const unit = Math.max(0, Number(line.unitPrice) || 0);
    const vatRate = Math.max(0, Number(line.vatRate) || 0);
    const lineNet = unit * qty;
    const lineVat = lineNet * (vatRate / 100);
    subtotal += lineNet;
    vatTotal += lineVat;
  }

  subtotal = roundMoney(subtotal);
  vatTotal = roundMoney(vatTotal);
  const safeDiscount = Math.min(roundMoney(Math.max(0, discountTotal)), roundMoney(subtotal + vatTotal));
  const preShippingTotal = roundMoney(subtotal + vatTotal - safeDiscount);

  const shippingCost =
    preShippingTotal <= 0
      ? 0
      : shipping.freeThreshold > 0 && preShippingTotal >= shipping.freeThreshold
        ? 0
        : roundMoney(Math.max(0, shipping.flatRate));

  const grandTotal = roundMoney(preShippingTotal + shippingCost);

  return {
    subtotal,
    vatTotal,
    shippingCost,
    discountTotal: safeDiscount,
    grandTotal,
  };
}

export interface LedgerSaleRecord {
  totalAmount: number;
  status: 'active' | 'reversed';
}

export interface LedgerCollectionRecord {
  amount: number;
  status: 'active' | 'reversed';
}

export interface CustomerLedgerSummary {
  totalSales: number;
  totalCollections: number;
  remainingBalance: number;
  reversedSalesTotal: number;
  reversedCollectionsTotal: number;
}

/**
 * Computes customer ledger without mutating or breaking history when entries are reversed.
 */
export function calculateCustomerLedger(
  sales: LedgerSaleRecord[],
  collections: LedgerCollectionRecord[]
): CustomerLedgerSummary {
  let totalSales = 0;
  let reversedSalesTotal = 0;
  for (const s of sales) {
    const amt = Math.max(0, Number(s.totalAmount) || 0);
    if (s.status === 'active') totalSales += amt;
    else reversedSalesTotal += amt;
  }

  let totalCollections = 0;
  let reversedCollectionsTotal = 0;
  for (const c of collections) {
    const amt = Math.max(0, Number(c.amount) || 0);
    if (c.status === 'active') totalCollections += amt;
    else reversedCollectionsTotal += amt;
  }

  totalSales = roundMoney(totalSales);
  totalCollections = roundMoney(totalCollections);

  return {
    totalSales,
    totalCollections,
    remainingBalance: roundMoney(totalSales - totalCollections),
    reversedSalesTotal: roundMoney(reversedSalesTotal),
    reversedCollectionsTotal: roundMoney(reversedCollectionsTotal),
  };
}

export interface JobFinancialSummary {
  totalAmount: number;
  paidAmount: number;
  expensesTotal: number;
  remainingBalance: number;
  grossMargin: number;
}

export function calculateJobFinancials(
  totalAmount: number,
  paidAmount: number,
  expensesTotal: number
): JobFinancialSummary {
  const total = roundMoney(Math.max(0, totalAmount));
  const paid = roundMoney(Math.max(0, paidAmount));
  const expenses = roundMoney(Math.max(0, expensesTotal));
  return {
    totalAmount: total,
    paidAmount: paid,
    expensesTotal: expenses,
    remainingBalance: roundMoney(total - paid),
    grossMargin: roundMoney(total - expenses),
  };
}

export interface ProfitLossSummary {
  grossSalesRevenue: number;
  collectedCashRevenue: number;
  totalExpenses: number;
  accrualNetProfit: number;
  cashFlowNet: number;
  methodologyNote: string;
}

export function calculateProfitLossSummary(
  activeSalesTotals: number[],
  activeCollectionAmounts: number[],
  activeExpenseAmounts: number[]
): ProfitLossSummary {
  const grossSalesRevenue = roundMoney(activeSalesTotals.reduce((acc, v) => acc + Math.max(0, v), 0));
  const collectedCashRevenue = roundMoney(activeCollectionAmounts.reduce((acc, v) => acc + Math.max(0, v), 0));
  const totalExpenses = roundMoney(activeExpenseAmounts.reduce((acc, v) => acc + Math.max(0, v), 0));

  return {
    grossSalesRevenue,
    collectedCashRevenue,
    totalExpenses,
    accrualNetProfit: roundMoney(grossSalesRevenue - totalExpenses),
    cashFlowNet: roundMoney(collectedCashRevenue - totalExpenses),
    methodologyNote:
      'Ön muhasebe özeti: İptal/ters kayıt edilmemiş aktif satışlar ve giderler üzerinden tahakkuk bazlı net fark ile fiili tahsilat-gider nakit akışı birlikte hesaplanır. Resmi mali müşavirlik veya e-fatura beyanı yerine geçmez.',
  };
}

export function generateSecureOrderCode(prefix = 'ULC'): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${rand}`;
}

export function generateTrackingToken(): string {
  return crypto.randomBytes(8).toString('hex').toUpperCase();
}

export function maskTcKimlik(tc: string): string {
  const digits = tc.replace(/\D/g, '');
  if (digits.length !== 11) return '';
  return `${digits.slice(0, 3)}*****${digits.slice(8)}`;
}

export function formatTryCurrency(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function formatTrDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return String(isoOrDate);
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
