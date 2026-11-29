import React from 'react';
import { formatTry } from '../../utils/format';

export interface DashboardData {
  kpis: {
    totalSales: number;
    todaySales: number;
    monthSales: number;
    pendingOrders: number;
    awaitingPaymentOrders: number;
    readyToShipOrders: number;
    completedOrders: number;
    activeCustomers: number;
    newCustomers: number;
    pendingJobs: number;
    activeJobs: number;
    completedJobs: number;
    totalCollections: number;
    totalReceivables: number;
    totalExpenses: number;
    cashBalance: number;
    totalProducts: number;
  };
  accounts: Array<{ id: number; name: string; account_type: string; balance: number }>;
  lowStockProducts: Array<{ id: number; name: string; sku: string; stock_qty: number }>;
}

export const AdminDashboardTab: React.FC<{ data: DashboardData | null }> = ({ data }) => {
  if (!data) {
    return <div className="p-8 text-sm text-slate-500">Dashboard verileri yükleniyor...</div>;
  }
  const { kpis, accounts, lowStockProducts } = data;

  const moneyCards = [
    { label: 'Toplam Satış', value: formatTry(kpis.totalSales) },
    { label: 'Bugünkü Satış', value: formatTry(kpis.todaySales) },
    { label: 'Aylık Satış', value: formatTry(kpis.monthSales) },
    { label: 'Toplam Tahsilat', value: formatTry(kpis.totalCollections) },
    { label: 'Toplam Alacak', value: formatTry(kpis.totalReceivables) },
    { label: 'Toplam Giderler', value: formatTry(kpis.totalExpenses) },
    { label: 'Tahakkuk Net Kâr', value: formatTry(kpis.totalSales - kpis.totalExpenses) },
    { label: 'Kasa & Banka Bakiyesi', value: formatTry(kpis.cashBalance) },
  ];

  const opsCards = [
    { label: 'Bekleyen Sipariş', value: kpis.pendingOrders },
    { label: 'Ödeme Bekleyen', value: kpis.awaitingPaymentOrders },
    { label: 'Kargoya Verilecek', value: kpis.readyToShipOrders },
    { label: 'Tamamlanan Sipariş', value: kpis.completedOrders },
    { label: 'Aktif Müşteri', value: kpis.activeCustomers },
    { label: 'Yeni Müşteri (Ay)', value: kpis.newCustomers },
    { label: 'Bekleyen İşler', value: kpis.pendingJobs },
    { label: 'Devam Eden İşler', value: kpis.activeJobs },
    { label: 'Tamamlanan İşler', value: kpis.completedJobs },
    { label: 'Aktif Ürün Sayısı', value: kpis.totalProducts },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-950">Genel Bakış ve İş Özeti</h2>
        <p className="text-xs text-slate-500">Satışlar, ULCStore siparişleri, saha işleri ve ön muhasebe durumu.</p>
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {moneyCards.map((c) => (
          <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
            <div className="text-xs text-slate-500">{c.label}</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-950">{c.value}</div>
          </div>
        ))}
      </div>

      {/* Operational KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {opsCards.map((o) => (
          <div key={o.label} className="bg-white border border-slate-200 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-500 truncate">{o.label}</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-950 mt-1">{o.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Accounts */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-slate-950">Kasa ve Banka Hesapları</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {accounts.map((acc) => (
              <div key={acc.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">{acc.name}</div>
                  <div className="text-slate-500">{acc.account_type === 'cash' ? 'Nakit Kasa' : 'Banka Hesabı'}</div>
                </div>
                <div className="font-mono tabular-nums font-bold text-slate-950">{formatTry(acc.balance)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Stock alerts */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-slate-950">Stok Durumu (Düşük Stok Uyarısı)</h3>
          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Kritik stok seviyesinin altında ürün bulunmuyor.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{p.name}</div>
                    <div className="font-mono text-slate-500">{p.sku}</div>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-amber-700">{p.stock_qty} Adet</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
