import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import type { Category, Product, SiteSettings } from '../types';
import type { AppRoute } from './Navbar';
import { apiRequest } from '../api/client';
import { formatTry } from '../utils/format';

interface HomeViewProps {
  site: SiteSettings;
  categories: Category[];
  products: Product[];
  onNavigate: (route: AppRoute, slug?: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty?: number, option?: string) => void;
  onSelectCategoryStore: (catId: number) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  site,
  categories,
  products,
  onNavigate,
  onSelectProduct,
  onAddToCart,
  onSelectCategoryStore,
}) => {
  const featuredProducts = products.filter((p) => p.is_featured === 1).slice(0, 6);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);

  const [qForm, setQForm] = useState({
    fullName: '',
    companyName: '',
    phone: '',
    email: '',
    serviceType: 'İş Güvenliği Levhaları ve Yönlendirme',
    description: '',
    contactPreference: 'Telefon',
  });
  const [qSubmitting, setQSubmitting] = useState(false);
  const [qError, setQError] = useState('');
  const [qSuccess, setQSuccess] = useState('');

  const submitQuickQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setQError('');
    setQSuccess('');
    setQSubmitting(true);
    try {
      const res = await apiRequest<{ quoteCode: string; message: string }>('/api/quotes', {
        method: 'POST',
        body: JSON.stringify(qForm),
      });
      setQSuccess(`${res.quoteCode} — ${res.message}`);
      setQForm({
        fullName: '',
        companyName: '',
        phone: '',
        email: '',
        serviceType: 'İş Güvenliği Levhaları ve Yönlendirme',
        description: '',
        contactPreference: 'Telefon',
      });
    } catch (err) {
      setQError(err instanceof Error ? err.message : 'Teklif gönderilemedi.');
    } finally {
      setQSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${site.whatsapp || '905527084980'}?text=${encodeURIComponent(
    'Merhaba, iş güvenliği levhaları / KKD / kaçış planı hakkında bilgi almak istiyorum.'
  )}`;

  const servicesList = [
    {
      num: '01.',
      title: 'İş Güvenliği Levhaları',
      desc: 'Yasaklayıcı, uyarıcı, zorunluluk, yangın ve fotolümenli tahliye levhalarında UV dayanımlı üretim.',
      slug: 'is-guvenligi-levhalari',
    },
    {
      num: '02.',
      title: 'Acil Durum ve Kaçış Planları',
      desc: 'Kat krokisi üzerinden CAD çizim, pleksi/alüminyum kasa baskı ve standartlara uygun montaj.',
      slug: 'acil-durum-ve-kacis-planlari',
    },
    {
      num: '03.',
      title: 'İş Güvenliği Ekipman ve Formları',
      desc: 'CE belgeli KKD setleri ile işletmenize özel logolu zimmet, eğitim ve saha kontrol formları.',
      slug: 'is-guvenligi-formlari',
    },
    {
      num: '04.',
      title: 'Tasarım, Baskı ve Uygulama',
      desc: 'Adıyaman Merkez ve çevre illerde yerinde keşif, özel tabela tasarımı ve saha uygulama ekibi.',
      slug: 'uygulama-hizmetleri',
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* 1. Corporate Hero Split */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                <span>Adıyaman Merkez</span>
                <span aria-hidden="true">·</span>
                <span>Tüm Türkiye’ye Sevkiyat</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="basis-full sm:basis-auto">Tasarım, Baskı ve Uygulama</span>
              </div>

              <h1
                className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.12] max-w-2xl"
                style={{ textWrap: 'balance' }}
              >
                İşyeriniz İçin Mevzuata Uygun Güvenlik Levhaları, Ekipman ve Kaçış Planları
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {site.openingMessage ||
                  'ULC İş Güvenliği; fabrika, şantiye, okul, sağlık kuruluşu ve tüm işletmeler için yönlendirme tabelaları, KKD ekipmanları, kat kaçış krokileri ve saha uygulama hizmetlerini tek çatı altında sunar.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('quote')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap"
                >
                  Ücretsiz Keşif ve Teklif Al
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('store')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  ULCStore Mağazasına Git
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-6 text-sm text-slate-600">
                <a
                  href={`tel:${site.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 hover:text-slate-950 font-medium"
                >
                  <Phone className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  <span className="tabular-nums">{site.phone}</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 hover:text-emerald-700 font-medium"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>WhatsApp Destek</span>
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('legislation')}
                  className="inline-flex items-center gap-1.5 text-slate-700 hover:text-slate-950 underline underline-offset-4"
                >
                  6331 Sayılı Kanun ve İSG Sınıfları
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_safety_engineer_1795913387592.jpg"
                  alt="Endüstriyel tesis iş güvenliği zemin işaretleme ve güvenlik levhaları"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-5 text-white">
                  <p className="text-xs font-medium text-amber-400">Anahtar Teslim İSG Uygulama</p>
                  <p className="text-sm font-semibold mt-0.5">
                    Keşif, Grafik Tasarım, UV Baskı ve Yerinde Montaj
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Services Strip below Hero */}
          <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {servicesList.map((srv) => (
              <div key={srv.num} className="space-y-2">
                <div className="font-mono text-xs font-semibold text-amber-600">{srv.num}</div>
                <h2 className="font-display text-base font-bold text-slate-950">{srv.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{srv.desc}</p>
                <button
                  type="button"
                  onClick={() => onNavigate('page', srv.slug)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-amber-600 pt-1"
                >
                  Detayları İncele <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Kurumsal Yetkinlik & Hizmet Alanları */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
              Kurumsal Çözümler
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 mt-1">
              Neden ULC İş Güvenliği?
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            Standart levha tedarikinden işletmenize özel mimari kaçış planı çizimine ve saha montajına kadar tek muhatapla çalışın.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-2">
            <div className="p-6 sm:p-8 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-xs font-medium text-slate-500">Özel Proje & Baskı</span>
                <h3 className="font-display text-xl font-bold text-slate-950">
                  Kat Bazlı Acil Durum ve Kaçış Planları
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  İşyerinizin mimari krokisini temel alarak toplanma alanları, yangın tüpleri ve tahliye yönlerini yüksek okunaklı pleksi veya alüminyum panolara uyguluyoruz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('page', 'acil-durum-ve-kacis-planlari')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-950 hover:text-amber-600"
              >
                Kaçış Planı Hizmetimiz <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="h-56 sm:h-auto bg-slate-100">
              <img
                src="/src/assets/images/product_evacuation_plan_1795913389070.jpg"
                alt="Acil durum kat kaçış planı pleksi panosu"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-950 text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Sektörel Uygulama Alanları</span>
              </div>
              <h3 className="font-display text-xl font-bold">
                Fabrika, Şantiye, Okul, Hastane ve Kamu Kurumlarına Özel Üretim
              </h3>
              <ul className="space-y-2 text-sm text-slate-300 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>UV flatbed baskı ile solmaya karşı uzun ömür</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Firma logolu İSG formları ve talimat panoları</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Adıyaman ve bölge illerde yerinde keşif & montaj</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-colors"
            >
              Tüm Hizmetleri Görüntüle
            </button>
          </div>
        </div>
      </section>

      {/* 3. ULCStore Öne Çıkan Ürünler & Kategoriler */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">ULCStore</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 mt-1">
                Öne Çıkan Ürün ve Paketler
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-950 hover:text-amber-600 whitespace-nowrap"
            >
              Tüm Mağazayı Gör ({products.length} Ürün) <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Category quick route row */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
            {categories.slice(0, 8).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategoryStore(cat.id)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-xs font-medium text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayProducts.map((product) => {
              const effectivePrice =
                product.discount_price && product.discount_price > 0 ? product.discount_price : product.price;
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left"
                  >
                    <img
                      src={product.image_url || '/src/assets/images/product_safety_signs_1795913387455.jpg'}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </button>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>{product.category_name || 'ULCStore'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{product.code}</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-950 leading-snug">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left hover:text-amber-600 transition-colors"
                        >
                          {product.name}
                        </button>
                      </h3>
                      <p className="text-xs text-slate-500">
                        {product.dimensions} · {product.material}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-mono tabular-nums text-base font-bold text-slate-950">
                          {formatTry(effectivePrice)}
                        </div>
                        {product.discount_price && product.discount_price > 0 ? (
                          <div className="font-mono tabular-nums text-xs text-slate-400 line-through">
                            {formatTry(product.price)}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">+%{product.vat_rate} KDV</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddToCart(product, 1)}
                        className="px-3.5 py-2 rounded-lg bg-slate-950 hover:bg-amber-500 hover:text-slate-950 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        Sepete Ekle
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. İletişim ve Hızlı Teklif Talep Alanı */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">İletişim & Keşif</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 mt-1">
                İşletmenize Özel Teklif Alın
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Toplu levha siparişleri, özel ölçülü şantiye tabelaları, kat bazlı acil durum kaçış planları veya KKD ekipman ihtiyaçlarınız için aynı gün fiyat teklifi hazırlıyoruz.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500">Adres</div>
                  <div className="text-sm font-medium text-slate-900">{site.address}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500">Telefon & Sipariş Hattı</div>
                  <a href={`tel:${site.phone.replace(/\s+/g, '')}`} className="text-sm font-bold text-slate-950 tabular-nums">
                    {site.phone}
                  </a>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={`tel:${site.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" /> Hemen Ara
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" /> WhatsApp Mesaj
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h3 className="font-display text-lg font-bold text-slate-950 mb-4">Hızlı Teklif Talep Formu</h3>
            <form onSubmit={submitQuickQuote} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hq-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Ad Soyad *
                  </label>
                  <input
                    id="hq-name"
                    type="text"
                    required
                    value={qForm.fullName}
                    onChange={(e) => setQForm({ ...qForm, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-amber-500"
                    placeholder="Adınız Soyadınız"
                  />
                </div>
                <div>
                  <label htmlFor="hq-company" className="block text-xs font-medium text-slate-700 mb-1">
                    Firma / Kurum Adı
                  </label>
                  <input
                    id="hq-company"
                    type="text"
                    value={qForm.companyName}
                    onChange={(e) => setQForm({ ...qForm, companyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-amber-500"
                    placeholder="Örn: Kaya Tekstil A.Ş."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hq-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    Telefon *
                  </label>
                  <input
                    id="hq-phone"
                    type="tel"
                    required
                    value={qForm.phone}
                    onChange={(e) => setQForm({ ...qForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-amber-500"
                    placeholder="05XX XXX XX XX"
                  />
                </div>
                <div>
                  <label htmlFor="hq-email" className="block text-xs font-medium text-slate-700 mb-1">
                    E-posta
                  </label>
                  <input
                    id="hq-email"
                    type="email"
                    value={qForm.email}
                    onChange={(e) => setQForm({ ...qForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-amber-500"
                    placeholder="ornek@firma.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="hq-service" className="block text-xs font-medium text-slate-700 mb-1">
                  Talep Edilen Hizmet / Ürün Grubu *
                </label>
                <select
                  id="hq-service"
                  value={qForm.serviceType}
                  onChange={(e) => setQForm({ ...qForm, serviceType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-amber-500"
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
                <label htmlFor="hq-desc" className="block text-xs font-medium text-slate-700 mb-1">
                  Talep Detayı (Adet, Ölçü, Tesis Alanı vb.) *
                </label>
                <textarea
                  id="hq-desc"
                  required
                  rows={3}
                  value={qForm.description}
                  onChange={(e) => setQForm({ ...qForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-amber-500"
                  placeholder="İhtiyacınız olan levha adetleri, kaçış planı kat sayısı veya saha bilgilerini yazınız..."
                />
              </div>

              {qError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {qError}
                </div>
              )}
              {qSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                  {qSuccess}
                </div>
              )}

              <div className="flex items-center justify-between gap-4 pt-1">
                <span className="text-xs text-slate-500">Dosya eklemek için detaylı teklif sayfasını kullanabilirsiniz.</span>
                <button
                  type="submit"
                  disabled={qSubmitting}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap"
                >
                  {qSubmitting ? 'Gönderiliyor...' : 'Teklif Talebi Gönder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
