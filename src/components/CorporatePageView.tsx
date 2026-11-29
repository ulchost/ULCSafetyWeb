import React from 'react';
import { ArrowRight, FileText, Phone, ShoppingBag } from 'lucide-react';
import type { CmsPage, SiteSettings } from '../types';
import type { AppRoute } from './Navbar';

interface CorporatePageViewProps {
  pages: CmsPage[];
  activeSlug: string;
  site: SiteSettings;
  onSelectSlug: (slug: string) => void;
  onNavigate: (route: AppRoute, slug?: string) => void;
}

export const CorporatePageView: React.FC<CorporatePageViewProps> = ({
  pages,
  activeSlug,
  site,
  onSelectSlug,
  onNavigate,
}) => {
  const corporatePages = pages.filter((p) => p.slug !== 'ana-sayfa' && p.slug !== 'ulcstore');
  const current =
    pages.find((p) => p.slug === activeSlug) ||
    pages.find((p) => p.slug === 'hizmetlerimiz') ||
    corporatePages[0];

  if (!current) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-600">
        İçerik bulunamadı.
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[70vh] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left CMS Directory */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-display text-sm font-bold text-slate-950 mb-3">
              Kurumsal Sayfalar & Hizmetler
            </h2>
            <nav aria-label="Kurumsal Sayfa Menüsü" className="space-y-1">
              {corporatePages.map((p) => {
                const isSelected = p.slug === current.slug;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (p.section_type === 'legislation') {
                        onNavigate('legislation');
                      } else {
                        onSelectSlug(p.slug);
                      }
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-slate-950 text-white font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{p.menu_label}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="bg-slate-950 text-white rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold">Doğrudan Destek & Keşif</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {site.address}
            </p>
            <div className="font-mono text-sm font-semibold text-amber-400 tabular-nums">
              {site.phone}
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('quote')}
                className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
              >
                Teklif Talep Formu
              </button>
              <button
                type="button"
                onClick={() => onNavigate('store')}
                className="w-full py-2 rounded-lg border border-slate-700 hover:bg-slate-900 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                ULCStore Ürünlerini Gör
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <article className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-6">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
              <span>ULC İş Güvenliği</span>
              <span aria-hidden="true">/</span>
              <span>{current.menu_label}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
              {current.title}
            </h1>
            {current.summary && (
              <p className="text-base text-slate-600 leading-relaxed">{current.summary}</p>
            )}
          </div>

          {current.section_type === 'legal' && (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
              <strong>Bilgilendirme:</strong> Bu sayfadaki metin örnek şablon niteliğindedir ve hukuki onay yerine geçmez. Yayın öncesinde işletmenizin gerçek unvanı, vergi/iletişim bilgileri ve hukuk danışmanınızın değerlendirmesine göre yönetim panelinden güncellenmelidir.
            </div>
          )}

          <div className="prose prose-slate max-w-none text-slate-700 text-sm sm:text-base leading-relaxed whitespace-pre-line">
            {current.content}
          </div>

          {/* Contextual image highlight */}
          {(current.slug.includes('baski') || current.slug.includes('uygulama') || current.slug.includes('hizmet')) && (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/service_print_application_1795913388881.jpg"
                alt="UV Baskı ve İş Güvenliği Levha Üretimi"
                referrerPolicy="no-referrer"
                className="w-full h-64 object-cover"
              />
            </div>
          )}

          {current.slug.includes('kacis') && (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/product_evacuation_plan_1795913389070.jpg"
                alt="Acil Durum ve Kaçış Planı Tasarımı"
                referrerPolicy="no-referrer"
                className="w-full h-64 object-cover"
              />
            </div>
          )}

          <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Yönetim panelinden düzenlenebilir kurumsal sayfa</span>
            </div>
            <div className="flex items-center gap-3">
              <a
                href={`tel:${site.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" /> {site.phone}
              </a>
              <button
                type="button"
                onClick={() => onNavigate('quote')}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
              >
                Bu Hizmet İçin Teklif Al
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
