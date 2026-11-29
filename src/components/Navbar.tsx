import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

export type AppRoute =
  | 'home'
  | 'services'
  | 'page'
  | 'legislation'
  | 'store'
  | 'checkout'
  | 'track'
  | 'account'
  | 'quote'
  | 'admin';

interface NavbarProps {
  currentRoute: AppRoute;
  cartCount: number;
  siteName: string;
  onNavigate: (route: AppRoute, slug?: string) => void;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  cartCount,
  siteName,
  onNavigate,
  onOpenCart,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; route: AppRoute; slug?: string }> = [
    { label: 'Ana Sayfa', route: 'home' },
    { label: 'Hizmetler', route: 'services' },
    { label: 'Mevzuat', route: 'legislation' },
    { label: 'ULCStore', route: 'store' },
    { label: 'Sipariş Takip', route: 'track' },
  ];

  const handleNav = (route: AppRoute, slug?: string) => {
    setMobileOpen(false);
    onNavigate(route, slug);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('home');
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md shrink-0"
        >
          <BrandMark siteName={siteName} />
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav aria-label="Ana Menü" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => {
            const active =
              currentRoute === item.route ||
              (item.route === 'services' && currentRoute === 'page');
            return (
              <a
                key={item.label}
                href={`#/${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.route, item.slug);
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-slate-950 border-amber-500 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-950 hover:border-slate-300'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Cart trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Sepeti aç (${cartCount} ürün)`}
            className="relative inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-950 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sepet</span>
            <span className="tabular-nums font-mono text-xs font-semibold text-slate-900">
              ({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('quote')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Teklif Al
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.route, item.slug)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleNav('account')}
              className="px-3 py-2.5 rounded-lg text-sm font-medium border border-slate-200 text-slate-800"
            >
              Üye Hesabım
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="px-3 py-2.5 rounded-lg text-sm font-medium border border-slate-200 text-slate-800"
            >
              Yönetim Paneli
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleNav('quote')}
            className="w-full px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-500 text-slate-950"
          >
            Hızlı Teklif Al
          </button>
        </div>
      )}
    </header>
  );
};
