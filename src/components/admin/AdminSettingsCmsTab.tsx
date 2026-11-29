import React, { useEffect, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import type { CmsPage } from '../../types';
import { apiRequest, getAuthToken } from '../../api/client';

interface AdminSettingsCmsTabProps {
  mode: 'cms' | 'settings' | 'backup';
  pages: CmsPage[];
  settingsData: {
    settings: Record<string, any>;
    templates: Array<{ id: number; channel: string; template_key: string; name: string; subject: string; body: string }>;
    logs: Array<{ id: number; channel: string; recipient: string; subject: string; body: string; status: string; created_at: string }>;
    users: Array<{ id: number; username: string; email: string; full_name: string; role: string; is_active: number }>;
    auditLogs: Array<{ id: number; actor_username: string; action: string; entity_type: string; details: string; created_at: string }>;
  } | null;
  onRefresh: () => void;
}

export const AdminSettingsCmsTab: React.FC<AdminSettingsCmsTabProps> = ({
  mode,
  pages,
  settingsData,
  onRefresh,
}) => {
  const [editingPage, setEditingPage] = useState<Partial<CmsPage> | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [testSmsPhone, setTestSmsPhone] = useState('0552 708 49 80');
  const [testEmailAddr, setTestEmailAddr] = useState('info@ulcmedya.com');
  const [sqlImportText, setSqlImportText] = useState('');
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    fullName: '',
    password: '',
    role: 'staff',
  });

  const site = settingsData?.settings?.site || {};
  const payment = settingsData?.settings?.payment || {};
  const sms = settingsData?.settings?.sms || {};
  const smtp = settingsData?.settings?.smtp || {};
  const cargo = settingsData?.settings?.cargo || {};

  const [siteEdit, setSiteEdit] = useState(site);
  const [smsEdit, setSmsEdit] = useState(sms);
  const [smtpEdit, setSmtpEdit] = useState(smtp);
  const [payEdit, setPayEdit] = useState(payment);
  const [cargoEdit, setCargoEdit] = useState(cargo);

  useEffect(() => {
    if (!settingsData?.settings) return;
    setSiteEdit(settingsData.settings.site || {});
    setSmsEdit(settingsData.settings.sms || {});
    setSmtpEdit(settingsData.settings.smtp || {});
    setPayEdit(settingsData.settings.payment || {});
    setCargoEdit(settingsData.settings.cargo || {});
  }, [settingsData]);

  const savePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;
    if (editingPage.id) {
      await apiRequest(`/api/admin/pages/${editingPage.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingPage),
      });
    } else {
      await apiRequest('/api/admin/pages', {
        method: 'POST',
        body: JSON.stringify(editingPage),
      });
    }
    setEditingPage(null);
    setNotice('Sayfa kaydedildi.');
    onRefresh();
  };

  const saveSettingKey = async (key: string, payload: unknown) => {
    setError('');
    setNotice('');
    await apiRequest(`/api/admin/settings/${key}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setNotice(`${key} ayarları kaydedildi.`);
    onRefresh();
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest<{ logoUrl: string }>('/api/admin/settings/upload-logo', {
          method: 'POST',
          body: JSON.stringify({
            filename: file.name,
            dataBase64: String(reader.result || ''),
          }),
        });
        setSiteEdit({ ...siteEdit, logoUrl: res.logoUrl });
        setNotice('Logo güvenli şekilde yüklendi.');
        onRefresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Logo yüklenemedi.');
      }
    };
    reader.readAsDataURL(file);
  };

  const sendTestNotif = async (channel: 'sms' | 'email') => {
    const recipient = channel === 'sms' ? testSmsPhone : testEmailAddr;
    const res = await apiRequest<{ note: string }>('/api/admin/notifications/test', {
      method: 'POST',
      body: JSON.stringify({ channel, recipient }),
    });
    setNotice(res.note);
    onRefresh();
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      setNewUser({ username: '', email: '', fullName: '', password: '', role: 'staff' });
      setNotice('Yeni personel/yönetici kullanıcısı oluşturuldu.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kullanıcı oluşturulamadı.');
    }
  };

  const handleDownloadSql = async () => {
    const token = getAuthToken();
    const res = await fetch('/api/admin/backup/export', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const text = await res.text();
    const blob = new Blob([text], { type: 'application/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ulc_yedek_${new Date().toISOString().slice(0, 10)}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSql = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ preRestoreBackup: string }>('/api/admin/backup/import', {
        method: 'POST',
        body: JSON.stringify({ sqlContent: sqlImportText }),
      });
      setSqlImportText('');
      setNotice(`SQL yedeği geri yüklendi. Otomatik güvenlik yedeği: ${res.preRestoreBackup}`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SQL içe aktarma başarısız.');
    }
  };

  return (
    <div className="space-y-6">
      {notice && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{notice}</div>}
      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

      {mode === 'cms' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-lg font-bold text-slate-950">Kurumsal Sayfalar, Menü ve SEO</h2>
            <button
              type="button"
              onClick={() =>
                setEditingPage({
                  title: '',
                  slug: '',
                  menu_label: '',
                  show_in_menu: 1,
                  sort_order: pages.length + 1,
                  section_type: 'corporate',
                  summary: '',
                  content: '',
                  seo_title: '',
                  seo_description: '',
                  is_active: 1,
                })
              }
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
            >
              Yeni Sayfa Ekle
            </button>
          </div>

          {editingPage && (
            <form onSubmit={savePage} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Sayfa Başlığı"
                  value={editingPage.title || ''}
                  onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Menü Etiketi"
                  value={editingPage.menu_label || ''}
                  onChange={(e) => setEditingPage({ ...editingPage, menu_label: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  placeholder="Sıralama"
                  value={editingPage.sort_order ?? 1}
                  onChange={(e) => setEditingPage({ ...editingPage, sort_order: Number(e.target.value) })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Özet / SEO Açıklaması"
                value={editingPage.summary || ''}
                onChange={(e) => setEditingPage({ ...editingPage, summary: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <textarea
                rows={4}
                required
                placeholder="Sayfa İçeriği"
                value={editingPage.content || ''}
                onChange={(e) => setEditingPage({ ...editingPage, content: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="SEO Başlık"
                  value={editingPage.seo_title || ''}
                  onChange={(e) => setEditingPage({ ...editingPage, seo_title: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(editingPage.show_in_menu)}
                    onChange={(e) => setEditingPage({ ...editingPage, show_in_menu: e.target.checked ? 1 : 0 })}
                  />
                  Menüde Göster
                </label>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">Kaydet</button>
                <button type="button" onClick={() => setEditingPage(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs">İptal</button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
            {pages.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-950">{p.menu_label} — <span className="font-mono text-slate-500">/{p.slug}</span></div>
                  <div className="text-slate-500">{p.summary}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPage(p)}
                  className="px-3 py-1.5 rounded-md border border-slate-200 font-semibold hover:bg-slate-50 shrink-0"
                >
                  Düzenle
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Site & Logo */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-950">Logo ve Firma Ayarları</h3>
            <input
              type="text"
              value={siteEdit.siteName || ''}
              onChange={(e) => setSiteEdit({ ...siteEdit, siteName: e.target.value })}
              placeholder="Firma Adı"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={siteEdit.phone || ''}
                onChange={(e) => setSiteEdit({ ...siteEdit, phone: e.target.value })}
                placeholder="Telefon"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="email"
                value={siteEdit.email || ''}
                onChange={(e) => setSiteEdit({ ...siteEdit, email: e.target.value })}
                placeholder="E-posta"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <input
              type="text"
              value={siteEdit.address || ''}
              onChange={(e) => setSiteEdit({ ...siteEdit, address: e.target.value })}
              placeholder="Adres"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">Güvenli Logo Yükle (PNG/WEBP/SVG max 2MB)</label>
              <input type="file" accept=".png,.jpg,.jpeg,.webp,.svg" onChange={handleLogoUpload} className="text-xs" />
            </div>
            <button type="button" onClick={() => saveSettingKey('site', siteEdit)} className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
              Site Ayarlarını Kaydet
            </button>
          </div>

          {/* Payment & Cargo */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-950">Ödeme & Kargo Altyapısı</h3>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={payEdit.creditCardProvider || 'iyzico'}
                onChange={(e) => setPayEdit({ ...payEdit, creditCardProvider: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="iyzico">iyzico</option>
                <option value="paytr">PayTR</option>
                <option value="param">Param</option>
                <option value="bank_pos">Banka Sanal POS</option>
              </select>
              <select
                value={payEdit.creditCardMode || 'test'}
                onChange={(e) => setPayEdit({ ...payEdit, creditCardMode: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="test">Test / Sandbox Modu</option>
                <option value="live">Canlı Mod (Sözleşmeli)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={cargoEdit.flatRate ?? 95}
                onChange={(e) => setCargoEdit({ ...cargoEdit, flatRate: Number(e.target.value) })}
                placeholder="Sabit Kargo (TL)"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <input
                type="number"
                value={cargoEdit.freeThreshold ?? 2500}
                onChange={(e) => setCargoEdit({ ...cargoEdit, freeThreshold: Number(e.target.value) })}
                placeholder="Ücretsiz Kargo Sınırı"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => saveSettingKey('payment', payEdit)} className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
                Ödeme Kaydet
              </button>
              <button type="button" onClick={() => saveSettingKey('cargo', cargoEdit)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold">
                Kargo Kaydet
              </button>
            </div>
          </div>

          {/* SMS & SMTP */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-950">SMS & SMTP Bildirim Ayarları</h3>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={smsEdit.provider || 'netgsm'}
                onChange={(e) => setSmsEdit({ ...smsEdit, provider: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="netgsm">Netgsm</option>
                <option value="iletimerkezi">İleti Merkezi</option>
                <option value="verimor">Verimor</option>
              </select>
              <input
                type="text"
                value={smsEdit.senderName || ''}
                onChange={(e) => setSmsEdit({ ...smsEdit, senderName: e.target.value })}
                placeholder="Gönderici Başlığı"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={smtpEdit.host || ''}
                onChange={(e) => setSmtpEdit({ ...smtpEdit, host: e.target.value })}
                placeholder="SMTP Sunucu"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="number"
                value={smtpEdit.port || 587}
                onChange={(e) => setSmtpEdit({ ...smtpEdit, port: Number(e.target.value) })}
                placeholder="Port"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <input
                type="text"
                value={testSmsPhone}
                onChange={(e) => setTestSmsPhone(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs w-36"
              />
              <button type="button" onClick={() => sendTestNotif('sms')} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold">
                Test SMS Logla
              </button>
              <input
                type="email"
                value={testEmailAddr}
                onChange={(e) => setTestEmailAddr(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs w-44"
              />
              <button type="button" onClick={() => sendTestNotif('email')} className="px-3 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-bold">
                Test E-posta Logla
              </button>
            </div>
          </div>

          {/* Staff Users */}
          <form onSubmit={handleCreateUser} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-950">Yönetici / Personel Kullanıcıları</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Ad Soyad"
                value={newUser.fullName}
                onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Kullanıcı Adı"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="email"
                required
                placeholder="E-posta"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Parola (min 8)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
              Kullanıcı Ekle
            </button>
          </form>
        </div>
      )}

      {mode === 'backup' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-950">Veritabanı Dışa Aktarma (SQL Yedek)</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tüm tabloları, ürünleri, müşterileri, siparişleri, iş kayıtlarını ve ön muhasebe hareketlerini tek bir SQL dosyası olarak indirir.
              </p>
              <button
                type="button"
                onClick={handleDownloadSql}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-950 text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                SQL Yedeğini İndir
              </button>
            </div>

            <form onSubmit={handleImportSql} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-950">Veritabanı İçe Aktarma (Geri Yükleme)</h3>
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                Uyarı: İçe aktarma öncesi mevcut veritabanının otomatik bir güvenlik yedeği sunucuda saklanır; tehlikeli SQL ifadeleri güvenlik filtresince reddedilir.
              </p>
              <textarea
                rows={4}
                required
                value={sqlImportText}
                onChange={(e) => setSqlImportText(e.target.value)}
                placeholder="SQL yedeği içeriğini yapıştırın..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                Güvenli Geri Yüklemeyi Başlat
              </button>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-950">
              Paylaşımlı Hosting (PHP & MySQL) Release Paketi ve Kurulum Bilgisi
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              <code>npm run build</code> sonrası oluşan <code>release/</code> klasörü Node.js gerektirmez. FTP ile sunucunuza aktardıktan sonra tarayıcıdan <code>/install.php</code> adresini açarak <code>u988165477_ulcisguvenligi</code> veritabanı bilgilerinizle kurulum sihirbazını tamamlayabilirsiniz.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
