import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Landmark, Shield } from 'lucide-react';
import type { AuthUser, CargoConfig, CartItem, PublicPaymentConfig } from '../types';
import { apiRequest } from '../api/client';
import { formatTry } from '../utils/format';

interface CheckoutViewProps {
  items: CartItem[];
  cargo: CargoConfig;
  payment: PublicPaymentConfig;
  authUser: AuthUser | null;
  onOrderSuccess: (orderCode: string, trackingToken: string) => void;
  onClearCart: () => void;
  onBackToStore: () => void;
}

interface CreatedOrderReceipt {
  orderCode: string;
  trackingToken: string;
  grandTotal: number;
  subtotal: number;
  vatTotal: number;
  shippingCost: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  cargo,
  payment,
  authUser,
  onOrderSuccess,
  onClearCart,
  onBackToStore,
}) => {
  const [form, setForm] = useState({
    fullName: authUser?.fullName || '',
    companyName: '',
    phone: '',
    email: authUser?.email || '',
    address: '',
    city: 'Adıyaman',
    district: 'Merkez',
    taxOffice: '',
    taxNo: '',
    orderNote: '',
    paymentMethod: payment.bankTransferEnabled ? 'bank_transfer' : 'credit_card',
    testCardAccepted: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<CreatedOrderReceipt | null>(null);

  let subtotal = 0;
  let vatTotal = 0;
  for (const it of items) {
    const unit =
      it.product.discount_price && it.product.discount_price > 0
        ? it.product.discount_price
        : it.product.price;
    const net = unit * it.quantity;
    subtotal += net;
    vatTotal += net * ((it.product.vat_rate || 20) / 100);
  }
  const preShipping = subtotal + vatTotal;
  const shippingCost =
    preShipping <= 0
      ? 0
      : cargo.freeThreshold > 0 && preShipping >= cargo.freeThreshold
        ? 0
        : cargo.flatRate;
  const grandTotal = preShipping + shippingCost;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.paymentMethod === 'credit_card' && !form.testCardAccepted) {
      setError('Kredi kartı test modu onay kutusunu işaretleyiniz veya Havale/EFT seçiniz.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        items: items.map((it) => ({
          productId: it.product.id,
          quantity: it.quantity,
          option: it.option,
        })),
      };
      const res = await apiRequest<CreatedOrderReceipt>('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setReceipt(res);
      onClearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sipariş oluşturulamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="bg-slate-50 min-h-[75vh] py-12">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="w-8 h-8 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-950">
                Siparişiniz Oluşturuldu
              </h1>
              <p className="text-xs text-slate-500">
                Sipariş bilgileriniz ve takip anahtarınız aşağıda yer almaktadır.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 block">Sipariş Kodu</span>
              <span className="font-mono text-lg font-bold text-slate-950">{receipt.orderCode}</span>
            </div>
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
              <span className="text-xs text-amber-800 block">Güvenli Takip Anahtarı</span>
              <span className="font-mono text-lg font-bold text-slate-950">{receipt.trackingToken}</span>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Toplam Tutar</span>
              <span className="font-mono font-bold text-slate-950 tabular-nums">{formatTry(receipt.grandTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ödeme Durumu</span>
              <span className="font-semibold text-slate-900">
                {receipt.paymentStatus === 'paid' ? 'Ödendi (Test Modu)' : 'Ödeme Bekliyor'}
              </span>
            </div>
          </div>

          {receipt.paymentMethod === 'bank_transfer' && payment.bankAccounts.length > 0 && (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-950">Havale / EFT Hesap Bilgileri</div>
              {payment.bankAccounts.map((b) => (
                <div key={b.id} className="space-y-0.5">
                  <div className="font-semibold text-slate-800">{b.bankName} — {b.accountHolder}</div>
                  <div className="font-mono text-slate-950 font-bold">{b.iban}</div>
                  <div className="text-slate-600">{b.description} ({receipt.orderCode})</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onOrderSuccess(receipt.orderCode, receipt.trackingToken)}
              className="px-5 py-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold"
            >
              Siparişi Takip Et
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50"
            >
              Mağazaya Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-base font-semibold text-slate-800">Sepetiniz boş görünüyor.</p>
        <button
          type="button"
          onClick={onBackToStore}
          className="px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-bold"
        >
          ULCStore’a Dön
        </button>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[75vh] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <div className="text-xs font-semibold text-amber-700">
              {authUser ? `Üye Olarak Hızlı Sipariş (${authUser.fullName})` : 'Üye Olmadan Hızlı Satış (Misafir Sipariş)'}
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-950 mt-0.5">
              Teslimat ve Ödeme Bilgileri
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-name" className="block text-xs font-medium text-slate-700 mb-1">Ad Soyad *</label>
              <input
                id="chk-name"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="chk-phone" className="block text-xs font-medium text-slate-700 mb-1">Telefon *</label>
              <input
                id="chk-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="05XX XXX XX XX"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-email" className="block text-xs font-medium text-slate-700 mb-1">E-posta *</label>
              <input
                id="chk-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="chk-company" className="block text-xs font-medium text-slate-700 mb-1">Firma Adı (İsteğe Bağlı)</label>
              <input
                id="chk-company"
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="chk-addr" className="block text-xs font-medium text-slate-700 mb-1">Teslimat Adresi *</label>
            <textarea
              id="chk-addr"
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-city" className="block text-xs font-medium text-slate-700 mb-1">İl *</label>
              <input
                id="chk-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="chk-dist" className="block text-xs font-medium text-slate-700 mb-1">İlçe *</label>
              <input
                id="chk-dist"
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-taxo" className="block text-xs font-medium text-slate-700 mb-1">Vergi Dairesi (Fatura İçin)</label>
              <input
                id="chk-taxo"
                type="text"
                value={form.taxOffice}
                onChange={(e) => setForm({ ...form, taxOffice: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="chk-taxn" className="block text-xs font-medium text-slate-700 mb-1">Vergi / TC No (İsteğe Bağlı)</label>
              <input
                id="chk-taxn"
                type="text"
                value={form.taxNo}
                onChange={(e) => setForm({ ...form, taxNo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="chk-note" className="block text-xs font-medium text-slate-700 mb-1">Sipariş Notu</label>
            <input
              id="chk-note"
              type="text"
              value={form.orderNote}
              onChange={(e) => setForm({ ...form, orderNote: e.target.value })}
              placeholder="Özel ölçü, levha üzerine yazılacak firma bilgisi vb."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          {/* Payment Selection */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h2 className="font-display text-base font-bold text-slate-950">Ödeme Yöntemi</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {payment.bankTransferEnabled && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, paymentMethod: 'bank_transfer' })}
                  className={`p-3.5 rounded-xl border text-left space-y-1 transition-colors ${
                    form.paymentMethod === 'bank_transfer'
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Landmark className="w-4 h-4 text-slate-800" aria-hidden="true" />
                  <div className="text-xs font-bold text-slate-950">Havale / EFT</div>
                  <div className="text-[11px] text-slate-600">Ödeme onayı sonrası sevk</div>
                </button>
              )}

              {payment.creditCardEnabled && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, paymentMethod: 'credit_card' })}
                  className={`p-3.5 rounded-xl border text-left space-y-1 transition-colors ${
                    form.paymentMethod === 'credit_card'
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-slate-800" aria-hidden="true" />
                  <div className="text-xs font-bold text-slate-950">Kredi Kartı</div>
                  <div className="text-[11px] text-slate-600">
                    {payment.creditCardProvider.toUpperCase()} ({payment.creditCardMode === 'test' ? 'Test Modu' : 'Canlı'})
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'alternative' })}
                className={`p-3.5 rounded-xl border text-left space-y-1 transition-colors ${
                  form.paymentMethod === 'alternative'
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Shield className="w-4 h-4 text-slate-800" aria-hidden="true" />
                <div className="text-xs font-bold text-slate-950">Kurumsal Cari</div>
                <div className="text-[11px] text-slate-600">Onaylı firmalar için</div>
              </button>
            </div>

            {form.paymentMethod === 'bank_transfer' && payment.bankAccounts.length > 0 && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="font-semibold text-slate-900">{payment.bankAccounts[0].bankName}</div>
                <div className="font-mono font-bold text-slate-950">{payment.bankAccounts[0].iban}</div>
                <div className="text-slate-600">{payment.bankAccounts[0].instructions}</div>
              </div>
            )}

            {form.paymentMethod === 'credit_card' && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2.5">
                <p className="text-slate-700 leading-relaxed">
                  <strong>Güvenlik ve Entegrasyon Notu:</strong> Kredi kartı bilgileri sistem veritabanında kesinlikle saklanmaz. {payment.cardNote}
                </p>
                <label className="flex items-center gap-2 font-medium text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.testCardAccepted}
                    onChange={(e) => setForm({ ...form, testCardAccepted: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  {payment.creditCardMode === 'test'
                    ? 'Sanal POS test modu simülasyonuyla siparişi onaylıyorum'
                    : 'Ödeme sağlayıcısı yönlendirmesini onaylıyorum'}
                </label>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-sm font-bold transition-colors"
          >
            {submitting ? 'Sipariş Kaydediliyor...' : `Siparişi Onayla (${formatTry(grandTotal)})`}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-950 border-b border-slate-100 pb-3">
            Sipariş Özeti
          </h2>
          <div className="space-y-3 text-xs">
            {items.map((it) => {
              const unit =
                it.product.discount_price && it.product.discount_price > 0
                  ? it.product.discount_price
                  : it.product.price;
              return (
                <div key={`${it.product.id}-${it.option}`} className="flex justify-between gap-3">
                  <div className="text-slate-700">
                    <span className="font-semibold text-slate-900">{it.product.name}</span>
                    <span className="block text-slate-500">
                      {it.quantity} Adet {it.option ? `· ${it.option}` : ''}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                    {formatTry(unit * it.quantity)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Ara Toplam</span>
              <span className="font-mono tabular-nums">{formatTry(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>KDV</span>
              <span className="font-mono tabular-nums">{formatTry(vatTotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Kargo</span>
              <span className="font-mono tabular-nums">
                {shippingCost === 0 ? 'Ücretsiz' : formatTry(shippingCost)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-950">
              <span>Toplam</span>
              <span className="font-mono tabular-nums">{formatTry(grandTotal)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
