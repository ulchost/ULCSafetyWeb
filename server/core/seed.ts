import type { DatabaseSync } from 'node:sqlite';

export function seedInitialData(db: DatabaseSync): void {
  const existingSetting = db.prepare('SELECT key_name FROM settings WHERE key_name = ?').get('site');
  if (existingSetting) return;

  const defaultSettings: Record<string, unknown> = {
    site: {
      siteName: 'ULC İŞ GÜVENLİĞİ',
      siteDescription:
        'Adıyaman ve Türkiye genelinde iş güvenliği levhaları, KKD ekipmanları, acil durum ve kaçış planları, baskı ve yerinde uygulama çözümleri.',
      phone: '0552 708 49 80',
      email: 'info@ulcmedya.com',
      address: 'Mimar Sinan Mh, Karapınar Cd, No:48 – Merkez/Adıyaman',
      whatsapp: '905527084980',
      logoUrl: '/assets/aistudio/cropped-WEB-BANNER_f783b73d.webp',
      faviconUrl: '/assets/aistudio/cropped-WEB-BANNER_f783b73d.webp',
      openingMessage:
        'Kurumsal iş güvenliği levhaları, acil durum kaçış planları ve KKD ihtiyaçlarınız için aynı gün teklif ve hızlı üretim.',
      mapsUrl: 'https://maps.google.com/?q=Mimar+Sinan+Mh+Karapinar+Cd+No+48+Adiyaman',
      footerText: 'ULC İş Güvenliği — Tasarım, Baskı, Uygulama ve ULCStore Tedarik Merkezi.',
      social: {
        instagram: 'https://instagram.com/ulcisguvenligi',
        facebook: 'https://facebook.com/ulcisguvenligi',
        twitter: 'https://x.com/ulcisguvenligi',
        youtube: 'https://youtube.com/@ulcisguvenligi',
      },
    },
    seo: {
      defaultTitle: 'ULC İş Güvenliği | Levha, Ekipman, Kaçış Planı ve İSG Çözümleri',
      defaultDescription:
        'Adıyaman ve Türkiye genelinde iş güvenliği levhaları, KKD ekipmanları, acil durum kaçış planları, tasarım, baskı, uygulama ve ULCStore online satış.',
      canonicalBase: 'https://ulcisguvenligi.com',
    },
    payment: {
      bankTransferEnabled: true,
      bankAccounts: [
        {
          id: 'bank-1',
          bankName: 'Örnek Banka (Yönetim Panelinden Güncelleyiniz)',
          accountHolder: 'ULC İŞ GÜVENLİĞİ',
          iban: 'TR00 0000 0000 0000 0000 0000 00',
          description: 'Sipariş kodunu açıklama kısmına yazınız.',
          instructions: 'Ödeme onayı sonrası üretiminiz veya sevkiyatınız aynı iş günü başlatılır.',
        },
      ],
      creditCardEnabled: true,
      creditCardProvider: 'iyzico',
      creditCardMode: 'test',
      merchantId: '',
      apiKey: '',
      secretKey: '',
      callbackUrl: '/api/payments/callback',
      cardNote:
        'Kredi kartı entegrasyonu için iyzico, PayTR veya Param sözleşme ve API anahtarları gereklidir; aktif sözleşme olmadan test modu yalnızca simülasyon amaçlıdır.',
      alternativeMethods: [
        {
          id: 'alt-1',
          name: 'Kurumsal Cari / Fatura Sonrası Ödeme',
          enabled: true,
          instructions: 'Onaylı kurumsal firmalar için teslimat veya iş bitiminde cari hesap üzerinden tahsilat.',
        },
      ],
    },
    sms: {
      enabled: false,
      provider: 'netgsm',
      apiUrl: 'https://api.netgsm.com.tr/sms/send/get',
      username: '',
      password: '',
      apiToken: '',
      senderName: 'ULCISG',
      extraParams: '',
      disclaimer: 'Gerçek SMS gönderimi için Netgsm, İleti Merkezi veya Verimor API sözleşmesi gereklidir. Test modunda gönderimler yalnızca loglanır.',
    },
    smtp: {
      enabled: false,
      host: 'smtp.example.com',
      port: 587,
      username: '',
      password: '',
      encryption: 'tls',
      fromName: 'ULC İş Güvenliği',
      fromEmail: 'info@ulcmedya.com',
      disclaimer: 'Canlı e-posta gönderimi için geçerli SMTP sunucu ve kimlik bilgileri tanımlanmalıdır.',
    },
    cargo: {
      flatRate: 95,
      freeThreshold: 2500,
      defaultCompany: 'Yurtiçi Kargo (Manuel Takip)',
      companies: [
        { id: 'yurtici', name: 'Yurtiçi Kargo', trackingBaseUrl: 'https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=', apiReady: false },
        { id: 'aras', name: 'Aras Kargo', trackingBaseUrl: 'https://www.araskargo.com.tr/', apiReady: false },
        { id: 'mng', name: 'MNG Kargo', trackingBaseUrl: 'https://www.mngkargo.com.tr/', apiReady: false },
        { id: 'ptt', name: 'PTT Kargo', trackingBaseUrl: 'https://gonderitakip.ptt.gov.tr/', apiReady: false },
        { id: 'local', name: 'ULC Yerinde Teslimat & Montaj Ekibi', trackingBaseUrl: '', apiReady: false },
      ],
      note: 'Kargo firması API anahtarı tanımlanmadığında takip numarası ve bağlantısı manuel olarak yönetilir.',
    },
    jobStatuses: [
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
    ],
  };

  const insertSetting = db.prepare('INSERT INTO settings (key_name, value_json) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, JSON.stringify(v));
  }

  // Categories (14 required categories)
  const categories = [
    { name: 'İş Güvenliği Levhaları', slug: 'is-guvenligi-levhalari', desc: 'Standart PVC, dekota, alüminyum ve fotolümenli iş güvenliği levhaları.' },
    { name: 'Yasaklayıcı İşaretler', slug: 'yasaklayici-isaretler', desc: 'Kırmızı daire formunda yasaklayıcı güvenlik işaret ve levhaları.' },
    { name: 'Uyarı İşaretleri', slug: 'uyari-isaretleri', desc: 'Sarı üçgen formunda tehlike ve dikkat uyarı levhaları.' },
    { name: 'Zorunluluk İşaretleri', slug: 'zorunluluk-isaretleri', desc: 'Mavi zeminli kişisel koruyucu donanım ve davranış zorunluluk levhaları.' },
    { name: 'Yangın İşaretleri', slug: 'yangin-isaretleri', desc: 'Kırmızı zeminli yangın söndürme, dolap ve alarm yönlendirme levhaları.' },
    { name: 'Acil Durum İşaretleri', slug: 'acil-durum-isaretleri', desc: 'İlk yardım, toplanma alanı ve acil çıkış yeşil güvenlik işaretleri.' },
    { name: 'Tahliye İşaretleri', slug: 'tahliye-isaretleri', desc: 'Fotolümenli ve yönlü tahliye koridor levhaları.' },
    { name: 'İş Güvenliği Ekipmanları', slug: 'is-guvenligi-ekipmanlari', desc: 'Baret, yelek, koruyucu gözlük, eldiven, kulaklık ve emniyet kemerleri.' },
    { name: 'İş Güvenliği Formları', slug: 'is-guvenligi-formlari', desc: 'Zimmet, eğitim katılım, ramak kala ve kontrol takip formları.' },
    { name: 'İş Güvenliği Dokümanları', slug: 'is-guvenligi-dokumanlari', desc: 'İSG panoları, talimat posterleri ve saha doküman setleri.' },
    { name: 'Acil Durum Planları', slug: 'acil-durum-planlari', desc: 'İşyerine özel hazırlanan acil durum eylem ve tahliye planları.' },
    { name: 'Kaçış Planları', slug: 'kacis-planlari', desc: 'Kat bazlı profesyonel mimari kaçış yolu kroki ve baskılı panoları.' },
    { name: 'Özel Tasarım Ürünler', slug: 'ozel-tasarim-urunler', desc: 'Firma logolu kurumsal İSG panoları, şantiye giriş tabelaları ve özel ölçüler.' },
    { name: 'Baskı ve Uygulama Hizmetleri', slug: 'baski-ve-uygulama-hizmetleri', desc: 'UV baskı, zemin şerit uygulaması ve yerinde montaj hizmetleri.' },
  ];
  const insertCat = db.prepare('INSERT INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, ?)');
  categories.forEach((c, idx) => insertCat.run(c.name, c.slug, c.desc, idx + 1));

  // Products
  const products = [
    {
      name: 'Yüksek Gerilim Tehlikesi Uyarı Levhası',
      code: 'ULC-UYR-001',
      sku: 'SKU-UYR-001',
      category_id: 3,
      sub_category: 'Elektrik Güvenliği',
      description: 'Sağlık ve Güvenlik İşaretleri Yönetmeliği standartlarına uygun, dış ve iç mekan UV baskılı uyarı levhası.',
      specs: { Standart: 'TS EN ISO 7010', Baskı: 'UV Doğrudan Baskı', Dayanım: 'Suya ve güneşe dayanıklı' },
      image_url: '/src/assets/images/product_safety_signs_1795913387455.jpg',
      price: 145,
      discount_price: 120,
      vat_rate: 20,
      stock_qty: 180,
      dimensions: '35 x 50 cm',
      material: '3mm Dekota PVC / Alüminyum Kompozit',
      color: 'Sarı / Siyah',
      options: ['3mm Dekota PVC', '0.70mm Galvaniz Sac', '4mm Alüminyum Kompozit'],
      is_featured: 1,
    },
    {
      name: 'Baret ve KKD Kullanma Zorunluluğu Levhası',
      code: 'ULC-ZOR-002',
      sku: 'SKU-ZOR-002',
      category_id: 4,
      sub_category: 'Şantiye Zorunluluk',
      description: 'Şantiye, fabrika ve üretim girişleri için yüksek görünürlüklü kişisel koruyucu donanım zorunluluk tabelası.',
      specs: { Standart: 'ISO 7010 M014', Montaj: 'Çift taraflı bant veya vida deliği', Kullanım: 'İç / Dış Mekan' },
      image_url: '/src/assets/images/product_safety_signs_1795913387455.jpg',
      price: 165,
      discount_price: null,
      vat_rate: 20,
      stock_qty: 125,
      dimensions: '35 x 50 cm',
      material: '3mm Dekota PVC',
      color: 'Mavi / Beyaz',
      options: ['25x35 cm', '35x50 cm', '50x70 cm'],
      is_featured: 1,
    },
    {
      name: 'Yangın Söndürme Tüpü ve Dolabı İşareti',
      code: 'ULC-YNG-003',
      sku: 'SKU-YNG-003',
      category_id: 5,
      sub_category: 'Yangın Ekipman İşaretleri',
      description: 'Karanlıkta parlayan fotolümen opsiyonlu yangın tüpü konum belirleme levhası.',
      specs: { Görünürlük: 'Fotolümen / Standart', Renk: 'RAL 3001 Kırmızı', Kalınlık: '3mm' },
      image_url: '/src/assets/images/product_safety_signs_1795913387455.jpg',
      price: 130,
      discount_price: 110,
      vat_rate: 20,
      stock_qty: 240,
      dimensions: '25 x 35 cm',
      material: 'Fotolümenli PVC',
      color: 'Kırmızı / Beyaz',
      options: ['Standart PVC', 'Fotolümenli PVC'],
      is_featured: 1,
    },
    {
      name: 'Fotolümenli Acil Çıkış ve Tahliye Yönlendirme Levhası',
      code: 'ULC-THL-004',
      sku: 'SKU-THL-004',
      category_id: 7,
      sub_category: 'Acil Çıkış',
      description: 'Elektrik kesintilerinde parlayan fosforlu acil çıkış ve sağ/sol yön ok seçenekli tahliye levhası.',
      specs: { Işıma: 'DIN 67510 Fotolümen', Yön: 'Sağ / Sol / Aşağı', Ölçü: '20x40 cm' },
      image_url: '/src/assets/images/product_safety_signs_1795913387455.jpg',
      price: 195,
      discount_price: null,
      vat_rate: 20,
      stock_qty: 95,
      dimensions: '20 x 40 cm',
      material: 'Fotolümenli Sert PVC',
      color: 'Yeşil / Beyaz',
      options: ['Sola Yönlü', 'Sağa Yönlü', 'Çift Taraflı Tavan Tipi'],
      is_featured: 1,
    },
    {
      name: 'ULC Pro KKD Başlangıç Seti (Baret + Yelek + Gözlük + Eldiven)',
      code: 'ULC-KKD-005',
      sku: 'SKU-KKD-005',
      category_id: 8,
      sub_category: 'Kişisel Koruyucu Donanım',
      description: 'CE ve EN397 standartlı vidalı/ayarlı iş güvenliği bareti, EN20471 reflektörlü ikaz yeleği, polikarbon gözlük ve nitril eldiven seti.',
      specs: { Baret: 'EN 397 Sertifikalı', Yelek: 'EN ISO 20471', Gözlük: 'EN 166 Buğu Önleyici' },
      image_url: '/src/assets/images/product_ppe_equipment_1795913388539.jpg',
      price: 680,
      discount_price: 590,
      vat_rate: 20,
      stock_qty: 60,
      dimensions: 'Standart Ayarlı',
      material: 'ABS Baret + Polyester Yelek',
      color: 'Sarı / Turuncu',
      options: ['Tekli Set', '10lu Kurumsal Paket'],
      is_featured: 1,
    },
    {
      name: 'Özel Tasarım Kat Bazlı Acil Durum ve Kaçış Planı Panosu',
      code: 'ULC-KAC-006',
      sku: 'SKU-KAC-006',
      category_id: 12,
      sub_category: 'Mimari Kroki & Baskı',
      description: 'İşyerinizin kat krokisi üzerinden "Buradasınız" noktası, yangın tüpleri, acil çıkışlar ve toplanma alanları işlenerek pleksi/alüminyum kasalı hazırlanır.',
      specs: { Tasarım: 'İşletmeye Özel CAD Çizim', Çerçeve: 'Fırçalı Alüminyum + Şeffaf Pleksi', Teslim: '3-5 İş Günü' },
      image_url: '/src/assets/images/product_evacuation_plan_1795913389070.jpg',
      price: 1450,
      discount_price: 1250,
      vat_rate: 20,
      stock_qty: 40,
      dimensions: '50 x 70 cm',
      material: 'Alüminyum Kompozit + 4mm Pleksi + Krom Vidalı Montaj',
      color: 'Gümüş / Kurumsal Renk',
      options: ['50x70 cm Pleksi Kasa', '70x100 cm Büyük Boy'],
      is_featured: 1,
    },
    {
      name: 'Sigara İçilmez ve Ateşle Yaklaşılmaz Yasak Levhası',
      code: 'ULC-YAS-007',
      sku: 'SKU-YAS-007',
      category_id: 2,
      sub_category: 'Yasak İşaretleri',
      description: 'Depo, akaryakıt, doğalgaz ve üretim alanları için yüksek kontrastlı yasaklayıcı güvenlik levhası.',
      specs: { Standart: 'ISO 7010 P002 / P003', Kalınlık: '3mm Dekota' },
      image_url: '/src/assets/images/product_safety_signs_1795913387455.jpg',
      price: 115,
      discount_price: null,
      vat_rate: 20,
      stock_qty: 310,
      dimensions: '25 x 35 cm',
      material: '3mm Dekota PVC',
      color: 'Kırmızı / Beyaz',
      options: ['25x35 cm', '35x50 cm'],
      is_featured: 0,
    },
    {
      name: 'İSG Eğitim, Zimmet ve Ramak Kala Form Paketi (100 Adet)',
      code: 'ULC-FRM-008',
      sku: 'SKU-FRM-008',
      category_id: 9,
      sub_category: 'Matbu İSG Formları',
      description: 'KKD zimmet tutanağı, iş başı eğitim katılım formu, ramak kala bildirim formu ve periyodik kontrol çizelgelerinden oluşan baskılı set.',
      specs: { Kağıt: '90gr 1. Hamur / Otokopili', Cilt: 'Tutkallı Bloknot veya Delikli Dosya' },
      image_url: '/src/assets/images/service_print_application_1795913388881.jpg',
      price: 420,
      discount_price: 375,
      vat_rate: 20,
      stock_qty: 75,
      dimensions: 'A4 (21 x 29.7 cm)',
      material: '1. Hamur Kağıt + Firma Logolu Başlık',
      color: 'Kurumsal Baskı',
      options: ['Standart ULC Baskı', 'Firma Logolu Özel Baskı'],
      is_featured: 0,
    },
    {
      name: 'Kurumsal Şantiye & Fabrika Genel İSG Talimat Panosu',
      code: 'ULC-OZL-009',
      sku: 'SKU-OZL-009',
      category_id: 13,
      sub_category: 'Kurumsal Özel Pano',
      description: 'Firmanızın logosu, acil telefon numaraları, genel İSG kuralları ve zorunlu işaretleri tek panoda toplayan dış mekan dayanıklı kompozit tabela.',
      specs: { Ölçü: '100 x 150 cm', Malzeme: 'Alüminyum Kompozit Panel', Baskı: 'UV + Laminasyon' },
      image_url: '/src/assets/images/service_print_application_1795913388881.jpg',
      price: 3200,
      discount_price: 2850,
      vat_rate: 20,
      stock_qty: 20,
      dimensions: '100 x 150 cm',
      material: '4mm Alüminyum Kompozit',
      color: 'Sarı / Siyah / Kurumsal',
      options: ['100x150 cm', '120x200 cm'],
      is_featured: 1,
    },
    {
      name: 'Yerinde Güvenlik Şeridi ve Levha Montaj Hizmeti (Paket)',
      code: 'ULC-UYG-010',
      sku: 'SKU-UYG-010',
      category_id: 14,
      sub_category: 'Saha Uygulama',
      description: 'Adıyaman ve çevre illerde fabrika, depo, okul ve işletmelerde tüm yönlendirme levhaları, kaçış planları ve zemin uyarı şeritlerinin yerinde uygulanması.',
      specs: { Kapsam: 'Keşif + Tasarım + Baskı + Yerinde Montaj', Bölge: 'Adıyaman Merkez & İlçeler / Çevre İller' },
      image_url: '/src/assets/images/hero_safety_engineer_1795913387592.jpg',
      price: 4500,
      discount_price: null,
      vat_rate: 20,
      stock_qty: 999,
      dimensions: 'Proje Bazlı',
      material: 'Hizmet + Malzeme Dahil Paket',
      color: 'Standart İSG Renkleri',
      options: ['Küçük İşletme (<500 m²)', 'Orta Ölçekli Tesis (500-2000 m²)'],
      is_featured: 0,
    },
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (
      name, code, sku, category_id, sub_category, description, specs_json, image_url,
      price, discount_price, vat_rate, stock_qty, dimensions, material, color, options_json,
      slug, is_active, is_featured, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  products.forEach((p, idx) => {
    const slug = p.name
      .toLowerCase()
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    insertProduct.run(
      p.name, p.code, p.sku, p.category_id, p.sub_category, p.description, JSON.stringify(p.specs),
      p.image_url, p.price, p.discount_price, p.vat_rate, p.stock_qty, p.dimensions, p.material,
      p.color, JSON.stringify(p.options), slug, p.is_featured, idx + 1
    );
  });

  // CMS Pages (14 required menus + legal drafts)
  const cmsPages = [
    {
      title: 'Ana Sayfa',
      slug: 'ana-sayfa',
      menu_label: 'Ana Sayfa',
      show_in_menu: 1,
      sort_order: 1,
      section_type: 'home',
      summary: 'ULC İş Güvenliği kurumsal web sitesi ve ULCStore ana vitrini.',
      content: 'Adıyaman Merkez merkezli ULC İş Güvenliği; iş güvenliği levhaları, KKD ekipmanları, acil durum ve kaçış planları tasarım-baskı-uygulama çözümleri sunar.',
    },
    {
      title: 'Hakkımızda',
      slug: 'hakkimizda',
      menu_label: 'Hakkımızda',
      show_in_menu: 1,
      sort_order: 2,
      section_type: 'corporate',
      summary: 'ULC İş Güvenliği kurumsal vizyon, üretim kalitesi ve saha tecrübesi.',
      content: 'ULC İş Güvenliği olarak Adıyaman Mimar Sinan Mahallesi Karapınar Caddesi No:48 adresindeki merkezimizden tüm Türkiye’ye iş güvenliği yönlendirme tabelaları, KKD ekipmanları, işletmelere özel kaçış planları, İSG formları ve yerinde uygulama hizmetleri sunuyoruz. Amacımız işyerlerinde mevzuata uygun, okunabilir, dayanıklı ve estetik güvenlik standartlarını tek noktadan sağlamaktır.',
    },
    {
      title: 'Hizmetlerimiz',
      slug: 'hizmetlerimiz',
      menu_label: 'Hizmetlerimiz',
      show_in_menu: 1,
      sort_order: 3,
      section_type: 'corporate',
      summary: 'Tasarımdan baskıya ve yerinde montaja uçtan uca İSG çözümleri.',
      content: 'İşletmelerin sektörüne ve tehlike sınıfına göre özel keşif yapıyor; iş güvenliği levha projelendirme, acil durum ve kat kaçış planı çizimi, UV baskı üretimi, zemin işaretleme ve saha montaj uygulamalarını anahtar teslim gerçekleştiriyoruz.',
    },
    {
      title: 'İş Güvenliği',
      slug: 'is-guvenligi',
      menu_label: 'İş Güvenliği',
      show_in_menu: 1,
      sort_order: 4,
      section_type: 'corporate',
      summary: '6331 sayılı kanun kapsamında işyeri güvenlik kültürü ve görsel standartlar.',
      content: 'İş sağlığı ve güvenliği yalnızca yasal bir yükümlülük değil, çalışan sağlığını ve üretim sürekliliğini koruyan temel iş standardıdır. Doğru konumlandırılmış levhalar, erişilebilir KKD ekipmanları ve anlaşılır acil durum planları kaza riskini azaltır.',
    },
    {
      title: 'İş Güvenliği Levhaları',
      slug: 'is-guvenligi-levhalari',
      menu_label: 'İş Güvenliği Levhaları',
      show_in_menu: 1,
      sort_order: 5,
      section_type: 'corporate',
      summary: 'Yasaklayıcı, uyarıcı, zorunluluk, yangın ve acil durum levhaları.',
      content: 'Sağlık ve Güvenlik İşaretleri Yönetmeliği renk ve piktogram standartlarına uygun 3mm dekota PVC, galvaniz sac ve alüminyum kompozit levhalar yüksek çözünürlüklü UV baskı ile üretilir. İhtiyaca göre fotolümenli (karanlıkta parlayan) seçenekler mevcuttur.',
    },
    {
      title: 'Acil Durum ve Kaçış Planları',
      slug: 'acil-durum-ve-kacis-planlari',
      menu_label: 'Acil Durum ve Kaçış Planları',
      show_in_menu: 1,
      sort_order: 6,
      section_type: 'corporate',
      summary: 'Kat bazlı profesyonel mimari kaçış krokileri ve pleksi/alüminyum panolar.',
      content: 'Bina veya tesis kat planınız üzerinden "Buradasınız" işaretçisi, birincil/ikincil tahliye rotaları, yangın dolapları, ilkyardım istasyonları ve toplanma bölgesi net sembollerle tasarlanır; pleksi veya alüminyum kasalı olarak basılır ve monte edilir.',
    },
    {
      title: 'İş Güvenliği Formları',
      slug: 'is-guvenligi-formlari',
      menu_label: 'İş Güvenliği Formları',
      show_in_menu: 1,
      sort_order: 7,
      section_type: 'corporate',
      summary: 'KKD zimmet, ramak kala, saha denetim ve eğitim takip dokümanları.',
      content: 'İşletmelerin saha denetimlerinde ve yasal kayıt süreçlerinde ihtiyaç duyduğu tüm İSG formları firmanızın logosu ve unvanıyla basılı bloknot, klasör veya pano setleri olarak hazırlanır.',
    },
    {
      title: 'Tasarım ve Baskı',
      slug: 'tasarim-ve-baski',
      menu_label: 'Tasarım ve Baskı',
      show_in_menu: 1,
      sort_order: 8,
      section_type: 'corporate',
      summary: 'İşletmelere özel kurumsal İSG görsel tasarımı ve UV endüstriyel baskı.',
      content: 'Şantiye giriş güvenlik kuralları panolarından makine başı kullanım talimatlarına kadar her türlü iş güvenliği görseli grafik ekibimizce tasarlanır ve UV flatbed makinelerimizde solmaya karşı dayanıklı şekilde basılır.',
    },
    {
      title: 'Uygulama Hizmetleri',
      slug: 'uygulama-hizmetleri',
      menu_label: 'Uygulama Hizmetleri',
      show_in_menu: 1,
      sort_order: 9,
      section_type: 'corporate',
      summary: 'Yerinde levha montajı, zemin şerit boyama ve tesis işaretleme.',
      content: 'Üretilen tüm levhalar, kaçış planları, forklift-yaya yolu zemin çizgileri ve reflekte şeritler saha ekibimiz tarafından iş güvenliği kurallarına uygun yükseklik ve açılarda yerine uygulanır.',
    },
    {
      title: 'İş Güvenliği Danışmanlığı',
      slug: 'is-guvenligi-danismanligi',
      menu_label: 'İş Güvenliği Danışmanlığı',
      show_in_menu: 1,
      sort_order: 10,
      section_type: 'corporate',
      summary: 'Görsel işaretleme, dokümantasyon ve saha düzeni danışmanlığı.',
      content: 'İşletmenizin mevcut saha işaretleme eksiklerini tespit ediyor, hangi alana hangi standartta levha ve acil durum planı gerektiğini raporlayarak eksiksiz uygulama planı oluşturuyoruz.',
    },
    {
      title: 'İş Güvenliği Mevzuatı',
      slug: 'is-guvenligi-mevzuati',
      menu_label: 'İş Güvenliği Mevzuatı',
      show_in_menu: 1,
      sort_order: 11,
      section_type: 'legislation',
      summary: '6331 Sayılı İSG Kanunu ve yürürlükteki yönetmeliklere genel bakış.',
      content: '6331 Sayılı İş Sağlığı ve Güvenliği Kanunu ile Sağlık ve Güvenlik İşaretleri Yönetmeliği başta olmak üzere temel mevzuat başlıklarını resmi kaynak bağlantılarıyla inceleyin. Bu bölüm bilgilendirme amaçlıdır, hukuki danışmanlık niteliği taşımaz.',
    },
    {
      title: 'İş Güvenliği Sınıfları',
      slug: 'is-guvenligi-siniflari',
      menu_label: 'İş Güvenliği Sınıfları',
      show_in_menu: 1,
      sort_order: 12,
      section_type: 'legislation',
      summary: 'A, B, C sınıfı uzmanlık ile Az Tehlikeli, Tehlikeli ve Çok Tehlikeli işyerleri.',
      content: 'İşyerleri NACE kodlarına göre Az Tehlikeli, Tehlikeli ve Çok Tehlikeli olarak üçe ayrılır. İş güvenliği uzmanları ise belge derecelerine göre C, B ve A sınıfı olarak görev yapar.',
    },
    {
      title: 'ULCStore',
      slug: 'ulcstore',
      menu_label: 'ULCStore',
      show_in_menu: 1,
      sort_order: 13,
      section_type: 'store',
      summary: 'ULC İş Güvenliği online mağaza — levha, KKD ekipman ve kaçış planları.',
      content: 'Üye olmadan hızlı sipariş veya kurumsal hesap avantajlarıyla ULCStore üzerinden doğrudan satın alabilirsiniz.',
    },
    {
      title: 'İletişim',
      slug: 'iletisim',
      menu_label: 'İletişim',
      show_in_menu: 1,
      sort_order: 14,
      section_type: 'contact',
      summary: 'Mimar Sinan Mh, Karapınar Cd, No:48 Merkez/Adıyaman — 0552 708 49 80.',
      content: 'Teklif talepleriniz, özel tasarım baskı siparişleriniz ve yerinde keşif randevularınız için telefon, WhatsApp veya teklif formu üzerinden bize ulaşabilirsiniz.',
    },
    {
      title: 'KVKK Aydınlatma ve Gizlilik Metni (Taslak)',
      slug: 'kvkk-gizlilik',
      menu_label: 'KVKK ve Gizlilik',
      show_in_menu: 0,
      sort_order: 15,
      section_type: 'legal',
      summary: '6698 sayılı KVKK kapsamında bilgilendirme taslağı — işletme bilgilerinize göre özelleştiriniz.',
      content: 'ÖNEMLİ UYARI: Bu metin örnek bir şablon taslaktır ve hukuki onay yerine geçmez. Yayın öncesi işletmenizin veri sorumlusu unvanı, veri işleme amaçları ve saklama sürelerine göre hukuk danışmanınızca güncellenmelidir. Veri Sorumlusu: ULC İş Güvenliği — Mimar Sinan Mh, Karapınar Cd, No:48 Merkez/Adıyaman | info@ulcmedya.com.',
    },
    {
      title: 'Mesafeli Satış ve Çerez Politikası (Taslak)',
      slug: 'mesafeli-satis-kosullari',
      menu_label: 'Satış Koşulları',
      show_in_menu: 0,
      sort_order: 16,
      section_type: 'legal',
      summary: 'Mesafeli satış sözleşmesi ve çerez bilgilendirme taslağı.',
      content: 'ÖNEMLİ UYARI: Bu metin şablon amaçlıdır; hukuki onaylı sözleşme yerine geçmez. Satıcı: ULC İş Güvenliği (0552 708 49 80 / info@ulcmedya.com). Sipariş öncesi teslimat süreleri, özel üretim ürünlerde cayma hakkı istisnaları ve iade şartları işletmenizin gerçek uygulamasına göre düzenlenmelidir.',
    },
  ];
  const insertPage = db.prepare(`
    INSERT INTO cms_pages (title, slug, menu_label, show_in_menu, sort_order, section_type, summary, content, seo_title, seo_description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  cmsPages.forEach((p) => {
    insertPage.run(
      p.title, p.slug, p.menu_label, p.show_in_menu, p.sort_order, p.section_type,
      p.summary, p.content, `${p.title} | ULC İş Güvenliği`, p.summary
    );
  });

  // Legislation articles (verifiable official references)
  const legislation = [
    {
      title: '6331 Sayılı İş Sağlığı ve Güvenliği Kanunu',
      slug: '6331-sayili-isg-kanunu',
      category: 'Temel Kanun',
      law_no: 'Kanun No: 6331',
      law_date: '30.06.2012 (Resmî Gazete: 28339)',
      summary:
        'İşyerlerinde iş sağlığı ve güvenliğinin sağlanması ve mevcut sağlık ve güvenlik şartlarının iyileştirilmesi için işveren ve çalışanların görev, yetki, sorumluluk, hak ve yükümlülüklerini düzenleyen temel kanundur.',
      key_articles:
        'Madde 4 (İşverenin genel yükümlülüğü: mesleki risklerin önlenmesi, eğitim, bilgi verme, araç-gereç sağlama), Madde 6 (İSG hizmetleri), Madde 10 (Risk değerlendirmesi), Madde 11-12 (Acil durum planları ve tahliye).',
      official_source_name: 'T.C. Cumhurbaşkanlığı Mevzuat Bilgi Sistemi',
      official_source_url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6331&MevzuatTur=1&MevzuatTertip=5',
      last_verified_date: '2026-11-28',
    },
    {
      title: 'Sağlık ve Güvenlik İşaretleri Yönetmeliği',
      slug: 'saglik-ve-guvenlik-isaretleri-yonetmeligi',
      category: 'İşaret ve Levhalar',
      law_no: 'Resmî Gazete: 28762',
      law_date: '11.09.2013',
      summary:
        'İşyerlerinde kullanılacak yasaklayıcı (kırmızı), uyarıcı (sarı), emredici/zorunluluk (mavi), acil çıkış/ilkyardım (yeşil) ve yangınla mücadele işaretlerinin şekil, renk ve uygulama esaslarını belirler.',
      key_articles:
        'Ek-1 (Genel asgari gerekler), Ek-2 (Kullanılacak işaret levhaları: Yasak, Uyarı, Emredici, Acil Çıkış ve Yangın levhaları piktogram kuralları), Ek-5 (Engeller ve tehlikeli yerlerde sarı-siyah şerit işaretleme).',
      official_source_name: 'Mevzuat Bilgi Sistemi (ÇSGB)',
      official_source_url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=18842&MevzuatTur=7&MevzuatTertip=5',
      last_verified_date: '2026-11-28',
    },
    {
      title: 'İşyerlerinde Acil Durumlar Hakkında Yönetmelik',
      slug: 'isyerlerinde-acil-durumlar-yonetmeligi',
      category: 'Acil Durum ve Kaçış',
      law_no: 'Resmî Gazete: 28681',
      law_date: '18.06.2013',
      summary:
        'İşyerlerinde acil durum planlarının hazırlanması, önleme, koruma, tahliye, yangınla mücadele, ilk yardım ve benzeri konularda yapılması gereken çalışmaları ve kaçış yolu krokilerini düzenler.',
      key_articles:
        'Madde 5-12 (Acil durum planı hazırlama, tahliye yolları ve toplanma yerlerini gösteren kroki/planların işyerinde kolayca görülebilecek yerlerde asılı bulundurulması, destek elemanlarının görevlendirilmesi).',
      official_source_name: 'Mevzuat Bilgi Sistemi',
      official_source_url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=18493&MevzuatTur=7&MevzuatTertip=5',
      last_verified_date: '2026-11-28',
    },
    {
      title: 'İşyeri Tehlike Sınıfları Tebliği (Az Tehlikeli, Tehlikeli, Çok Tehlikeli)',
      slug: 'isyeri-tehlike-siniflari-tebligi',
      category: 'Tehlike Sınıfları',
      law_no: 'Resmî Gazete: 28509',
      law_date: '26.12.2012 (Güncel Değişikliklerle)',
      summary:
        'NACE Rev.2 altı haneli ekonomik faaliyet kodlarına göre işyerlerinin Az Tehlikeli, Tehlikeli ve Çok Tehlikeli sınıflara ayrılmasını belirler. Güncel NACE kodu kontrolü için Resmî Gazete değişiklikleri takip edilmelidir.',
      key_articles:
        'Az Tehlikeli (büro, perakende vb.), Tehlikeli (imalat, servis, orta ölçekli atölye vb.), Çok Tehlikeli (inşaat, maden, kimya, yüksek gerilim vb.) sınıflarına göre risk değerlendirme ve eğitim yenileme periyotları farklılaşır.',
      official_source_name: 'ÇSGB / İSG Genel Müdürlüğü & Mevzuat.gov.tr',
      official_source_url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=16909&MevzuatTur=9&MevzuatTertip=5',
      last_verified_date: '2026-11-28',
    },
    {
      title: 'İş Güvenliği Uzmanlarının Görev, Yetki, Sorumluluk ve Eğitimleri (A, B, C Sınıfları)',
      slug: 'is-guvenligi-uzmanlari-siniflari-yonetmeligi',
      category: 'Uzmanlık Sınıfları',
      law_no: 'Resmî Gazete: 28512',
      law_date: '29.12.2012',
      summary:
        'C Sınıfı (Az Tehlikeli işyerleri), B Sınıfı (Az Tehlikeli ve Tehlikeli işyerleri) ve A Sınıfı (Tüm tehlike sınıfları) iş güvenliği uzmanlarının görevlendirme esaslarını düzenler. Geçici madde süreleri Resmî Gazete üzerinden kontrol edilmelidir.',
      key_articles:
        'Madde 7-9 (Uzmanların çalışma süreleri ve sınıf yetkileri), Madde 11 (Rehberlik, risk değerlendirmesi, çalışma ortamı gözetimi, eğitim ve bilgilendirme görevleri).',
      official_source_name: 'Mevzuat Bilgi Sistemi',
      official_source_url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=16923&MevzuatTur=7&MevzuatTertip=5',
      last_verified_date: '2026-11-28',
    },
  ];
  const insertLeg = db.prepare(`
    INSERT INTO legislation_articles (
      title, slug, category, law_no, law_date, summary, key_articles,
      official_source_name, official_source_url, last_verified_date, seo_title, seo_description, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  legislation.forEach((l, i) => {
    insertLeg.run(
      l.title, l.slug, l.category, l.law_no, l.law_date, l.summary, l.key_articles,
      l.official_source_name, l.official_source_url, l.last_verified_date,
      `${l.title} | ULC İş Güvenliği Mevzuat`, l.summary.slice(0, 155), i + 1
    );
  });

  // Cash & Bank accounts
  db.prepare('INSERT INTO cash_bank_accounts (name, account_type, bank_name, iban, balance) VALUES (?, ?, ?, ?, ?)').run(
    'Merkez Nakit Kasası', 'cash', '', '', 18450
  );
  db.prepare('INSERT INTO cash_bank_accounts (name, account_type, bank_name, iban, balance) VALUES (?, ?, ?, ?, ?)').run(
    'Ticari Banka Hesabı', 'bank', 'Türkiye İş Bankası', 'TR00 0006 4000 0001 2345 6789 01', 64200
  );

  // Sample customers
  db.prepare(`
    INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email, address, city, district, tax_office, tax_no, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'MUS-1001', 'corporate', 'Ahmet Kaya', 'Kaya Tekstil Sanayi A.Ş.', '0532 411 22 33',
    'satinalma@kayatekstil.example', 'Organize Sanayi Bölgesi 2. Cadde No:14', 'Adıyaman', 'Merkez',
    'Adıyaman VD', '4120558899', 'Fabrika geneli 120 adet levha ve kat kaçış planı müşterisi.'
  );
  db.prepare(`
    INSERT INTO customers (customer_code, customer_type, full_name, company_name, phone, email, address, city, district, tax_office, tax_no, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'MUS-1002', 'corporate', 'Merve Demir', 'Demir Yapı Mühendislik Ltd.', '0544 622 10 90',
    'merve@demiryapi.example', 'Atatürk Bulvarı No:88 Kat:3', 'Adıyaman', 'Kahta',
    'Kahta VD', '2890112233', 'Şantiye KKD ve giriş tabelası tedariki.'
  );

  // Sample jobs
  db.prepare(`
    INSERT INTO jobs (job_code, customer_id, company_name, title, category, created_date, planned_delivery_date, status, description, items_json, services_json, expenses_total, total_amount, paid_amount, delivery_info)
    VALUES (?, ?, ?, ?, ?, date('now', '-5 days'), date('now', '+4 days'), ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'IS-2026-001', 1, 'Kaya Tekstil Sanayi A.Ş.', 'OSB Fabrika İSG Levha ve 4 Kat Kaçış Planı Uygulaması',
    'Tasarım, Baskı ve Yerinde Uygulama', 'Uygulama Aşamasında',
    'Dokuma ve boyahane bölümleri için 85 adet dekota uyarı/zorunluluk levhası ile 4 adet pleksi kasalı kat kaçış planının montajı.',
    JSON.stringify([{ name: 'Uyarı & Zorunluluk Levhası (35x50)', qty: 85, price: 140 }, { name: '50x70 Pleksi Kaçış Planı', qty: 4, price: 1250 }]),
    JSON.stringify([{ name: 'Yerinde Keşif, CAD Çizim ve Montaj İşçiliği', price: 3600 }]),
    6400, 20500, 12000, 'Montaj ekibi 1. ve 2. katı tamamladı.'
  );

  db.prepare(`
    INSERT INTO jobs (job_code, customer_id, company_name, title, category, created_date, planned_delivery_date, status, description, items_json, services_json, expenses_total, total_amount, paid_amount, delivery_info)
    VALUES (?, ?, ?, ?, ?, date('now', '-2 days'), date('now', '+7 days'), ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'IS-2026-002', 2, 'Demir Yapı Mühendislik Ltd.', 'Şantiye Giriş Panosu ve 25 Kişilik KKD Seti',
    'Özel Tasarım & KKD', 'Baskı Aşamasında',
    'Firma logolu 100x150 kompozit şantiye kural panosu ve 25 adet tam KKD seti.',
    JSON.stringify([{ name: '100x150 Özel Şantiye Panosu', qty: 1, price: 2850 }, { name: 'ULC Pro KKD Seti', qty: 25, price: 590 }]),
    JSON.stringify([{ name: 'Grafik Tasarım ve Adrese Teslim', price: 900 }]),
    7900, 18500, 5000, 'Baskı laminasyon aşamasında.'
  );

  // Sample quotes
  db.prepare(`
    INSERT INTO quotes (quote_code, full_name, company_name, phone, email, service_type, product_interest, description, contact_preference, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'TKL-2026-014', 'Hakan Yılmaz', 'Güneş Lojistik Depolama', '0533 890 12 45',
    'hakan@guneslojistik.example', 'Acil Durum ve Kaçış Planları', 'Kat Kaçış Planı + Forklift Uyarı Levhaları',
    '2.400 m² depomuz için 6 adet fotolümenli acil çıkış levhası, forklift uyarı tabelaları ve 2 adet kaçış planı için yerinde keşif talep ediyoruz.',
    'WhatsApp', 'reviewing'
  );

  // Sample sales, collections & expenses
  db.prepare(`
    INSERT INTO sales (sale_code, sale_type, customer_id, customer_name, job_id, sale_date, items_json, subtotal, vat_total, discount_total, total_amount, paid_amount, payment_method, description, status)
    VALUES (?, ?, ?, ?, ?, date('now', '-5 days'), ?, ?, ?, ?, ?, ?, ?, ?, 'active')
  `).run(
    'SAT-2026-001', 'job', 1, 'Kaya Tekstil Sanayi A.Ş.', 1,
    JSON.stringify([{ name: 'OSB Fabrika Levha & Kaçış Planı Projesi', qty: 1, unitPrice: 17083.33, vatRate: 20 }]),
    17083.33, 3416.67, 0, 20500, 12000, 'bank_transfer', 'IS-2026-001 nolu iş satış kaydı'
  );

  db.prepare(`
    INSERT INTO collections (collection_code, customer_id, sale_id, job_id, amount, method, account_id, collection_date, notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, date('now', '-4 days'), ?, 'active')
  `).run('TAH-2026-001', 1, 1, 1, 12000, 'bank_transfer', 2, 'Kaya Tekstil iş başlangıcı %60 avans havalesi');

  db.prepare(`
    INSERT INTO expenses (expense_code, title, category, expense_date, amount, vat_amount, payment_method, account_id, description, job_id, customer_id, status)
    VALUES (?, ?, ?, date('now', '-3 days'), ?, ?, ?, ?, ?, ?, ?, 'active')
  `).run('GID-2026-001', '3mm Dekota, Pleksi ve UV Mürekkep Malzeme Alımı', 'Üretim Malzemesi', 6400, 1066.67, 'cash', 1, 'Kaya Tekstil projesi sarf malzeme tedariki', 1, 1);

  // Notification templates
  const templates = [
    { channel: 'sms', key: 'order_created', name: 'Sipariş Oluşturuldu SMS', subject: '', body: 'Sayin {ad_soyad}, {siparis_kodu} nolu ULCStore siparisiniz alindi. Takip kodu: {takip_kodu}' },
    { channel: 'sms', key: 'order_shipped', name: 'Kargoya Verildi SMS', subject: '', body: '{siparis_kodu} nolu siparisiniz {kargo_firmasi} ile kargoya verildi. Takip No: {kargo_takip_no}' },
    { channel: 'email', key: 'order_created', name: 'Sipariş Onay E-postası', subject: 'ULCStore Siparişiniz Alındı ({siparis_kodu})', body: 'Sayın {ad_soyad},\n\n{siparis_kodu} numaralı siparişiniz başarıyla oluşturulmuştur. Toplam Tutar: {tutar} TL.\nGüvenli takip kodunuz: {takip_kodu}' },
    { channel: 'email', key: 'quote_received', name: 'Teklif Talebi Alındı', subject: 'ULC İş Güvenliği Teklif Talebiniz ({teklif_kodu})', body: 'Sayın {ad_soyad},\n\n{teklif_kodu} numaralı teklif talebiniz ekibimize ulaşmıştır. En kısa sürede dönüş yapılacaktır.' },
  ];
  const insertTpl = db.prepare('INSERT INTO notification_templates (channel, template_key, name, subject, body) VALUES (?, ?, ?, ?, ?)');
  templates.forEach((t) => insertTpl.run(t.channel, `${t.channel}_${t.key}`, t.name, t.subject, t.body));
}
