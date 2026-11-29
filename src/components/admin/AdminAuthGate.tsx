import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../../types';
import { apiRequest, setAuthToken } from '../../api/client';
import { BrandMark } from '../BrandMark';

interface AdminAuthGateProps {
  onSuccess: (user: AuthUser) => void;
  onExitToSite: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({ onSuccess, onExitToSite }) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envOverrideActive, setEnvOverrideActive] = useState(false);

  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [setupForm, setSetupForm] = useState({
    fullName: '',
    username: 'admin',
    email: 'info@ulcmedya.com',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ needsSetup: boolean; envOverrideActive: boolean }>('/api/auth/admin-status')
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setEnvOverrideActive(res.envOverrideActive);
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/admin-claim', {
        method: 'POST',
        body: JSON.stringify(setupForm),
      });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İlk kurulum tamamlanamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: envOverrideActive && !loginForm.identifier ? 'env-admin' : loginForm.identifier,
          password: loginForm.password,
          mode: 'admin',
        }),
      });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <BrandMark compact />
          <button
            type="button"
            onClick={onExitToSite}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            Siteye Dön
          </button>
        </div>

        {statusLoading ? (
          <div className="py-8 text-center text-sm text-slate-500">Yönetici durumu kontrol ediliyor...</div>
        ) : needsSetup ? (
          <form onSubmit={handleClaim} className="space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" /> İlk Kurulum — Yönetici Hesabı Tanımla
              </div>
              <h1 className="font-display text-xl font-extrabold text-slate-950">
                Yönetim Paneli İlk Kurulumu
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sistemde henüz yönetici parolası tanımlanmamış. Aşağıdan ilk süper yönetici hesabınızı oluşturduğunuzda kurulum kilidi otomatik devreye girer.
              </p>
            </div>

            <div>
              <label htmlFor="adm-full" className="block text-xs font-medium text-slate-700 mb-1">Ad Soyad *</label>
              <input
                id="adm-full"
                type="text"
                required
                value={setupForm.fullName}
                onChange={(e) => setSetupForm({ ...setupForm, fullName: e.target.value })}
                placeholder="Örn: ULC Yönetici"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="adm-user" className="block text-xs font-medium text-slate-700 mb-1">Kullanıcı Adı *</label>
                <input
                  id="adm-user"
                  type="text"
                  required
                  value={setupForm.username}
                  onChange={(e) => setSetupForm({ ...setupForm, username: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="adm-email" className="block text-xs font-medium text-slate-700 mb-1">E-posta *</label>
                <input
                  id="adm-email"
                  type="email"
                  required
                  value={setupForm.email}
                  onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="adm-pw" className="block text-xs font-medium text-slate-700 mb-1">
                Yönetici Parolası (En az 8 karakter) *
              </label>
              <input
                id="adm-pw"
                type="password"
                required
                minLength={8}
                value={setupForm.password}
                onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            {error && <div className="p-3 rounded-lg bg-red-50 text-xs text-red-700">{error}</div>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold"
            >
              {submitting ? 'Kuruluyor...' : 'Yönetici Hesabını Oluştur ve Giriş Yap'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Güvenli Yönetici Girişi
              </div>
              <h1 className="font-display text-xl font-extrabold text-slate-950">
                ULC İş Yönetim Paneli
              </h1>
            </div>

            <div>
              <label htmlFor="lgn-id" className="block text-xs font-medium text-slate-700 mb-1">
                Kullanıcı Adı veya E-posta
              </label>
              <input
                id="lgn-id"
                type="text"
                required={!envOverrideActive}
                value={loginForm.identifier}
                onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                placeholder="admin"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="lgn-pw" className="block text-xs font-medium text-slate-700 mb-1">Parola</label>
              <input
                id="lgn-pw"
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
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-sm font-bold"
            >
              {submitting ? 'Doğrulanıyor...' : 'Yönetim Paneline Giriş Yap'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
