import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, PackageCheck, Search, Truck } from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  formatTrDate,
  formatTry,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../utils/format';

interface TrackedOrder {
  order_code: string;
  full_name: string;
  company_name: string;
  city: string;
  district: string;
  items: Array<{ name: string; sku: string; option?: string; unitPrice: number; quantity: number }>;
  subtotal: number;
  vat_total: number;
  shipping_cost: number;
  grand_total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  cargo_company: string;
  cargo_tracking_no: string;
  cargo_tracking_url: string;
  created_at: string;
  updated_at: string;
}

export const OrderTrackingView: React.FC<{ initialOrderCode?: string; initialToken?: string }> = ({
  initialOrderCode = '',
  initialToken = '',
}) => {
  const [orderCode, setOrderCode] = useState(initialOrderCode);
  const [verifier, setVerifier] = useState(initialToken);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const runLookup = useCallback(async (code: string, ver: string) => {
    if (!code.trim() || !ver.trim()) return;
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ order: TrackedOrder }>('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderCode: code, verifier: ver }),
      });
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sipariş sorgulanamadı.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderCode && initialToken) {
      void runLookup(initialOrderCode, initialToken);
    }
  }, [initialOrderCode, initialToken, runLookup]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLookup(orderCode, verifier);
  };

  return (
    <div className="bg-slate-50 min-h-[75vh] py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-amber-700">Güvenli Sipariş Doğrulama</div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
            Sipariş ve Kargo Takibi
          </h1>
          <p className="text-sm text-slate-600">
            Sipariş güvenliğiniz için sipariş kodunuzla birlikte size iletilen takip anahtarını, kayıtlı e-posta adresinizi veya telefon numaranızın son 4 hanesini giriniz.
          </p>
        </div>

        <form onSubmit={handleTrack} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trk-code" className="block text-xs font-medium text-slate-700 mb-1">
                Sipariş Kodu *
              </label>
              <input
                id="trk-code"
                type="text"
                required
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="Örn: ULC-2026-A1B2C3"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="trk-ver" className="block text-xs font-medium text-slate-700 mb-1">
                Doğrulayıcı (Takip Anahtarı / E-posta / Tel Son 4 Hane) *
              </label>
              <input
                id="trk-ver"
                type="text"
                required
                value={verifier}
                onChange={(e) => setVerifier(e.target.value)}
                placeholder="Takip anahtarı veya 4980"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            {loading ? 'Sorgulanıyor...' : 'Siparişi Sorgula'}
          </button>
        </form>

        {order && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs text-slate-500">Sipariş Kodu</span>
                <div className="font-mono text-lg font-bold text-slate-950">{order.order_code}</div>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 block">Sipariş Durumu</span>
                <span className="font-display text-sm font-bold text-amber-700">
                  {ORDER_STATUS_LABELS[order.order_status] || order.order_status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Alıcı & Teslimat</div>
                <div className="font-semibold text-slate-900 mt-0.5">{order.company_name || order.full_name}</div>
                <div className="text-slate-600">{order.district} / {order.city}</div>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Ödeme Bilgisi</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}
                </div>
                <div className="text-slate-600">
                  Durum: {PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Sipariş Tarihi</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">
                  {formatTrDate(order.created_at)}
                </div>
                <div className="text-slate-600 font-mono tabular-nums">
                  Toplam: {formatTry(order.grand_total)}
                </div>
              </div>
            </div>

            {order.cargo_tracking_no && (
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                  <div className="text-xs">
                    <div className="font-bold text-slate-950">{order.cargo_company || 'Kargo Bilgisi'}</div>
                    <div className="font-mono text-slate-700">Takip No: {order.cargo_tracking_no}</div>
                  </div>
                </div>
                {order.cargo_tracking_url && (
                  <a
                    href={order.cargo_tracking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold"
                  >
                    Kargo Firmasında Takip Et <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-slate-700" aria-hidden="true" />
                Sipariş Kalemleri
              </h3>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                {order.items.map((it, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{it.name}</div>
                      <div className="text-slate-500">
                        {it.sku} {it.option ? `· ${it.option}` : ''} · {it.quantity} Adet
                      </div>
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatTry(it.unitPrice * it.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
