import React, { useState } from 'react';
import type { CustomerRecord, JobRecord } from '../../types';
import { apiRequest } from '../../api/client';
import { formatTrDate, formatTry, PAYMENT_METHOD_LABELS } from '../../utils/format';

export interface AccountingOverviewData {
  sales: Array<{
    id: number;
    sale_code: string;
    sale_type: string;
    customer_id: number | null;
    customer_name: string;
    sale_date: string;
    total_amount: number;
    paid_amount: number;
    payment_method: string;
    description: string;
    status: 'active' | 'reversed';
  }>;
  collections: Array<{
    id: number;
    collection_code: string;
    customer_id: number | null;
    amount: number;
    method: string;
    collection_date: string;
    notes: string;
    status: 'active' | 'reversed';
  }>;
  expenses: Array<{
    id: number;
    expense_code: string;
    title: string;
    category: string;
    expense_date: string;
    amount: number;
    payment_method: string;
    status: 'active' | 'reversed';
  }>;
  accounts: Array<{
    id: number;
    name: string;
    account_type: string;
    bank_name: string;
    iban: string;
    balance: number;
  }>;
  transactions: Array<{
    id: number;
    account_id: number;
    tx_type: string;
    amount: number;
    description: string;
    created_at: string;
  }>;
  summary: {
    grossSalesRevenue: number;
    collectedCashRevenue: number;
    totalExpenses: number;
    accrualNetProfit: number;
    cashFlowNet: number;
    methodologyNote: string;
  };
}

interface AdminAccountingTabProps {
  data: AccountingOverviewData | null;
  customers: CustomerRecord[];
  jobs: JobRecord[];
  onRefresh: () => void;
}

export const AdminAccountingTab: React.FC<AdminAccountingTabProps> = ({
  data,
  customers,
  jobs,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'sales' | 'collections' | 'expenses' | 'cash' | 'reports'>('sales');
  const [saleForm, setSaleForm] = useState({
    customer_id: '',
    customer_name: '',
    sale_type: 'manual',
    total_amount: 0,
    paid_amount: 0,
    payment_method: 'bank_transfer',
    description: '',
  });
  const [colForm, setColForm] = useState({
    customer_id: '',
    job_id: '',
    amount: 0,
    method: 'cash',
    account_id: 1,
    notes: '',
  });
  const [expForm, setExpForm] = useState({
    title: '',
    category: 'Üretim Malzemesi',
    amount: 0,
    payment_method: 'cash',
    account_id: 1,
    job_id: '',
    description: '',
  });
  const [transferForm, setTransferForm] = useState({
    fromAccountId: 1,
    toAccountId: 2,
    amount: 0,
    description: 'Kasa - Banka Virman',
  });
  const [error, setError] = useState('');

  if (!data) {
    return <div className="p-8 text-sm text-slate-500">Ön muhasebe verileri yükleniyor...</div>;
  }

  const submitSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const cust = customers.find((c) => String(c.id) === saleForm.customer_id);
      await apiRequest('/api/admin/sales', {
        method: 'POST',
        body: JSON.stringify({
          ...saleForm,
          customer_id: saleForm.customer_id ? Number(saleForm.customer_id) : null,
          customer_name: saleForm.customer_name || cust?.company_name || cust?.full_name || 'Perakende Müşteri',
        }),
      });
      setSaleForm({ ...saleForm, total_amount: 0, paid_amount: 0, description: '' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Satış eklenemedi.');
    }
  };

  const reverseSale = async (id: number) => {
    await apiRequest(`/api/admin/sales/${id}/reverse`, { method: 'POST' });
    onRefresh();
  };

  const submitCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/admin/collections', {
        method: 'POST',
        body: JSON.stringify({
          ...colForm,
          customer_id: colForm.customer_id ? Number(colForm.customer_id) : null,
          job_id: colForm.job_id ? Number(colForm.job_id) : null,
        }),
      });
      setColForm({ ...colForm, amount: 0, notes: '' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tahsilat eklenemedi.');
    }
  };

  const reverseCollection = async (id: number) => {
    await apiRequest(`/api/admin/collections/${id}/reverse`, { method: 'POST' });
    onRefresh();
  };

  const submitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/admin/expenses', {
        method: 'POST',
        body: JSON.stringify({
          ...expForm,
          job_id: expForm.job_id ? Number(expForm.job_id) : null,
        }),
      });
      setExpForm({ ...expForm, title: '', amount: 0, description: '' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gider kaydedilemedi.');
    }
  };

  const submitTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/admin/accounts/transfer', {
        method: 'POST',
        body: JSON.stringify(transferForm),
      });
      setTransferForm({ ...transferForm, amount: 0 });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer yapılamadı.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
        <strong>Ön Muhasebe Kapsamı:</strong> Bu modül işletme içi satış, tahsilat, cari bakiye, gider ve kasa/banka takibi içindir; resmi muhasebe veya e-fatura yazılımı yerine geçmez. Hatalı kayıtlar silinmez, ters kayıt (iptal) ile izlenebilirlik korunur.
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg w-fit">
        {[
          { id: 'sales', label: 'Satışlar' },
          { id: 'collections', label: 'Tahsilatlar' },
          { id: 'expenses', label: 'Giderler' },
          { id: 'cash', label: 'Kasa & Banka' },
          { id: 'reports', label: 'Kâr-Zarar & Raporlar' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold ${
              tab === t.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

      {/* SALES */}
      {tab === 'sales' && (
        <div className="space-y-6">
          <form onSubmit={submitSale} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-950">Manuel Satış Kaydı Oluştur</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={saleForm.customer_id}
                onChange={(e) => setSaleForm({ ...saleForm, customer_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">Misafir / Cari Seçimsiz</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.company_name || c.full_name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Müşteri / Ünvan (Boşsa seçili cari)"
                value={saleForm.customer_name}
                onChange={(e) => setSaleForm({ ...saleForm, customer_name: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="number"
                required
                placeholder="Toplam Tutar (TL)"
                value={saleForm.total_amount || ''}
                onChange={(e) => setSaleForm({ ...saleForm, total_amount: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <input
                type="number"
                placeholder="Peşin Tahsil Edilen (TL)"
                value={saleForm.paid_amount || ''}
                onChange={(e) => setSaleForm({ ...saleForm, paid_amount: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={saleForm.sale_type}
                onChange={(e) => setSaleForm({ ...saleForm, sale_type: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="product">Ürün Satışı</option>
                <option value="service">Hizmet Satışı</option>
                <option value="job">İş Bazlı Satış</option>
                <option value="manual">Manuel Satış</option>
              </select>
              <input
                type="text"
                placeholder="Satış Açıklaması"
                value={saleForm.description}
                onChange={(e) => setSaleForm({ ...saleForm, description: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
              Satış Kaydet
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Kod</th>
                  <th className="py-3 px-4">Müşteri</th>
                  <th className="py-3 px-4">Tarih</th>
                  <th className="py-3 px-4">Açıklama</th>
                  <th className="py-3 px-4 text-right">Tutar</th>
                  <th className="py-3 px-4 text-right">Durum / İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.sales.map((s) => (
                  <tr key={s.id} className={s.status === 'reversed' ? 'opacity-55 bg-slate-50' : ''}>
                    <td className="py-3 px-4 font-mono font-semibold">{s.sale_code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{s.customer_name}</td>
                    <td className="py-3 px-4 font-mono">{formatTrDate(s.sale_date)}</td>
                    <td className="py-3 px-4 text-slate-600">{s.description}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                      {formatTry(s.total_amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {s.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => reverseSale(s.id)}
                          className="text-red-600 hover:underline font-semibold"
                        >
                          Ters Kayıt (İptal)
                        </button>
                      ) : (
                        <span className="text-slate-500">Ters Kayıtlı</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COLLECTIONS */}
      {tab === 'collections' && (
        <div className="space-y-6">
          <form onSubmit={submitCollection} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-950">Yeni Tahsilat Girişi</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={colForm.customer_id}
                onChange={(e) => setColForm({ ...colForm, customer_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">Müşteri Seçin (Opsiyonel)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.company_name || c.full_name}</option>
                ))}
              </select>
              <select
                value={colForm.job_id}
                onChange={(e) => setColForm({ ...colForm, job_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">Bağlı İş (Opsiyonel)</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>{j.job_code} — {j.title}</option>
                ))}
              </select>
              <input
                type="number"
                required
                placeholder="Tahsilat Tutarı (TL)"
                value={colForm.amount || ''}
                onChange={(e) => setColForm({ ...colForm, amount: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <select
                value={colForm.account_id}
                onChange={(e) => setColForm({ ...colForm, account_id: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={colForm.method}
                onChange={(e) => setColForm({ ...colForm, method: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="cash">Nakit</option>
                <option value="bank_transfer">Havale / EFT</option>
                <option value="credit_card">Kredi Kartı</option>
                <option value="other">Diğer</option>
              </select>
              <input
                type="text"
                placeholder="Tahsilat Açıklaması"
                value={colForm.notes}
                onChange={(e) => setColForm({ ...colForm, notes: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
              Tahsilat Kaydet
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Kod</th>
                  <th className="py-3 px-4">Tarih</th>
                  <th className="py-3 px-4">Yöntem</th>
                  <th className="py-3 px-4">Not</th>
                  <th className="py-3 px-4 text-right">Tutar</th>
                  <th className="py-3 px-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.collections.map((c) => (
                  <tr key={c.id} className={c.status === 'reversed' ? 'opacity-55 bg-slate-50' : ''}>
                    <td className="py-3 px-4 font-mono font-semibold">{c.collection_code}</td>
                    <td className="py-3 px-4 font-mono">{formatTrDate(c.collection_date)}</td>
                    <td className="py-3 px-4">{PAYMENT_METHOD_LABELS[c.method] || c.method}</td>
                    <td className="py-3 px-4 text-slate-600">{c.notes}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                      {formatTry(c.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {c.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => reverseCollection(c.id)}
                          className="text-red-600 hover:underline font-semibold"
                        >
                          Ters Kayıt
                        </button>
                      ) : (
                        <span className="text-slate-500">Ters Kayıtlı</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EXPENSES */}
      {tab === 'expenses' && (
        <div className="space-y-6">
          <form onSubmit={submitExpense} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-950">Gider Kaydı Ekle</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Gider Adı *"
                value={expForm.title}
                onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="text"
                placeholder="Kategori"
                value={expForm.category}
                onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="number"
                required
                placeholder="Tutar (TL)"
                value={expForm.amount || ''}
                onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={expForm.account_id}
                onChange={(e) => setExpForm({ ...expForm, account_id: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
              <select
                value={expForm.job_id}
                onChange={(e) => setExpForm({ ...expForm, job_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">İlgili İş Yok (Genel Gider)</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>{j.job_code} — {j.title}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Açıklama"
                value={expForm.description}
                onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
              Gideri Kaydet
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Kod</th>
                  <th className="py-3 px-4">Gider</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Tarih</th>
                  <th className="py-3 px-4 text-right">Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 px-4 font-mono">{ex.expense_code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{ex.title}</td>
                    <td className="py-3 px-4 text-slate-600">{ex.category}</td>
                    <td className="py-3 px-4 font-mono">{formatTrDate(ex.expense_date)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-red-700">
                      {formatTry(ex.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CASH & BANK */}
      {tab === 'cash' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.accounts.map((acc) => (
              <div key={acc.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                <div className="text-xs text-slate-500">{acc.account_type === 'cash' ? 'Nakit Kasa' : acc.bank_name}</div>
                <div className="font-display text-base font-bold text-slate-950">{acc.name}</div>
                {acc.iban && <div className="font-mono text-xs text-slate-500">{acc.iban}</div>}
                <div className="font-mono tabular-nums text-2xl font-extrabold text-slate-950 pt-2">
                  {formatTry(acc.balance)}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={submitTransfer} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-950">Kasa / Banka Arası Transfer</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={transferForm.fromAccountId}
                onChange={(e) => setTransferForm({ ...transferForm, fromAccountId: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>Çıkış: {a.name}</option>
                ))}
              </select>
              <select
                value={transferForm.toAccountId}
                onChange={(e) => setTransferForm({ ...transferForm, toAccountId: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>Giriş: {a.name}</option>
                ))}
              </select>
              <input
                type="number"
                required
                placeholder="Tutar (TL)"
                value={transferForm.amount || ''}
                onChange={(e) => setTransferForm({ ...transferForm, amount: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
                Transfer Yap
              </button>
            </div>
          </form>
        </div>
      )}

      {/* REPORTS */}
      {tab === 'reports' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h3 className="font-display text-lg font-bold text-slate-950">Kâr-Zarar ve Nakit Akışı Özeti</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Aktif Satış Cirosu</div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-950 mt-1">
                {formatTry(data.summary.grossSalesRevenue)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Tahsil Edilen Nakit</div>
              <div className="font-mono tabular-nums text-lg font-bold text-emerald-700 mt-1">
                {formatTry(data.summary.collectedCashRevenue)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Toplam Giderler</div>
              <div className="font-mono tabular-nums text-lg font-bold text-red-700 mt-1">
                {formatTry(data.summary.totalExpenses)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Tahakkuk Net Farkı</div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-950 mt-1">
                {formatTry(data.summary.accrualNetProfit)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Nakit Akışı Net</div>
              <div className="font-mono tabular-nums text-lg font-bold text-amber-700 mt-1">
                {formatTry(data.summary.cashFlowNet)}
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{data.summary.methodologyNote}</p>
        </div>
      )}
    </div>
  );
};
