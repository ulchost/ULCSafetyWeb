import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Search, ShoppingBag, UserCheck } from 'lucide-react';
import type { Category, Product } from '../types';
import type { AppRoute } from './Navbar';
import { formatTry, safeJsonParse } from '../utils/format';

interface StoreViewProps {
  categories: Category[];
  products: Product[];
  selectedCategoryId: number | null;
  selectedProduct: Product | null;
  onSelectCategory: (id: number | null) => void;
  onSelectProduct: (p: Product | null) => void;
  onAddToCart: (product: Product, qty?: number, option?: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const StoreView: React.FC<StoreViewProps> = ({
  categories,
  products,
  selectedCategoryId,
  selectedProduct,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [detailQty, setDetailQty] = useState(1);
  const [detailOption, setDetailOption] = useState('');
  const [addedNotice, setAddedNotice] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategoryId && p.category_id !== selectedCategoryId) return false;
      if (q) {
        const hay = `${p.name} ${p.code} ${p.sku} ${p.description} ${p.material}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sort === 'price_asc') {
      return [...list].sort(
        (a, b) => (a.discount_price || a.price) - (b.discount_price || b.price)
      );
    }
    if (sort === 'price_desc') {
      return [...list].sort(
        (a, b) => (b.discount_price || b.price) - (a.discount_price || a.price)
      );
    }
    return list;
  }, [products, selectedCategoryId, search, sort]);

  // Product Detail View (Contiguous Purchase Module)
  if (selectedProduct) {
    const options = safeJsonParse<string[]>(selectedProduct.options_json, []);
    const specs = safeJsonParse<Record<string, string>>(selectedProduct.specs_json, {});
    const activeOption = detailOption || options[0] || '';
    const effectivePrice =
      selectedProduct.discount_price && selectedProduct.discount_price > 0
        ? selectedProduct.discount_price
        : selectedProduct.price;
    const outOfStock = selectedProduct.track_stock === 1 && selectedProduct.stock_qty <= 0;

    return (
      <div className="bg-slate-50 min-h-[75vh] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <button
            type="button"
            onClick={() => {
              onSelectProduct(null);
              setDetailQty(1);
              setDetailOption('');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            ULCStore Kataloğuna Dön
          </button>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Gallery Left */}
            <div className="lg:col-span-6 space-y-4">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <img
                  src={
                    selectedProduct.image_url ||
                    '/src/assets/images/product_safety_signs_1795913387455.jpg'
                  }
                  alt={selectedProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block">Ölçü / Boyut</span>
                  <span className="font-semibold text-slate-900">
                    {selectedProduct.dimensions || 'Standart'}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block">Materyal</span>
                  <span className="font-semibold text-slate-900">
                    {selectedProduct.material || 'Endüstriyel'}
                  </span>
                </div>
              </div>
            </div>

            {/* Contiguous Purchase Module Right */}
            <div className="lg:col-span-6 space-y-5">
              <div className="space-y-1.5">
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span>{selectedProduct.category_name || 'ULCStore'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{selectedProduct.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{selectedProduct.sku}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
                  {selectedProduct.name}
                </h1>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-baseline justify-between gap-4">
                <div>
                  <div className="font-mono tabular-nums text-2xl font-extrabold text-slate-950">
                    {formatTry(effectivePrice)}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Birim fiyat (+%{selectedProduct.vat_rate} KDV uygulanır)
                  </div>
                </div>
                {selectedProduct.discount_price && selectedProduct.discount_price > 0 && (
                  <div className="font-mono tabular-nums text-sm text-slate-400 line-through">
                    {formatTry(selectedProduct.price)}
                  </div>
                )}
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedProduct.description}
              </p>

              {options.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Malzeme / Ölçü Seçeneği
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setDetailOption(opt)}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          activeOption === opt
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white">
                  <button
                    type="button"
                    aria-label="Adet azalt"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 text-slate-700 hover:bg-slate-100 font-bold"
                  >
                    -
                  </button>
                  <span className="w-10 text-center font-mono tabular-nums text-sm font-semibold">
                    {detailQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Adet artır"
                    onClick={() => setDetailQty((q) => q + 1)}
                    className="w-10 h-11 text-slate-700 hover:bg-slate-100 font-bold"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(selectedProduct, detailQty, activeOption);
                    setAddedNotice(true);
                    setTimeout(() => setAddedNotice(false), 2000);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-300 text-slate-950 text-sm font-bold transition-colors"
                >
                  {addedNotice ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" /> Sepete Eklendi
                    </>
                  ) : outOfStock ? (
                    'Stokta Kalmadı'
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" /> Sepete Ekle
                    </>
                  )}
                </button>
              </div>

              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3 pt-1">
                <span>
                  Stok:{' '}
                  <strong className="text-slate-900">
                    {selectedProduct.track_stock
                      ? `${selectedProduct.stock_qty} Adet`
                      : 'Üretim / Siparişe Özel'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>Teslimat: {selectedProduct.lead_time || '1-3 İş Günü'}</span>
              </div>

              {Object.keys(specs).length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <h2 className="font-display text-sm font-bold text-slate-950">Teknik Özellikler</h2>
                  <dl className="divide-y divide-slate-100 border border-slate-200 rounded-lg text-xs">
                    {Object.entries(specs).map(([k, v]) => (
                      <div key={k} className="px-3.5 py-2 flex items-center justify-between gap-4">
                        <dt className="text-slate-500">{k}</dt>
                        <dd className="font-medium text-slate-900 text-right">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[75vh] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Store Header & Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-amber-700">ULCStore Online Mağaza</div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 mt-0.5">
                İş Güvenliği Levhaları, KKD ve Kaçış Planları
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Üye olmadan hızlı sipariş verin veya kurumsal hesabınızla sipariş geçmişinizi takip edin.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                Sipariş Takip
              </button>
              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Üye Hesabım
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ürün adı, kodu, SKU veya malzeme ara..."
                aria-label="Mağazada ürün ara"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>
            <select
              aria-label="Sıralama"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="featured">Öne Çıkan Sıralama</option>
              <option value="price_asc">Fiyat: Düşükten Yükseğe</option>
              <option value="price_desc">Fiyat: Yüksekten Düşüğe</option>
            </select>
          </div>

          {/* Categories */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedCategoryId === null
                  ? 'bg-slate-950 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tümü ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedCategoryId === cat.id
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              Aradığınız kriterlere uygun ürün bulunamadı.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                onSelectCategory(null);
              }}
              className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-semibold"
            >
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((product) => {
              const effectivePrice =
                product.discount_price && product.discount_price > 0
                  ? product.discount_price
                  : product.price;
              const outOfStock = product.track_stock === 1 && product.stock_qty <= 0;
              return (
                <article
                  key={product.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left"
                  >
                    <img
                      src={
                        product.image_url ||
                        '/src/assets/images/product_safety_signs_1795913387455.jpg'
                      }
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                        <span className="truncate">{product.category_name || 'ULCStore'}</span>
                        <span className="font-mono shrink-0">{product.code}</span>
                      </div>
                      <h2 className="font-display text-base font-bold text-slate-950">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left hover:text-amber-600 transition-colors"
                        >
                          {product.name}
                        </button>
                      </h2>
                      <p className="text-xs text-slate-500">
                        {product.dimensions} ·{' '}
                        {outOfStock ? 'Stokta Yok' : `Stokta (${product.stock_qty})`}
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
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          İncele
                        </button>
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => onAddToCart(product, 1)}
                          className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-200 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
                        >
                          Sepete Ekle
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
