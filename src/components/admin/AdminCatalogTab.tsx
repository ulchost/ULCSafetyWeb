import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Category, Product } from '../../types';
import { apiRequest } from '../../api/client';
import { formatTry } from '../../utils/format';

interface AdminCatalogTabProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => void;
}

export const AdminCatalogTab: React.FC<AdminCatalogTabProps> = ({ products, categories, onRefresh }) => {
  const [subTab, setSubTab] = useState<'products' | 'categories'>('products');
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pForm, setPForm] = useState({
    name: '',
    code: '',
    sku: '',
    category_id: categories[0]?.id || 1,
    description: '',
    price: 150,
    discount_price: '',
    vat_rate: 20,
    stock_qty: 50,
    track_stock: true,
    dimensions: '35 x 50 cm',
    material: '3mm Dekota PVC',
    color: 'Sarı / Siyah',
    image_url: '/src/assets/images/product_safety_signs_1795913387455.jpg',
    is_active: true,
    is_featured: false,
  });

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [error, setError] = useState('');

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...pForm,
        discount_price: pForm.discount_price ? Number(pForm.discount_price) : null,
      };
      if (editingId) {
        await apiRequest(`/api/admin/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowProductForm(false);
      setEditingId(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ürün kaydedilemedi.');
    }
  };

  const handleEditProduct = (p: Product) => {
    setEditingId(p.id);
    setPForm({
      name: p.name,
      code: p.code,
      sku: p.sku,
      category_id: p.category_id,
      description: p.description,
      price: p.price,
      discount_price: p.discount_price ? String(p.discount_price) : '',
      vat_rate: p.vat_rate,
      stock_qty: p.stock_qty,
      track_stock: p.track_stock === 1,
      dimensions: p.dimensions,
      material: p.material,
      color: p.color,
      image_url: p.image_url,
      is_active: p.is_active === 1,
      is_featured: p.is_featured === 1,
    });
    setShowProductForm(true);
  };

  const handleDeleteProduct = async (id: number) => {
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: catName, description: catDesc, sort_order: categories.length + 1 }),
      });
      setCatName('');
      setCatDesc('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kategori eklenemedi.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    setError('');
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kategori silinemedi.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('products')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
              subTab === 'products' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            Ürünler & Stok ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
              subTab === 'categories' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            Kategoriler ({categories.length})
          </button>
        </div>

        {subTab === 'products' && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setShowProductForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> Yeni Ürün Ekle
          </button>
        )}
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

      {subTab === 'products' && showProductForm && (
        <form onSubmit={handleSaveProduct} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-950">
            {editingId ? 'Ürünü Düzenle' : 'Yeni Ürün Oluştur'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Ürün Adı *</label>
              <input
                type="text"
                required
                value={pForm.name}
                onChange={(e) => setPForm({ ...pForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kategori *</label>
              <select
                value={pForm.category_id}
                onChange={(e) => setPForm({ ...pForm, category_id: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ürün Kodu</label>
              <input
                type="text"
                value={pForm.code}
                onChange={(e) => setPForm({ ...pForm, code: e.target.value })}
                placeholder="ULC-011"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Fiyat (TL) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={pForm.price}
                onChange={(e) => setPForm({ ...pForm, price: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">İndirimli Fiyat</label>
              <input
                type="number"
                step="0.01"
                value={pForm.discount_price}
                onChange={(e) => setPForm({ ...pForm, discount_price: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">KDV (%)</label>
              <input
                type="number"
                value={pForm.vat_rate}
                onChange={(e) => setPForm({ ...pForm, vat_rate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stok Adedi</label>
              <input
                type="number"
                value={pForm.stock_qty}
                onChange={(e) => setPForm({ ...pForm, stock_qty: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ölçü / Boyut</label>
              <input
                type="text"
                value={pForm.dimensions}
                onChange={(e) => setPForm({ ...pForm, dimensions: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Materyal</label>
              <input
                type="text"
                value={pForm.material}
                onChange={(e) => setPForm({ ...pForm, material: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Görsel</label>
              <select
                value={pForm.image_url}
                onChange={(e) => setPForm({ ...pForm, image_url: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="/src/assets/images/product_safety_signs_1795913387455.jpg">İş Güvenliği Levhaları</option>
                <option value="/src/assets/images/product_ppe_equipment_1795913388539.jpg">KKD Ekipman Seti</option>
                <option value="/src/assets/images/product_evacuation_plan_1795913389070.jpg">Kaçış Planı Panosu</option>
                <option value="/src/assets/images/service_print_application_1795913388881.jpg">UV Baskı & Özel Pano</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Açıklama</label>
            <textarea
              rows={2}
              value={pForm.description}
              onChange={(e) => setPForm({ ...pForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pForm.is_active} onChange={(e) => setPForm({ ...pForm, is_active: e.target.checked })} />
              Aktif Satışta
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pForm.is_featured} onChange={(e) => setPForm({ ...pForm, is_featured: e.target.checked })} />
              Öne Çıkan Ürün
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pForm.track_stock} onChange={(e) => setPForm({ ...pForm, track_stock: e.target.checked })} />
              Stok Takibi Açık
            </label>
          </div>

          <div className="flex gap-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
              Kaydet
            </button>
            <button type="button" onClick={() => setShowProductForm(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs">
              İptal
            </button>
          </div>
        </form>
      )}

      {subTab === 'products' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4">Kod / SKU</th>
                <th className="py-3 px-4">Ürün Adı</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 text-right">Fiyat</th>
                <th className="py-3 px-4 text-right">Stok</th>
                <th className="py-3 px-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono">{p.code}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{p.name}</td>
                  <td className="py-3 px-4 text-slate-600">{p.category_name}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatTry(p.discount_price || p.price)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{p.stock_qty}</td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleEditProduct(p)}
                      className="text-slate-700 hover:text-amber-700 font-semibold"
                    >
                      Düzenle
                    </button>
                    <button
                      type="button"
                      aria-label={`Sil ${p.name}`}
                      onClick={() => handleDeleteProduct(p.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateCategory} className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
            <h3 className="font-display text-sm font-bold text-slate-950">Yeni Kategori Ekle</h3>
            <input
              type="text"
              required
              placeholder="Kategori Adı"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Kategori Açıklaması"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
              Kategori Ekle
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {categories.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-950">{c.name}</div>
                  <div className="text-slate-500">{c.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c.id)}
                  className="text-red-600 hover:text-red-800 font-semibold shrink-0"
                >
                  Sil
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
