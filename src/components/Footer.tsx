import React from 'react';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import type { CmsPage, SiteSettings } from '../types';
import type { AppRoute } from './Navbar';
import { BrandMark } from './BrandMark';

interface FooterProps {
  site: SiteSettings;
  pages: CmsPage[];
  onNavigate: (route: AppRoute, slug?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ site, pages, onNavigate }) => {
  const corporateLinks = pages.filter((p) => p.show_in_menu && p.section_type === 'corporate').slice(0, 7);
  const legalLinks = pages.filter((p) => p.section_type === 'legal');

  const whatsappUrl = `https://wa.me/${site.whatsapp || '905527084980'}?text=${encodeURIComponent(
    'Merhaba, ULC İş Güvenliği ürün ve hizmetleri hakkında bilgi ve teklif almak istiyorum.'
  )}`;

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand & Address */}
        <div className="space-y-4">
          <div className="inline-flex items-center bg-white rounded-lg px-3 py-2">
            <BrandMark siteName={site.siteName} compact />
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">{site.footerText || site.siteDescription}</p>
          <div className="space-y-2 text-sm">
            <a
              href={`tel:${site.phone.replace(/\s+/g, '')}`}
              className="flex items-center gap-2 text-slate-200 hover:text-amber-400 transition-colors"
            >
              <Phone className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="tabular-nums font-medium">{site.phone}</span>
            </a>
            <a
              href={`mailto:${site.email}`}
              className="flex items-center gap-2 text-slate-200 hover:text-amber-400 transition-colors"
            >
              <Mail className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span>{site.email}</span>
            </a>
            <a
              href={site.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-start gap-2 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{site.address}</span>
            </a>
          </div>
        </div>

        {/* Kurumsal Sayfalar */}
        <div>
          <h3 className="font-display text-sm font-semibold text-white mb-4">Kurumsal & Hizmetler</h3>
          <ul className="space-y-2.5 text-sm">
            {corporateLinks.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onNavigate('page', p.slug)}
                  className="text-slate-400 hover:text-amber-400 transition-colors text-left"
                >
                  {p.menu_label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* ULCStore & Müşteri İşlemleri */}
        <div>
          <h3 className="font-display text-sm font-semibold text-white mb-4">ULCStore & İşlemler</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button type="button" onClick={() => onNavigate('store')} className="text-slate-400 hover:text-amber-400">
                ULCStore Online Mağaza
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('track')} className="text-slate-400 hover:text-amber-400">
                Güvenli Sipariş & Kargo Takibi
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('account')} className="text-slate-400 hover:text-amber-400">
                Müşteri Hesabım / Üyelik
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('legislation')} className="text-slate-400 hover:text-amber-400">
                İSG Mevzuatı ve Sınıflar
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('quote')} className="text-slate-400 hover:text-amber-400">
                Teklif Talep Formu
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('admin')} className="text-amber-400 hover:text-amber-300 font-medium">
                Yönetim Paneli Girişi
              </button>
            </li>
          </ul>
        </div>

        {/* Hızlı İletişim & Yasal Taslaklar */}
        <div className="space-y-4">
          <h3 className="font-display text-sm font-semibold text-white">Hızlı İletişim & Yasal</h3>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            WhatsApp ile İletişim
          </a>
          <ul className="space-y-2 text-xs text-slate-400 pt-2">
            {legalLinks.map((lp) => (
              <li key={lp.id}>
                <button
                  type="button"
                  onClick={() => onNavigate('page', lp.slug)}
                  className="hover:text-slate-200 underline underline-offset-2 text-left"
                >
                  {lp.menu_label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {site.siteName}. Tüm hakları saklıdır.</span>
          <div className="flex items-center gap-4">
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="hover:text-slate-300">
              Sitemap.xml
            </a>
            <span aria-hidden="true">·</span>
            <a href="/robots.txt" target="_blank" rel="noreferrer" className="hover:text-slate-300">
              Robots.txt
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
