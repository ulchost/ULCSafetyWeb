import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Database,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import type { AuthUser, Category, CmsPage, CustomerRecord, JobRecord, OrderRecord, Product, QuoteRecord } from '../../types';
import { apiRequest, setAuthToken } from '../../api/client';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminDashboardTab, type DashboardData } from './AdminDashboardTab';
import { AdminCatalogTab } from './AdminCatalogTab';
import { AdminOrdersQuotesTab } from './AdminOrdersQuotesTab';
import { AdminJobsCustomersTab } from './AdminJobsCustomersTab';
import { AdminAccountingTab, type AccountingOverviewData } from './AdminAccountingTab';
import { AdminSettingsCmsTab } from './AdminSettingsCmsTab';
import { BrandMark } from '../BrandMark';

type AdminSection =
  | 'dashboard'
  | 'orders'
  | 'catalog'
  | 'jobs'
  | 'accounting'
  | 'cms'
  | 'settings'
  | 'backup';

interface AdminPanelProps {
  authUser: AuthUser | null;
  onAuthChange: (user: AuthUser | null) => void;
  onExitToSite: () => void;
  onRefreshBootstrap: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  authUser,
  onAuthChange,
  onExitToSite,
  onRefreshBootstrap,
}) => {
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [accounting, setAccounting] = useState<AccountingOverviewData | null>(null);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [settingsData, setSettingsData] = useState<any>(null);

  const isAdmin = Boolean(authUser && ['super_admin', 'admin', 'staff'].includes(authUser.role));

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [dash, prods, cats, ords, qts, jbs, custs, acc, pgs, sets] = await Promise.all([
        apiRequest<DashboardData>('/api/admin/dashboard'),
        apiRequest<{ products: Product[] }>('/api/admin/products'),
        apiRequest<{ categories: Category[] }>('/api/admin/categories'),
        apiRequest<{ orders: OrderRecord[] }>('/api/admin/orders'),
        apiRequest<{ quotes: QuoteRecord[] }>('/api/admin/quotes'),
        apiRequest<{ jobs: JobRecord[] }>('/api/admin/jobs'),
        apiRequest<{ customers: CustomerRecord[] }>('/api/admin/customers'),
        apiRequest<AccountingOverviewData>('/api/admin/accounting/overview'),
        apiRequest<{ pages: CmsPage[] }>('/api/admin/pages'),
        apiRequest<any>('/api/admin/settings'),
      ]);
      setDashboard(dash);
      setProducts(prods.products || []);
      setCategories(cats.categories || []);
      setOrders(ords.orders || []);
      setQuotes(qts.quotes || []);
      setJobs(jbs.jobs || []);
      setCustomers(custs.customers || []);
      setAccounting(acc);
      setPages(pgs.pages || []);
      setSettingsData(sets);
    } catch {
      // session expired or network issue
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefreshAll = () => {
    loadAll();
    onRefreshBootstrap();
  };

  if (!isAdmin) {
    return (
      <AdminAuthGate
        onSuccess={(u) => onAuthChange(u)}
        onExitToSite={onExitToSite}
      />
    );
  }

  const menu: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'Siparişler & Teklifler', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'catalog', label: 'Ürünler & Stok', icon: <Package className="w-4 h-4" /> },
    { id: 'jobs', label: 'İş Takip & Müşteriler', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'accounting', label: 'Satış & Ön Muhasebe', icon: <Wallet className="w-4 h-4" /> },
    { id: 'cms', label: 'Sayfa, Menü & SEO', icon: <FileText className="w-4 h-4" /> },
    { id: 'settings', label: 'Ayarlar & Entegrasyon', icon: <Settings className="w-4 h-4" /> },
    { id: 'backup', label: 'Veritabanı Yedekleme', icon: <Database className="w-4 h-4" /> },
  ];

  const activeLabel = menu.find((m) => m.id === section)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-slate-950 text-slate-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex items-center justify-center lg:justify-start">
          <div className="bg-white rounded-lg px-3 py-1.5 w-full flex items-center justify-center lg:justify-start">
            <BrandMark compact />
          </div>
        </div>

        <nav aria-label="Yönetim Menüsü" className="p-3 space-y-1 flex-1 overflow-x-auto lg:overflow-visible flex lg:flex-col gap-1">
          {menu.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-left ${
                section === item.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs">
          <div className="truncate">
            <div className="font-semibold text-white truncate">{authUser?.fullName}</div>
            <div className="text-slate-400">{authUser?.role}</div>
          </div>
          <button
            type="button"
            aria-label="Yönetici çıkışı"
            onClick={() => {
              setAuthToken(null);
              onAuthChange(null);
            }}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 h-14 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 truncate">
            Yönetim Paneli <span aria-hidden="true">/</span>{' '}
            <span className="font-semibold text-slate-950">{activeLabel}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExitToSite}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Siteye Git
            </button>
            <button
              type="button"
              onClick={handleRefreshAll}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Verileri Yenile
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {section === 'dashboard' && <AdminDashboardTab data={dashboard} />}
          {section === 'orders' && (
            <AdminOrdersQuotesTab orders={orders} quotes={quotes} onRefresh={handleRefreshAll} />
          )}
          {section === 'catalog' && (
            <AdminCatalogTab products={products} categories={categories} onRefresh={handleRefreshAll} />
          )}
          {section === 'jobs' && (
            <AdminJobsCustomersTab
              jobs={jobs}
              customers={customers}
              jobStatuses={
                settingsData?.settings?.jobStatuses || [
                  'Yeni İş',
                  'Teklif Hazırlanıyor',
                  'Teklif Verildi',
                  'Onay Bekliyor',
                  'Onaylandı',
                  'Tasarım Aşamasında',
                  'Baskı Aşamasında',
                  'Uygulama Aşamasında',
                  'Beklemede',
                  'Tamamlandı',
                  'Teslim Edildi',
                  'İptal',
                ]
              }
              onRefresh={handleRefreshAll}
            />
          )}
          {section === 'accounting' && (
            <AdminAccountingTab
              data={accounting}
              customers={customers}
              jobs={jobs}
              onRefresh={handleRefreshAll}
            />
          )}
          {(section === 'cms' || section === 'settings' || section === 'backup') && (
            <AdminSettingsCmsTab
              mode={section}
              pages={pages}
              settingsData={settingsData}
              onRefresh={handleRefreshAll}
            />
          )}
        </main>
      </div>
    </div>
  );
};
