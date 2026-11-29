import React, { useState } from 'react';
import { CheckCircle2, FileUp, Phone } from 'lucide-react';
import type { SiteSettings } from '../types';
import { apiRequest } from '../api/client';

interface QuoteViewProps {
  site: SiteSettings;
}

export const QuoteView: React.FC<QuoteViewProps> = ({ site }) => {
  const [form, setForm] = useState({
    fullName: '',
    companyName: '',
    phone: '',
    email: '',
    serviceType: 'İş Güvenliği Levhaları ve Yönlendirme',
    productInterest: '',
    description: '',
    attachmentName: '',
    contactPreference: 'Telefon',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ quoteCode: string; message: string } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setForm((prev) => ({ ...prev, attachmentName: `${file.name} (${Math.round(file.size / 1024)} KB)` }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ quoteCode: string; message: string }>('/api/quotes', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setResult(res);
      setForm({
        fullName: '',
        companyName: '',
        phone: '',
        email: '',
        serviceType: 'İş Güvenliği Levhaları ve Yönlendirme',
        productInterest: '',
        description: '',
        attachmentName: '',
        contactPreference: 'Telefon',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Teklif gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[75vh] py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-amber-700">Kurumsal Fiyat Teklifi & Keşif</div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
            Teklif Talep Formu
          </h1>
          <p className="text-sm text-slate-600">
            Toplu levha alımı, özel ölçülü şantiye tabelası, acil durum kaçış planı çizimi veya yerinde montaj talepleriniz için formu doldurun.
          </p>
        </div>

        {result ? (
          <div className="bg-white border border-emerald-200 rounded-xl p-8 space-y-4">
            <div className="flex items-center gap-3 text-emerald-700">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-slate-950">Teklif Talebiniz Alındı</h2>
            </div>
            <p className="text-sm text-slate-700">{result.message}</p>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 inline-block">
              <span className="text-xs text-slate-500 block">Teklif Referans Kodu</span>
              <span className="font-mono text-lg font-bold text-slate-950">{result.quoteCode}</span>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-semibold"
              >
                Yeni Teklif Talebi Oluştur
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qt-name" className="block text-xs font-medium text-slate-700 mb-1">Ad Soyad *</label>
                <input
                  id="qt-name"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="qt-company" className="block text-xs font-medium text-slate-700 mb-1">Firma / Kurum Adı</label>
                <input
                  id="qt-company"
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qt-phone" className="block text-xs font-medium text-slate-700 mb-1">Telefon *</label>
                <input
                  id="qt-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="05XX XXX XX XX"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="qt-email" className="block text-xs font-medium text-slate-700 mb-1">E-posta</label>
                <input
                  id="qt-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qt-service" className="block text-xs font-medium text-slate-700 mb-1">Talep Edilen Hizmet *</label>
                <select
                  id="qt-service"
                  value={form.serviceType}
                  onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option>İş Güvenliği Levhaları ve Yönlendirme</option>
                  <option>Acil Durum ve Kaçış Planları</option>
                  <option>İş Güvenliği Ekipmanları (KKD)</option>
                  <option>İş Güvenliği Form ve Dokümanları</option>
                  <option>Tasarım, Baskı ve Yerinde Uygulama</option>
                  <option>İş Güvenliği Danışmanlığı</option>
                </select>
              </div>
              <div>
                <label htmlFor="qt-pref" className="block text-xs font-medium text-slate-700 mb-1">İletişim Tercihi</label>
                <select
                  id="qt-pref"
                  value={form.contactPreference}
                  onChange={(e) => setForm({ ...form, contactPreference: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="Telefon">Telefon ile Aranmak İstiyorum</option>
                  <option value="WhatsApp">WhatsApp Üzerinden Dönüş</option>
                  <option value="E-posta">E-posta ile Yazılı Teklif</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="qt-prod" className="block text-xs font-medium text-slate-700 mb-1">İlgilenilen Ürün / Ölçü (Opsiyonel)</label>
              <input
                id="qt-prod"
                type="text"
                value={form.productInterest}
                onChange={(e) => setForm({ ...form, productInterest: e.target.value })}
                placeholder="Örn: 50x70 Pleksi Kaçış Planı (4 adet), 35x50 Dekota Uyarı Levhası (40 adet)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="qt-desc" className="block text-xs font-medium text-slate-700 mb-1">Açıklama & Saha Bilgileri *</label>
              <textarea
                id="qt-desc"
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Projeniz, adres/ilçe ve teslimat beklentiniz hakkında bilgi veriniz..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="qt-file" className="block text-xs font-medium text-slate-700 mb-1">
                Kroki / Liste / Görsel Dosyası (Opsiyonel)
              </label>
              <div className="flex items-center gap-3">
                <label
                  htmlFor="qt-file"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 cursor-pointer"
                >
                  <FileUp className="w-4 h-4" aria-hidden="true" />
                  Dosya Seç (PDF, DWG, PNG, JPG)
                </label>
                <input id="qt-file" type="file" onChange={handleFileChange} className="sr-only" />
                {form.attachmentName && <span className="text-xs text-slate-600">{form.attachmentName}</span>}
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <a
                href={`tel:${site.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-950"
              >
                <Phone className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                Acil talepler için: <span className="tabular-nums">{site.phone}</span>
              </a>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-sm font-bold"
              >
                {submitting ? 'Kaydediliyor...' : 'Teklif Talebini Gönder'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
