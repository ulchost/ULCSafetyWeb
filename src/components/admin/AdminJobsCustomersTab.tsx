import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { CustomerRecord, JobRecord } from '../../types';
import { apiRequest } from '../../api/client';
import { formatTrDate, formatTry } from '../../utils/format';

interface AdminJobsCustomersTabProps {
  jobs: JobRecord[];
  customers: CustomerRecord[];
  jobStatuses: string[];
  onRefresh: () => void;
}

export const AdminJobsCustomersTab: React.FC<AdminJobsCustomersTabProps> = ({
  jobs,
  customers,
  jobStatuses,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'jobs' | 'customers'>('jobs');
  const [showJobForm, setShowJobForm] = useState(false);
  const [showCustForm, setShowCustForm] = useState(false);
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<{
    customer: CustomerRecord;
    orders: Array<{ order_code: string; grand_total: number; order_status: string }>;
    jobs: JobRecord[];
    ledger: { totalSales: number; totalCollections: number; remainingBalance: number };
  } | null>(null);

  const [jobForm, setJobForm] = useState({
    customer_id: customers[0]?.id || 1,
    title: '',
    category: 'Tasarım, Baskı ve Yerinde Uygulama',
    planned_delivery_date: '',
    status: 'Yeni İş',
    description: '',
    total_amount: 0,
    paid_amount: 0,
  });

  const [custForm, setCustForm] = useState({
    customer_type: 'corporate',
    full_name: '',
    company_name: '',
    phone: '',
    email: '',
    address: '',
    city: 'Adıyaman',
    district: 'Merkez',
    tax_office: '',
    tax_no: '',
    notes: '',
  });

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/jobs', {
      method: 'POST',
      body: JSON.stringify(jobForm),
    });
    setShowJobForm(false);
    setJobForm({ ...jobForm, title: '', description: '', total_amount: 0, paid_amount: 0 });
    onRefresh();
  };

  const handleJobStatus = async (id: number, status: string) => {
    await apiRequest(`/api/admin/jobs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    onRefresh();
  };

  const handleCreateCust = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/customers', {
      method: 'POST',
      body: JSON.stringify(custForm),
    });
    setShowCustForm(false);
    setCustForm({
      customer_type: 'corporate',
      full_name: '',
      company_name: '',
      phone: '',
      email: '',
      address: '',
      city: 'Adıyaman',
      district: 'Merkez',
      tax_office: '',
      tax_no: '',
      notes: '',
    });
    onRefresh();
  };

  const openCustDetail = async (id: number) => {
    const res = await apiRequest<{
      customer: CustomerRecord;
      orders: Array<{ order_code: string; grand_total: number; order_status: string }>;
      jobs: JobRecord[];
      ledger: { totalSales: number; totalCollections: number; remainingBalance: number };
    }>(`/api/admin/customers/${id}`);
    setSelectedCustomerDetail(res);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('jobs')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
              subTab === 'jobs' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            İş Takip & Hizmetler ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('customers')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
              subTab === 'customers' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            Müşteriler & Cari ({customers.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            subTab === 'jobs' ? setShowJobForm((v) => !v) : setShowCustForm((v) => !v)
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          {subTab === 'jobs' ? 'Yeni İş Kaydı' : 'Yeni Müşteri Ekle'}
        </button>
      </div>

      {subTab === 'jobs' && showJobForm && (
        <form onSubmit={handleCreateJob} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-950">Yeni İş / Proje Kaydı</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Müşteri *</label>
              <select
                value={jobForm.customer_id}
                onChange={(e) => setJobForm({ ...jobForm, customer_id: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name ? `${c.company_name} (${c.full_name})` : c.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">İş Tanımı *</label>
              <input
                type="text"
                required
                value={jobForm.title}
                onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                placeholder="Örn: Fabrika Acil Durum Kaçış Planları"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
              <input
                type="text"
                value={jobForm.category}
                onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Planlanan Teslim</label>
              <input
                type="date"
                value={jobForm.planned_delivery_date}
                onChange={(e) => setJobForm({ ...jobForm, planned_delivery_date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">İş Bedeli (TL)</label>
              <input
                type="number"
                value={jobForm.total_amount}
                onChange={(e) => setJobForm({ ...jobForm, total_amount: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Başlangıç Durumu</label>
              <select
                value={jobForm.status}
                onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {jobStatuses.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            rows={2}
            placeholder="İş kapsamı ve saha notları..."
            value={jobForm.description}
            onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <button type="submit" className="px-5 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
            İşi Kaydet
          </button>
        </form>
      )}

      {subTab === 'customers' && showCustForm && (
        <form onSubmit={handleCreateCust} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-950">Yeni Müşteri Kartı</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <select
              value={custForm.customer_type}
              onChange={(e) => setCustForm({ ...custForm, customer_type: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="corporate">Kurumsal</option>
              <option value="individual">Bireysel</option>
            </select>
            <input
              type="text"
              required
              placeholder="Yetkili Ad Soyad *"
              value={custForm.full_name}
              onChange={(e) => setCustForm({ ...custForm, full_name: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Firma Unvanı"
              value={custForm.company_name}
              onChange={(e) => setCustForm({ ...custForm, company_name: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="tel"
              required
              placeholder="Telefon *"
              value={custForm.phone}
              onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="email"
              placeholder="E-posta"
              value={custForm.email}
              onChange={(e) => setCustForm({ ...custForm, email: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Vergi Dairesi"
              value={custForm.tax_office}
              onChange={(e) => setCustForm({ ...custForm, tax_office: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Vergi No"
              value={custForm.tax_no}
              onChange={(e) => setCustForm({ ...custForm, tax_no: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button type="submit" className="px-5 py-2 rounded-lg bg-slate-950 text-white text-xs font-bold">
            Müşteriyi Kaydet
          </button>
        </form>
      )}

      {selectedCustomerDetail && subTab === 'customers' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="font-mono text-xs text-amber-700">{selectedCustomerDetail.customer.customer_code}</span>
              <h3 className="font-display text-lg font-bold text-slate-950">
                {selectedCustomerDetail.customer.company_name || selectedCustomerDetail.customer.full_name}
              </h3>
            </div>
            <button type="button" onClick={() => setSelectedCustomerDetail(null)} className="text-xs text-slate-500">
              Kapat
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Toplam Satış</div>
              <div className="font-mono font-bold text-slate-950 mt-0.5">
                {formatTry(selectedCustomerDetail.ledger.totalSales)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Toplam Tahsilat</div>
              <div className="font-mono font-bold text-emerald-700 mt-0.5">
                {formatTry(selectedCustomerDetail.ledger.totalCollections)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Kalan Bakiye</div>
              <div className="font-mono font-bold text-amber-700 mt-0.5">
                {formatTry(selectedCustomerDetail.ledger.remainingBalance)}
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-600">
            Bağlı İşler: {selectedCustomerDetail.jobs.length} · Mağaza Siparişleri: {selectedCustomerDetail.orders.length}
          </div>
        </div>
      )}

      {subTab === 'jobs' ? (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-mono font-bold text-amber-700">{j.job_code}</div>
                  <h3 className="font-display text-base font-bold text-slate-950">{j.title}</h3>
                  <div className="text-xs text-slate-500">
                    {j.company_name || j.customer_name} · Planlanan Teslim: {formatTrDate(j.planned_delivery_date)}
                  </div>
                </div>
                <select
                  aria-label={`İş durumu ${j.job_code}`}
                  value={j.status}
                  onChange={(e) => handleJobStatus(j.id, e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {jobStatuses.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              {j.description && <p className="text-xs text-slate-600">{j.description}</p>}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <span className="text-slate-400 block">İş Bedeli</span>
                  <span className="font-mono font-bold text-slate-950 tabular-nums">{formatTry(j.total_amount)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Tahsil Edilen</span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">{formatTry(j.paid_amount)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Kalan Alacak</span>
                  <span className="font-mono font-bold text-amber-700 tabular-nums">
                    {formatTry(j.financials?.remainingBalance ?? j.total_amount - j.paid_amount)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">İş Giderleri</span>
                  <span className="font-mono font-bold text-slate-700 tabular-nums">{formatTry(j.expenses_total)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4">Kod</th>
                <th className="py-3 px-4">Müşteri / Firma</th>
                <th className="py-3 px-4">Telefon</th>
                <th className="py-3 px-4 text-right">Toplam Satış</th>
                <th className="py-3 px-4 text-right">Tahsilat</th>
                <th className="py-3 px-4 text-right">Bakiye</th>
                <th className="py-3 px-4 text-right">Detay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono">{c.customer_code}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-950">{c.company_name || c.full_name}</div>
                    <div className="text-slate-500">{c.customer_type === 'corporate' ? 'Kurumsal' : 'Bireysel'}</div>
                  </td>
                  <td className="py-3 px-4 font-mono">{c.phone}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{formatTry(c.ledger?.totalSales || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">{formatTry(c.ledger?.totalCollections || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">{formatTry(c.ledger?.remainingBalance || 0)}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openCustDetail(c.id)}
                      className="px-3 py-1.5 rounded-md border border-slate-200 font-semibold hover:bg-slate-100"
                    >
                      Cari Kart
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
