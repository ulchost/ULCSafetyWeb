import React, { useState } from 'react';
import { ExternalLink, Info, ShieldAlert } from 'lucide-react';
import type { LegislationArticle } from '../types';
import type { AppRoute } from './Navbar';

interface LegislationViewProps {
  articles: LegislationArticle[];
  onNavigate: (route: AppRoute, slug?: string) => void;
}

export const LegislationView: React.FC<LegislationViewProps> = ({ articles, onNavigate }) => {
  const [tab, setTab] = useState<'legislation' | 'classes' | 'signs' | 'documents'>('legislation');

  const signGroups = [
    {
      title: 'Yasaklayıcı İşaretler',
      colorBox: 'bg-red-600 text-white',
      shape: 'Daire (Kırmızı çerçeve, beyaz zemin, siyah piktogram)',
      examples: 'Sigara İçilmez, Yetkisiz Kimse Giremez, Açık Alevle Yaklaşılmaz, Su ile Söndürmeyiniz.',
    },
    {
      title: 'Uyarı İşaretleri',
      colorBox: 'bg-amber-400 text-slate-950',
      shape: 'Üçgen (Sarı zemin, siyah çerçeve ve piktogram)',
      examples: 'Yüksek Gerilim Tehlikesi, Kaygan Zemin, Forklift Çalışma Alanı, Düşme Tehlikesi.',
    },
    {
      title: 'Zorunluluk (Emredici) İşaretleri',
      colorBox: 'bg-blue-600 text-white',
      shape: 'Daire (Mavi zemin, beyaz piktogram)',
      examples: 'Baret Tak, Koruyucu Gözlük Kullan, İş Ayakkabısı Giy, Emniyet Kemeri Bağla.',
    },
    {
      title: 'Yangınla Mücadele İşaretleri',
      colorBox: 'bg-red-700 text-white',
      shape: 'Dikdörtgen veya Kare (Kırmızı zemin, beyaz piktogram)',
      examples: 'Yangın Söndürme Tüpü, Yangın Dolabı, Yangın İhbar Butonu, Yangın Merdiveni.',
    },
    {
      title: 'Acil Çıkış ve İlkyardım İşaretleri',
      colorBox: 'bg-emerald-600 text-white',
      shape: 'Dikdörtgen veya Kare (Yeşil zemin, beyaz piktogram)',
      examples: 'Acil Çıkış Yönü, Acil Toplanma Noktası, İlkyardım Dolabı, Göz Duşu İstasyonu.',
    },
  ];

  return (
    <div className="bg-slate-50 min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <div className="text-xs font-medium text-amber-700">
            Resmî Kaynaklı Bilgilendirme Rehberi
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-950">
            İş Sağlığı ve Güvenliği Mevzuatı, Sınıflar ve İşaret Standartları
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            6331 Sayılı İş Sağlığı ve Güvenliği Kanunu, işyerlerinin tehlike sınıfları, A-B-C sınıfı iş güvenliği uzmanlığı, güvenlik işaretleri ve temel saha dokümanları hakkında bilgilendirici kaynak.
          </p>

          <div className="p-4 rounded-lg bg-slate-100 border border-slate-200 flex items-start gap-3 text-xs text-slate-700 leading-relaxed">
            <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Yasal Uyarı:</strong> Bu bölümdeki içerikler genel bilgilendirme amacı taşır; hukuki danışmanlık veya bağlayıcı mevzuat yorumu niteliğinde değildir. Yürürlükteki güncel hükümler, değişiklikler ve geçici madde tarihleri için daima Resmî Gazete ve T.C. Cumhurbaşkanlığı Mevzuat Bilgi Sistemi (mevzuat.gov.tr) kontrol edilmelidir.
            </span>
          </div>

          {/* Segmented Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            {[
              { id: 'legislation', label: 'Temel Mevzuat & Kanunlar' },
              { id: 'classes', label: 'Uzman & Tehlike Sınıfları' },
              { id: 'signs', label: 'İş Güvenliği İşaretleri' },
              { id: 'documents', label: 'Zorunlu Doküman ve Planlar' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Legislation Articles */}
        {tab === 'legislation' && (
          <div className="grid grid-cols-1 gap-5">
            {articles.map((art) => (
              <article
                key={art.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-amber-700">{art.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{art.law_no}</span>
                    <span aria-hidden="true">·</span>
                    <span>{art.law_date}</span>
                  </div>
                  <span className="font-mono">Son kontrol: {art.last_verified_date}</span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950">
                  {art.title}
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">{art.summary}</p>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-900">Öne Çıkan Hükümler: </strong>
                  {art.key_articles}
                </div>
                <div className="pt-1 flex items-center justify-between gap-4">
                  <a
                    href={art.official_source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-amber-600 underline underline-offset-4"
                  >
                    {art.official_source_name} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Tab 2: Specialist & Hazard Classes */}
        {tab === 'classes' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-950">
                İşyerlerinin Tehlike Sınıfları
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                İşyeri Tehlike Sınıfları Tebliği uyarınca her işyeri SGK sicil numarasındaki NACE ekonomik faaliyet koduna göre üç sınıftan birinde yer alır:
              </p>
              <div className="space-y-3">
                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                  <div className="font-display text-sm font-bold text-emerald-800">Az Tehlikeli Sınıf</div>
                  <p className="text-xs text-slate-600">
                    Büro faaliyetleri, perakende ticaret, gıda satışı, eğitim kurumları vb. Risk değerlendirmesi yenileme süresi azami 6 yıl, temel İSG eğitimi periyodu 3 yıldır.
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                  <div className="font-display text-sm font-bold text-amber-800">Tehlikeli Sınıf</div>
                  <p className="text-xs text-slate-600">
                    Orta ölçekli imalat, tekstil, oto bakım, marangozluk, depo ve lojistik hizmetleri vb. Risk değerlendirmesi 4 yıl, temel eğitim periyodu 2 yıldır.
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                  <div className="font-display text-sm font-bold text-red-800">Çok Tehlikeli Sınıf</div>
                  <p className="text-xs text-slate-600">
                    İnşaat, madencilik, kimya üretimi, yüksek gerilim, ağır sanayi vb. Risk değerlendirmesi 2 yıl, temel eğitim periyodu yılda 1 kezdir.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-950">
                İş Güvenliği Uzmanlığı Sınıfları (A, B, C)
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                6331 Sayılı Kanun ve ilgili yönetmelik kapsamında uzmanların görev yapabilecekleri işyeri sınıfları belge derecelerine göre belirlenir (geçici görevlendirme uzatma maddeleri için güncel Resmî Gazete takip edilmelidir):
              </p>
              <div className="space-y-3">
                <div className="p-4 rounded-lg border border-slate-200 space-y-1">
                  <div className="font-display text-sm font-bold text-slate-950">C Sınıfı İş Güvenliği Uzmanı</div>
                  <p className="text-xs text-slate-600">
                    Temel olarak <strong>Az Tehlikeli</strong> sınıfta yer alan işyerlerinde görev yapar. (Kanun veya geçici maddelerle tanınan istisnalar Resmî Gazete’den doğrulanmalıdır.)
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-slate-200 space-y-1">
                  <div className="font-display text-sm font-bold text-slate-950">B Sınıfı İş Güvenliği Uzmanı</div>
                  <p className="text-xs text-slate-600">
                    <strong>Az Tehlikeli ve Tehlikeli</strong> sınıfta yer alan işyerlerinde görev yapabilir.
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-slate-200 space-y-1">
                  <div className="font-display text-sm font-bold text-slate-950">A Sınıfı İş Güvenliği Uzmanı</div>
                  <p className="text-xs text-slate-600">
                    <strong>Az Tehlikeli, Tehlikeli ve Çok Tehlikeli</strong> tüm işyerlerinde görev alma yetkisine sahiptir.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Safety Signs */}
        {tab === 'signs' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {signGroups.map((sg) => (
                <div key={sg.title} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className={`px-3 py-2 rounded-lg text-xs font-bold inline-block ${sg.colorBox}`}>
                    {sg.title}
                  </div>
                  <div className="text-xs font-semibold text-slate-800">{sg.shape}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{sg.examples}</p>
                </div>
              ))}
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-950">
                  Mevzuata Uygun Levha İhtiyaçlarınız İçin
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Tüm yasak, uyarı, zorunluluk, yangın ve tahliye levhalarını ULCStore’dan hemen sipariş edebilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('store')}
                className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap"
              >
                ULCStore Levha Kataloğu
              </button>
            </div>
          </div>
        )}

        {/* Tab 4: Documents & Employer Obligations */}
        {tab === 'documents' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-xl font-bold text-slate-950">
                  İşveren Yükümlülükleri ve Temel İSG Dokümanları
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  6331 Sayılı Kanun kapsamında işverenlerin sahada görünür ve güncel tutması gereken temel doküman ve görsel düzenlemeler:
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {[
                { t: 'Acil Durum Planı ve Tahliye Krokileri', d: 'Her katta ve çıkış noktalarında "Buradasınız" konumlu kaçış yolu ve toplanma alanı panoları asılı olmalıdır.' },
                { t: 'Sağlık ve Güvenlik İşaret Levhaları', d: 'Tehlike kaynaklarına göre görünür mesafede standart piktogramlı levhalar ve zemin şeritleri uygulanmalıdır.' },
                { t: 'KKD Zimmet ve Kullanım Kayıtları', d: 'Çalışanlara teslim edilen baret, ayakkabı, eldiven ve koruyucu ekipmanların imza karşılığı zimmet formları tutulmalıdır.' },
                { t: 'Ramak Kala ve İş Başı Eğitim Formları', d: 'Saha ramak kala bildirim kutuları, formları ve periyodik bilgilendirme katılım tutanakları düzenli arşivlenmelidir.' },
              ].map((item) => (
                <div key={item.t} className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                  <div className="font-display font-bold text-slate-950">{item.t}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.d}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
