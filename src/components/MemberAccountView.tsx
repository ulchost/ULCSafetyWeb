import React, { useEffect, useState } from 'react';
import { LogOut, Package, RotateCcw, User } from 'lucide-react';
import type { AuthUser, OrderRecord, Product } from '../types';
import { apiRequest, setAuthToken } from '../api/client';
import { formatTrDate, formatTry, ORDER_STATUS_LABELS, safeJsonParse } from '../utils/format';

interface MemberAccountViewProps {
  authUser: AuthUser | null;
  products: Product[];
  onAuthChange: (user: AuthUser | null) => void;
  onAddToCart: (product: Product, qty?: number, option?: string) => void;
  onTrackOrder: (orderCode: string, token: string) => void;
}

export const MemberAccountView: React.FC<MemberAccountViewProps> = ({
  authUser,
  products,
  onAuthChange,
  onAddToCart,
  onTrackOrder,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    companyName: '',
    password: '',
    linkGuestOrders: true,
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [profile, setProfile] = useState({
    fullName: authUser?.fullName || '',
    phone: '',
    companyName: '',
    taxOffice: '',
    taxNo: '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (!authUser) return;
    apiRequest<{ orders: OrderRecord[] }>('/api/member/orders')
      .then((res) => setOrders(res.orders || []))
      .catch(() => {});
    apiRequest<{ user: Record<string, string> }>('/api/auth/me')
      .then((res) => {
        if (res.user) {
          setProfile({
            fullName: res.user.full_name || authUser.fullName,
            phone: res.user.phone || '',
            companyName: res.user.company_name || '',
            taxOffice: res.user.tax_office || '',
            taxNo: res.user.tax_no || '',
          });
        }
      })
      .catch(() => {});
  }, [authUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ ...loginForm, mode: 'customer' }),
      });
      setAuthToken(res.token);
      onAuthChange(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş yapılamadı.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(regForm),
      });
      setAuthToken(res.token);
      onAuthChange(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt tamamlanamadı.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      await apiRequest('/api/member/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      setNotice('Hesap ve fatura bilgileriniz güncellendi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bilgiler kaydedilemedi.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      setPwForm({ currentPassword: '', newPassword: '' });
      setNotice('Parolanız başarıyla değiştirildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parola değiştirilemedi.');
    }
  };

  const handleRepeatOrder = (order: OrderRecord) => {
    const items = safeJsonParse<Array<{ productId: number; quantity: number; option?: string }>>(
      order.items_json,
      []
    );
    let addedCount = 0;
    for (const it of items) {
      const found = products.find((p) => p.id === it.productId);
      if (found) {
        onAddToCart(found, it.quantity, it.option || '');
        addedCount += 1;
      }
    }
    if (addedCount > 0) {
      setNotice(`${order.order_code} siparişindeki ürünler sepetinize eklendi.`);
    }
  };

  if (!authUser) {
    return (
      <div className="bg-slate-50 min-h-[75vh] py-12">
        <div className="max-w-md mx-auto px-4 sm:px-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex gap-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-md text-xs font-semibold ${
                authTab === 'login' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              Üye Girişi
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setError('');
              }}
              className={`flex-1 py-2 rounded-md text-xs font-semibold ${
                authTab === 'register' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              Yeni Üyelik
            </button>
          </div>

          {authTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <h1 className="font-display text-xl font-bold text-slate-950">Müşteri Girişi</h1>
              <div>
                <label htmlFor="mem-id" className="block text-xs font-medium text-slate-700 mb-1">
                  E-posta veya Kullanıcı Adı
                </label>
                <input
                  id="mem-id"
                  type="text"
                  required
                  value={loginForm.identifier}
                  onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="mem-pw" className="block text-xs font-medium text-slate-700 mb-1">
                  Parola
                </label>
                <input
                  id="mem-pw"
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              {error && <div className="p-3 rounded-lg bg-red-50 text-xs text-red-700">{error}</div>}
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800"
              >
                Giriş Yap
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <h1 className="font-display text-xl font-bold text-slate-950">Ücretsiz Hesap Oluştur</h1>
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">Ad Soyad *</label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regForm.fullName}
                  onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 mb-1">E-posta *</label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700 mb-1">Telefon *</label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  placeholder="05XX XXX XX XX"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="reg-comp" className="block text-xs font-medium text-slate-700 mb-1">Firma Adı (Opsiyonel)</label>
                <input
                  id="reg-comp"
                  type="text"
                  value={regForm.companyName}
                  onChange={(e) => setRegForm({ ...regForm, companyName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="reg-pw" className="block text-xs font-medium text-slate-700 mb-1">Parola (En az 6 karakter) *</label>
                <input
                  id="reg-pw"
                  type="password"
                  required
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={regForm.linkGuestOrders}
                  onChange={(e) => setRegForm({ ...regForm, linkGuestOrders: e.target.checked })}
                />
                Aynı e-posta ve telefonla verilmiş önceki misafir siparişlerimi hesabıma bağla
              </label>
              {error && <div className="p-3 rounded-lg bg-red-50 text-xs text-red-700">{error}</div>}
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold"
              >
                Üye Ol
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[75vh] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
              <User className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-950">{authUser.fullName}</h1>
              <div className="text-xs text-slate-500">{authUser.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setAuthToken(null);
              onAuthChange(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Çıkış Yap
          </button>
        </div>

        {notice && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{notice}</div>}
        {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Orders History */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950 flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-600" aria-hidden="true" />
              Sipariş Geçmişim ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">Henüz kayıtlı siparişiniz bulunmuyor.</p>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div key={o.id} className="p-4 rounded-lg border border-slate-200 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-950">{o.order_code}</span>
                      <span className="font-semibold text-amber-700">
                        {ORDER_STATUS_LABELS[o.order_status] || o.order_status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between text-slate-500">
                      <span>{formatTrDate(o.created_at)}</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {formatTry(o.grand_total)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onTrackOrder(o.order_code, o.tracking_token)}
                        className="px-3 py-1.5 rounded-md border border-slate-200 font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Detay & Kargo Takibi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRepeatOrder(o)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-950 text-white font-semibold hover:bg-slate-800"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" /> Tekrar Sipariş
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Profile & Password */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">Hesap ve Fatura Bilgileri</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Ad Soyad</label>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Telefon</label>
                <input
                  type="text"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Firma Adı</label>
                <input
                  type="text"
                  value={profile.companyName}
                  onChange={(e) => setProfile({ ...profile, companyName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Vergi Dairesi</label>
                  <input
                    type="text"
                    value={profile.taxOffice}
                    onChange={(e) => setProfile({ ...profile, taxOffice: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Vergi No</label>
                  <input
                    type="text"
                    value={profile.taxNo}
                    onChange={(e) => setProfile({ ...profile, taxNo: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Bilgileri Güncelle
              </button>
            </form>

            <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">Şifre Değiştir</h2>
              <input
                type="password"
                required
                placeholder="Mevcut Parola"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="password"
                required
                placeholder="Yeni Parola (En az 8 karakter)"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50"
              >
                Parolayı Güncelle
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
