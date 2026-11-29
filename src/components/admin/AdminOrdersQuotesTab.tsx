import React, { useState } from 'react';
import type { OrderRecord, QuoteRecord } from '../../types';
import { apiRequest } from '../../api/client';
import {
  formatTrDate,
  formatTry,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  QUOTE_STATUS_LABELS,
} from '../../utils/format';

interface AdminOrdersQuotesTabProps {
  orders: OrderRecord[];
  quotes: QuoteRecord[];
  onRefresh: () => void;
}

export const AdminOrdersQuotesTab: React.FC<AdminOrdersQuotesTabProps> = ({
  orders,
  quotes,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'orders' | 'quotes'>('orders');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [orderEdit, setOrderEdit] = useState({
    order_status: '',
    payment_status: '',
    cargo_company: '',
    cargo_tracking_no: '',
    cargo_tracking_url: '',
    sendNotification: true,
  });
  const [convertAmount, setConvertAmount] = useState('0');
  const [notice, setNotice] = useState('');

  const openOrder = (o: OrderRecord) => {
    setSelectedOrder(o);
    setOrderEdit({
      order_status: o.order_status,
      payment_status: o.payment_status,
      cargo_company: o.cargo_company || 'Yurtiçi Kargo',
      cargo_tracking_no: o.cargo_tracking_no || '',
      cargo_tracking_url: o.cargo_tracking_url || '',
      sendNotification: true,
    });
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    await apiRequest(`/api/admin/orders/${selectedOrder.id}`, {
      method: 'PATCH',
      body: JSON.stringify(orderEdit),
    });
    setNotice(`${selectedOrder.order_code} güncellendi.`);
    setSelectedOrder(null);
    onRefresh();
  };

  const handleQuoteStatus = async (id: number, status: string) => {
    await apiRequest(`/api/admin/quotes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    onRefresh();
  };

  const handleConvertQuote = async (id: number, targetType: 'job' | 'sale') => {
    const res = await apiRequest<{ jobCode?: string; saleCode?: string }>(`/api/admin/quotes/${id}/convert`, {
      method: 'POST',
      body: JSON.stringify({ targetType, amount: Number(convertAmount) || 0 }),
    });
    setNotice(
      targetType === 'job'
        ? `Teklif iş kaydına dönüştürüldü: ${res.jobCode}`
        : `Teklif satış kaydına dönüştürüldü: ${res.saleCode}`
    );
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
              tab === 'orders' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            Siparişler & Kargo ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('quotes')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
              tab === 'quotes' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            Teklif Talepleri ({quotes.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      {tab === 'orders' ? (
        <div className="space-y-6">
          {selectedOrder && (
            <form onSubmit={handleUpdateOrder} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-950">
                  Sipariş & Kargo Güncelle: <span className="font-mono">{selectedOrder.order_code}</span>
                </h3>
                <button type="button" onClick={() => setSelectedOrder(null)} className="text-xs text-slate-500">
                  Kapat
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Sipariş Durumu</label>
                  <select
                    value={orderEdit.order_status}
                    onChange={(e) => setOrderEdit({ ...orderEdit, order_status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ödeme Durumu</label>
                  <select
                    value={orderEdit.payment_status}
                    onChange={(e) => setOrderEdit({ ...orderEdit, payment_status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kargo Firması</label>
                  <input
                    type="text"
                    value={orderEdit.cargo_company}
                    onChange={(e) => setOrderEdit({ ...orderEdit, cargo_company: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kargo Takip No</label>
                  <input
                    type="text"
                    value={orderEdit.cargo_tracking_no}
                    onChange={(e) => setOrderEdit({ ...orderEdit, cargo_tracking_no: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <input
                  type="url"
                  placeholder="Kargo Takip Bağlantısı (https://...)"
                  value={orderEdit.cargo_tracking_url}
                  onChange={(e) => setOrderEdit({ ...orderEdit, cargo_tracking_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={orderEdit.sendNotification}
                    onChange={(e) => setOrderEdit({ ...orderEdit, sendNotification: e.target.checked })}
                  />
                  Müşteriye SMS ve E-posta bilgilendirme kaydı oluştur
                </label>
              </div>
              <button type="submit" className="px-5 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
                Siparişi Güncelle
              </button>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Sipariş Kodu</th>
                  <th className="py-3 px-4">Müşteri</th>
                  <th className="py-3 px-4">Tarih</th>
                  <th className="py-3 px-4">Ödeme</th>
                  <th className="py-3 px-4">Durum</th>
                  <th className="py-3 px-4 text-right">Tutar</th>
                  <th className="py-3 px-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">Henüz sipariş bulunmuyor.</td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-950">{o.order_code}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{o.company_name || o.full_name}</div>
                        <div className="text-slate-500">{o.phone}</div>
                      </td>
                      <td className="py-3 px-4 font-mono">{formatTrDate(o.created_at)}</td>
                      <td className="py-3 px-4">
                        <div>{PAYMENT_METHOD_LABELS[o.payment_method] || o.payment_method}</div>
                        <div className="text-slate-500">{PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {ORDER_STATUS_LABELS[o.order_status] || o.order_status}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                        {formatTry(o.grand_total)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openOrder(o)}
                          className="px-3 py-1.5 rounded-md bg-slate-950 text-white text-[11px] font-semibold"
                        >
                          Yönet / Kargo
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-slate-700">Dönüştürme Bedeli (TL):</span>
            <input
              type="number"
              value={convertAmount}
              onChange={(e) => setConvertAmount(e.target.value)}
              className="w-32 px-3 py-1.5 rounded-lg border border-slate-300 font-mono"
            />
            <span className="text-slate-500">Teklifi işe veya satışa dönüştürürken başlangıç tutarı olarak kullanılır.</span>
          </div>

          <div className="space-y-3">
            {quotes.map((q) => (
              <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-amber-700">{q.quote_code}</span>
                    <h3 className="font-display text-base font-bold text-slate-950">
                      {q.company_name ? `${q.company_name} — ${q.full_name}` : q.full_name}
                    </h3>
                    <div className="text-xs text-slate-500">
                      {q.phone} {q.email ? `· ${q.email}` : ''} · {q.service_type}
                    </div>
                  </div>
                  <select
                    aria-label={`Teklif durumu ${q.quote_code}`}
                    value={q.status}
                    onChange={(e) => handleQuoteStatus(q.id, e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                  >
                    {Object.entries(QUOTE_STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{q.description}</p>
                {q.status !== 'converted' && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleConvertQuote(q.id, 'job')}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                    >
                      İş Kaydına Dönüştür
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConvertQuote(q.id, 'sale')}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold"
                    >
                      Satış Kaydına Dönüştür
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
