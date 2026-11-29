import { useCallback, useEffect, useState } from 'react';
import type { AuthUser, BootstrapPayload, CartItem, Product } from './types';
import { apiRequest } from './api/client';
import { Navbar, type AppRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { CorporatePageView } from './components/CorporatePageView';
import { LegislationView } from './components/LegislationView';
import { StoreView } from './components/StoreView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { OrderTrackingView } from './components/OrderTrackingView';
import { MemberAccountView } from './components/MemberAccountView';
import { QuoteView } from './components/QuoteView';
import { AdminPanel } from './components/admin/AdminPanel';

function resolveInitialRoute(): { route: AppRoute; slug: string } {
  const raw = window.location.hash.replace(/^#/, '') || window.location.pathname;
  if (raw.startsWith('/admin')) return { route: 'admin', slug: '' };
  if (raw.startsWith('/store')) return { route: 'store', slug: '' };
  if (raw.startsWith('/mevzuat')) return { route: 'legislation', slug: '' };
  if (raw.startsWith('/siparis-takip')) return { route: 'track', slug: '' };
  if (raw.startsWith('/hesabim')) return { route: 'account', slug: '' };
  if (raw.startsWith('/teklif')) return { route: 'quote', slug: '' };
  if (raw.startsWith('/odeme')) return { route: 'checkout', slug: '' };
  if (raw.startsWith('/sayfa/')) return { route: 'page', slug: raw.replace('/sayfa/', '') };
  if (raw.startsWith('/services')) return { route: 'services', slug: 'hizmetlerimiz' };
  return { route: 'home', slug: '' };
}

export default function App() {
  const initial = resolveInitialRoute();
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [pageSlug, setPageSlug] = useState<string>(initial.slug || 'hizmetlerimiz');
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [trackingPrefill, setTrackingPrefill] = useState<{ code: string; token: string }>({
    code: '',
    token: '',
  });

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setBootstrap(data);
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Veriler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onHashChange = () => {
      const resolved = resolveInitialRoute();
      setRoute(resolved.route);
      if (resolved.slug) setPageSlug(resolved.slug);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, slug?: string) => {
    setRoute(nextRoute);
    if (slug) setPageSlug(slug);
    if (nextRoute !== 'store') setSelectedProduct(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addToCart = useCallback((product: Product, qty = 1, option = '') => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id && i.option === option);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qty };
        return copy;
      }
      return [...prev, { product, quantity: qty, option }];
    });
    setCartOpen(true);
  }, []);

  const updateCartQty = useCallback((productId: number, option: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId && item.option === option
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: number, option: string) => {
    setCart((prev) => prev.filter((item) => !(item.product.id === productId && item.option === option)));
  }, []);

  // Update dynamic document title
  useEffect(() => {
    if (!bootstrap) return;
    const base = bootstrap.site.siteName || 'ULC İŞ GÜVENLİĞİ';
    if (route === 'store') {
      document.title = selectedProduct ? `${selectedProduct.name} | ULCStore` : `ULCStore | ${base}`;
    } else if (route === 'legislation') {
      document.title = `İSG Mevzuatı ve Sınıflar | ${base}`;
    } else if (route === 'track') {
      document.title = `Sipariş ve Kargo Takip | ${base}`;
    } else if (route === 'admin') {
      document.title = `Yönetim Paneli | ${base}`;
    } else {
      document.title = bootstrap.seo?.defaultTitle || `${base} | Kurumsal İSG Çözümleri`;
    }
  }, [route, selectedProduct, bootstrap]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-display text-lg font-bold text-slate-950">ULC İŞ GÜVENLİĞİ</div>
          <div className="text-xs text-slate-500">Sistem hazırlanıyor...</div>
        </div>
      </div>
    );
  }

  if (loadError || !bootstrap) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <div className="font-display text-base font-bold text-slate-950">Bağlantı Hatası</div>
          <p className="text-xs text-slate-600">{loadError || 'Sunucu verileri alınamadı.'}</p>
          <button
            type="button"
            onClick={loadBootstrap}
            className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-semibold"
          >
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  if (route === 'admin') {
    return (
      <AdminPanel
        authUser={authUser}
        onAuthChange={setAuthUser}
        onExitToSite={() => navigate('home')}
        onRefreshBootstrap={loadBootstrap}
      />
    );
  }

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        currentRoute={route}
        cartCount={cartCount}
        siteName={bootstrap.site.siteName}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomeView
            site={bootstrap.site}
            categories={bootstrap.categories}
            products={bootstrap.products}
            onNavigate={navigate}
            onSelectProduct={(p) => {
              setSelectedProduct(p);
              navigate('store');
            }}
            onAddToCart={addToCart}
            onSelectCategoryStore={(catId) => {
              setSelectedCategoryId(catId);
              navigate('store');
            }}
          />
        )}

        {(route === 'services' || route === 'page') && (
          <CorporatePageView
            pages={bootstrap.pages}
            activeSlug={pageSlug}
            site={bootstrap.site}
            onSelectSlug={(slug) => setPageSlug(slug)}
            onNavigate={navigate}
          />
        )}

        {route === 'legislation' && (
          <LegislationView articles={bootstrap.legislation} onNavigate={navigate} />
        )}

        {route === 'store' && (
          <StoreView
            categories={bootstrap.categories}
            products={bootstrap.products}
            selectedCategoryId={selectedCategoryId}
            selectedProduct={selectedProduct}
            onSelectCategory={setSelectedCategoryId}
            onSelectProduct={setSelectedProduct}
            onAddToCart={addToCart}
            onNavigate={navigate}
          />
        )}

        {route === 'checkout' && (
          <CheckoutView
            items={cart}
            cargo={bootstrap.cargo}
            payment={bootstrap.payment}
            authUser={authUser}
            onClearCart={() => setCart([])}
            onBackToStore={() => navigate('store')}
            onOrderSuccess={(code, token) => {
              setTrackingPrefill({ code, token });
              navigate('track');
            }}
          />
        )}

        {route === 'track' && (
          <OrderTrackingView
            key={`${trackingPrefill.code}-${trackingPrefill.token}`}
            initialOrderCode={trackingPrefill.code}
            initialToken={trackingPrefill.token}
          />
        )}

        {route === 'account' && (
          <MemberAccountView
            authUser={authUser}
            products={bootstrap.products}
            onAuthChange={setAuthUser}
            onAddToCart={addToCart}
            onTrackOrder={(code, token) => {
              setTrackingPrefill({ code, token });
              navigate('track');
            }}
          />
        )}

        {route === 'quote' && <QuoteView site={bootstrap.site} />}
      </main>

      <Footer site={bootstrap.site} pages={bootstrap.pages} onNavigate={navigate} />

      <CartDrawer
        open={cartOpen}
        items={cart}
        cargo={bootstrap.cargo}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemove={removeFromCart}
        onCheckout={() => {
          setCartOpen(false);
          navigate('checkout');
        }}
      />
    </div>
  );
}
