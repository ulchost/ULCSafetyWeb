import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  calculateCustomerLedger,
  calculateJobFinancials,
  calculateProfitLossSummary,
  generateSecureOrderCode,
  generateTrackingToken,
  maskTcKimlik,
} from './accounting';

test('calculateOrderTotals computes KDV, free shipping threshold, and discounts accurately', () => {
  const res1 = calculateOrderTotals(
    [
      { productId: 1, name: 'Uyarı Levhası', unitPrice: 100, vatRate: 20, quantity: 2 },
      { productId: 2, name: 'Baret', unitPrice: 250, vatRate: 10, quantity: 1 },
    ],
    { flatRate: 85, freeThreshold: 1500 },
    0
  );
  // subtotal: 200 + 250 = 450; vat: 40 + 25 = 65; shipping: 85 -> 600
  assert.equal(res1.subtotal, 450);
  assert.equal(res1.vatTotal, 65);
  assert.equal(res1.shippingCost, 85);
  assert.equal(res1.grandTotal, 600);

  const resFree = calculateOrderTotals(
    [{ productId: 3, name: 'Toplu Levha Seti', unitPrice: 2000, vatRate: 20, quantity: 1 }],
    { flatRate: 85, freeThreshold: 1500 },
    100
  );
  // pre-shipping = 2400 - 100 = 2300 >= 1500 -> shipping 0
  assert.equal(resFree.shippingCost, 0);
  assert.equal(resFree.grandTotal, 2300);
});

test('calculateCustomerLedger preserves balance integrity with reversed sales and collections', () => {
  const ledger = calculateCustomerLedger(
    [
      { totalAmount: 5000, status: 'active' },
      { totalAmount: 1200, status: 'reversed' },
      { totalAmount: 1500, status: 'active' },
    ],
    [
      { amount: 3000, status: 'active' },
      { amount: 500, status: 'reversed' },
    ]
  );

  assert.equal(ledger.totalSales, 6500);
  assert.equal(ledger.totalCollections, 3000);
  assert.equal(ledger.remainingBalance, 3500);
  assert.equal(ledger.reversedSalesTotal, 1200);
  assert.equal(ledger.reversedCollectionsTotal, 500);
});

test('calculateJobFinancials computes remaining balance and gross margin', () => {
  const job = calculateJobFinancials(18500, 10000, 4200);
  assert.equal(job.remainingBalance, 8500);
  assert.equal(job.grossMargin, 14300);
});

test('calculateProfitLossSummary computes accrual and cash-flow figures transparently', () => {
  const pl = calculateProfitLossSummary([10000, 5000], [8000, 2000], [3500, 1500]);
  assert.equal(pl.grossSalesRevenue, 15000);
  assert.equal(pl.collectedCashRevenue, 10000);
  assert.equal(pl.totalExpenses, 5000);
  assert.equal(pl.accrualNetProfit, 10000);
  assert.equal(pl.cashFlowNet, 5000);
  assert.ok(pl.methodologyNote.includes('Ön muhasebe özeti'));
});

test('tracking tokens and order codes are unique and non-sequential, and TC kimlik masks properly', () => {
  const t1 = generateTrackingToken();
  const t2 = generateTrackingToken();
  assert.notEqual(t1, t2);
  assert.equal(t1.length, 16);

  const c1 = generateSecureOrderCode();
  const c2 = generateSecureOrderCode();
  assert.notEqual(c1, c2);
  assert.match(c1, /^ULC-\d{4}-[0-9A-F]{6}$/);

  assert.equal(maskTcKimlik('12345678901'), '123*****901');
  assert.equal(maskTcKimlik('invalid'), '');
});
