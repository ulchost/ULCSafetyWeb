<?php
declare(strict_types=1);

namespace ULC\Core;

use PDO;

final class Seeder
{
    public static function seedDefaults(PDO $pdo, string $siteName, string $siteUrl): void
    {
        $hasSettings = (int)$pdo->query("SELECT COUNT(*) FROM settings WHERE key_name = 'site'")->fetchColumn();
        if ($hasSettings === 0) {
            $canonicalBase = $siteUrl !== '' ? $siteUrl : 'https://ulcisguvenligi.com';
            $settings = [
                'site' => [
                    'siteName' => $siteName,
                    'siteDescription' => 'Adıyaman ve Türkiye genelinde iş güvenliği levhaları, KKD ekipmanları, acil durum ve kaçış planları, baskı ve yerinde uygulama çözümleri.',
                    'phone' => '0552 708 49 80',
                    'email' => 'info@ulcmedya.com',
                    'address' => 'Mimar Sinan Mh, Karapınar Cd, No:48 – Merkez/Adıyaman',
                    'whatsapp' => '905527084980',
                    'logoUrl' => '/assets/aistudio/cropped-WEB-BANNER_f783b73d.webp',
                    'faviconUrl' => '/assets/aistudio/cropped-WEB-BANNER_f783b73d.webp',
                    'openingMessage' => 'Kurumsal iş güvenliği levhaları, acil durum kaçış planları ve KKD ihtiyaçlarınız için aynı gün teklif ve hızlı üretim.',
                    'mapsUrl' => 'https://maps.google.com/?q=Mimar+Sinan+Mh+Karapinar+Cd+No+48+Adiyaman',
                    'footerText' => 'ULC İş Güvenliği — Tasarım, Baskı, Uygulama ve ULCStore Tedarik Merkezi.',
                    'social' => [
                        'instagram' => 'https://instagram.com/ulcisguvenligi',
                        'facebook' => 'https://facebook.com/ulcisguvenligi',
                        'twitter' => 'https://x.com/ulcisguvenligi',
                        'youtube' => 'https://youtube.com/@ulcisguvenligi',
                    ],
                ],
                'seo' => [
                    'defaultTitle' => 'ULC İş Güvenliği | Levha, Ekipman, Kaçış Planı ve İSG Çözümleri',
                    'defaultDescription' => 'Adıyaman ve Türkiye genelinde iş güvenliği levhaları, KKD ekipmanları, acil durum kaçış planları, tasarım, baskı, uygulama ve ULCStore online satış.',
                    'canonicalBase' => $canonicalBase,
                ],
                'payment' => [
                    'bankTransferEnabled' => true,
                    'bankAccounts' => [[
                        'id' => 'bank-1',
                        'bankName' => 'Örnek Banka (Yönetim Panelinden Güncelleyiniz)',
                        'accountHolder' => $siteName,
                        'iban' => 'TR00 0000 0000 0000 0000 0000 00',
                        'description' => 'Sipariş kodunu açıklama kısmına yazınız.',
                        'instructions' => 'Ödeme onayı sonrası üretiminiz veya sevkiyatınız aynı iş günü başlatılır.',
                    ]],
                    'creditCardEnabled' => true,
                    'creditCardProvider' => 'iyzico',
                    'creditCardMode' => 'test',
                    'merchantId' => '',
                    'apiKey' => '',
                    'secretKey' => '',
                    'callbackUrl' => '/api/payments/callback',
                    'cardNote' => 'Kredi kartı entegrasyonu için iyzico, PayTR veya Param sözleşme ve API anahtarları gereklidir; aktif sözleşme olmadan test modu yalnızca simülasyon amaçlıdır.',
                    'alternativeMethods' => [[
                        'id' => 'alt-1',
                        'name' => 'Kurumsal Cari / Fatura Sonrası Ödeme',
                        'enabled' => true,
                        'instructions' => 'Onaylı kurumsal firmalar için teslimat veya iş bitiminde cari hesap üzerinden tahsilat.',
                    ]],
                ],
                'sms' => [
                    'enabled' => false,
                    'provider' => 'netgsm',
                    'apiUrl' => 'https://api.netgsm.com.tr/sms/send/get',
                    'username' => '',
                    'password' => '',
                    'apiToken' => '',
                    'senderName' => 'ULCISG',
                    'extraParams' => '',
                    'disclaimer' => 'Gerçek SMS gönderimi için Netgsm, İleti Merkezi veya Verimor API sözleşmesi gereklidir. Test modunda gönderimler yalnızca loglanır.',
                ],
                'smtp' => [
                    'enabled' => false,
                    'host' => 'smtp.example.com',
                    'port' => 587,
                    'username' => '',
                    'password' => '',
                    'encryption' => 'tls',
                    'fromName' => $siteName,
                    'fromEmail' => 'info@ulcmedya.com',
                    'disclaimer' => 'Canlı e-posta gönderimi için geçerli SMTP sunucu ve kimlik bilgileri tanımlanmalıdır.',
                ],
                'cargo' => [
                    'flatRate' => 95,
                    'freeThreshold' => 2500,
                    'defaultCompany' => 'Yurtiçi Kargo (Manuel Takip)',
                    'companies' => [
                        ['id' => 'yurtici', 'name' => 'Yurtiçi Kargo', 'trackingBaseUrl' => 'https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=', 'apiReady' => false],
                        ['id' => 'aras', 'name' => 'Aras Kargo', 'trackingBaseUrl' => 'https://www.araskargo.com.tr/', 'apiReady' => false],
                        ['id' => 'mng', 'name' => 'MNG Kargo', 'trackingBaseUrl' => 'https://www.mngkargo.com.tr/', 'apiReady' => false],
                        ['id' => 'ptt', 'name' => 'PTT Kargo', 'trackingBaseUrl' => 'https://gonderitakip.ptt.gov.tr/', 'apiReady' => false],
                        ['id' => 'local', 'name' => 'ULC Yerinde Teslimat & Montaj Ekibi', 'trackingBaseUrl' => '', 'apiReady' => false],
                    ],
                    'note' => 'Kargo firması API anahtarı tanımlanmadığında takip numarası ve bağlantısı manuel olarak yönetilir.',
                ],
                'jobStatuses' => [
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
            ];

            $stmtSetting = $pdo->prepare('INSERT INTO settings (key_name, value_json) VALUES (?, ?)');
            foreach ($settings as $key => $val) {
                $stmtSetting->execute([$key, json_encode($val, JSON_UNESCAPED_UNICODE)]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM cash_bank_accounts')->fetchColumn() === 0) {
            $stmtAcc = $pdo->prepare('INSERT INTO cash_bank_accounts (name, account_type, bank_name, iban, balance) VALUES (?, ?, ?, ?, ?)');
            $stmtAcc->execute(['Merkez Nakit Kasası', 'cash', '', '', 0]);
            $stmtAcc->execute(['Ticari Banka Hesabı', 'bank', 'Ticari Banka', '', 0]);
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM categories')->fetchColumn() === 0) {
            $categories = [
                ['İş Güvenliği Levhaları', 'is-guvenligi-levhalari', 'Standart PVC, dekota, alüminyum ve fotolümenli iş güvenliği levhaları.'],
                ['Yasaklayıcı İşaretler', 'yasaklayici-isaretler', 'Kırmızı daire formunda yasaklayıcı güvenlik işaret ve levhaları.'],
                ['Uyarı İşaretleri', 'uyari-isaretleri', 'Sarı üçgen formunda tehlike ve dikkat uyarı levhaları.'],
                ['Zorunluluk İşaretleri', 'zorunluluk-isaretleri', 'Mavi zeminli kişisel koruyucu donanım ve davranış zorunluluk levhaları.'],
                ['Yangın İşaretleri', 'yangin-isaretleri', 'Kırmızı zeminli yangın söndürme, dolap ve alarm yönlendirme levhaları.'],
                ['Acil Durum İşaretleri', 'acil-durum-isaretleri', 'İlk yardım, toplanma alanı ve acil çıkış yeşil güvenlik işaretleri.'],
                ['Tahliye İşaretleri', 'tahliye-isaretleri', 'Fotolümenli ve yönlü tahliye koridor levhaları.'],
                ['İş Güvenliği Ekipmanları', 'is-guvenligi-ekipmanlari', 'Baret, yelek, koruyucu gözlük, eldiven, kulaklık ve emniyet kemerleri.'],
                ['İş Güvenliği Formları', 'is-guvenligi-formlari', 'Zimmet, eğitim katılım, ramak kala ve kontrol takip formları.'],
                ['İş Güvenliği Dokümanları', 'is-guvenligi-dokumanlari', 'İSG panoları, talimat posterleri ve saha doküman setleri.'],
                ['Acil Durum Planları', 'acil-durum-planlari', 'İşyerine özel hazırlanan acil durum eylem ve tahliye planları.'],
                ['Kaçış Planları', 'kacis-planlari', 'Kat bazlı profesyonel mimari kaçış yolu kroki ve baskılı panoları.'],
                ['Özel Tasarım Ürünler', 'ozel-tasarim-urunler', 'Firma logolu kurumsal İSG panoları, şantiye giriş tabelaları ve özel ölçüler.'],
                ['Baskı ve Uygulama Hizmetleri', 'baski-ve-uygulama-hizmetleri', 'UV baskı, zemin şerit uygulaması ve yerinde montaj hizmetleri.'],
            ];

            $stmtCat = $pdo->prepare('INSERT INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, ?)');
            foreach ($categories as $idx => $c) {
                $stmtCat->execute([$c[0], $c[1], $c[2], $idx + 1]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn() === 0) {
            $catMap = [];
            foreach ($pdo->query('SELECT id, slug FROM categories')->fetchAll(PDO::FETCH_ASSOC) as $row) {
                $catMap[$row['slug']] = (int)$row['id'];
            }
            $fallbackCatId = (int)(reset($catMap) ?: 1);

            $products = [
                ['Yüksek Gerilim Tehlikesi Uyarı Levhası', 'ULC-UYR-001', 'SKU-UYR-001', 'uyari-isaretleri', 'Elektrik Güvenliği', 'Sağlık ve Güvenlik İşaretleri Yönetmeliği standartlarına uygun, dış ve iç mekan UV baskılı uyarı levhası.', ['Standart' => 'TS EN ISO 7010', 'Baskı' => 'UV Doğrudan Baskı', 'Dayanım' => 'Suya ve güneşe dayanıklı'], '/src/assets/images/product_safety_signs_1795913387455.jpg', 145, 120, 20, 180, '35 x 50 cm', '3mm Dekota PVC / Alüminyum Kompozit', 'Sarı / Siyah', ['3mm Dekota PVC', '0.70mm Galvaniz Sac', '4mm Alüminyum Kompozit'], 'yuksek-gerilim-tehlikesi-uyari-levhasi', 1],
                ['Baret ve KKD Kullanma Zorunluluğu Levhası', 'ULC-ZOR-002', 'SKU-ZOR-002', 'zorunluluk-isaretleri', 'Şantiye Zorunluluk', 'Şantiye, fabrika ve üretim girişleri için yüksek görünürlüklü kişisel koruyucu donanım zorunluluk tabelası.', ['Standart' => 'ISO 7010 M014', 'Montaj' => 'Çift taraflı bant veya vida deliği', 'Kullanım' => 'İç / Dış Mekan'], '/src/assets/images/product_safety_signs_1795913387455.jpg', 165, null, 20, 125, '35 x 50 cm', '3mm Dekota PVC', 'Mavi / Beyaz', ['25x35 cm', '35x50 cm', '50x70 cm'], 'baret-ve-kkd-kullanma-zorunlulugu-levhasi', 1],
                ['Yangın Söndürme Tüpü ve Dolabı İşareti', 'ULC-YNG-003', 'SKU-YNG-003', 'yangin-isaretleri', 'Yangın Ekipman İşaretleri', 'Karanlıkta parlayan fotolümen opsiyonlu yangın tüpü konum belirleme levhası.', ['Görünürlük' => 'Fotolümen / Standart', 'Renk' => 'RAL 3001 Kırmızı', 'Kalınlık' => '3mm'], '/src/assets/images/product_safety_signs_1795913387455.jpg', 130, 110, 20, 240, '25 x 35 cm', 'Fotolümenli PVC', 'Kırmızı / Beyaz', ['Standart PVC', 'Fotolümenli PVC'], 'yangin-sondurme-tupu-ve-dolabi-isareti', 1],
                ['Fotolümenli Acil Çıkış ve Tahliye Yönlendirme Levhası', 'ULC-THL-004', 'SKU-THL-004', 'tahliye-isaretleri', 'Acil Çıkış', 'Elektrik kesintilerinde parlayan fosforlu acil çıkış ve sağ/sol yön ok seçenekli tahliye levhası.', ['Işıma' => 'DIN 67510 Fotolümen', 'Yön' => 'Sağ / Sol / Aşağı', 'Ölçü' => '20x40 cm'], '/src/assets/images/product_safety_signs_1795913387455.jpg', 195, null, 20, 95, '20 x 40 cm', 'Fotolümenli Sert PVC', 'Yeşil / Beyaz', ['Sola Yönlü', 'Sağa Yönlü', 'Çift Taraflı Tavan Tipi'], 'fotolumenli-acil-cikis-ve-tahliye-yonlendirme-levhasi', 1],
                ['ULC Pro KKD Başlangıç Seti (Baret + Yelek + Gözlük + Eldiven)', 'ULC-KKD-005', 'SKU-KKD-005', 'is-guvenligi-ekipmanlari', 'Kişisel Koruyucu Donanım', 'CE ve EN397 standartlı vidalı/ayarlı iş güvenliği bareti, EN20471 reflektörlü ikaz yeleği, polikarbon gözlük ve nitril eldiven seti.', ['Baret' => 'EN 397 Sertifikalı', 'Yelek' => 'EN ISO 20471', 'Gözlük' => 'EN 166 Buğu Önleyici'], '/src/assets/images/product_ppe_equipment_1795913388539.jpg', 680, 590, 20, 60, 'Standart Ayarlı', 'ABS Baret + Polyester Yelek', 'Sarı / Turuncu', ['Tekli Set', '10lu Kurumsal Paket'], 'ulc-pro-kkd-baslangic-seti-baret-yelek-gozluk-eldiven', 1],
                ['Özel Tasarım Kat Bazlı Acil Durum ve Kaçış Planı Panosu', 'ULC-KAC-006', 'SKU-KAC-006', 'kacis-planlari', 'Mimari Kroki & Baskı', 'İşyerinizin kat krokisi üzerinden "Buradasınız" noktası, yangın tüpleri, acil çıkışlar ve toplanma alanları işlenerek pleksi/alüminyum kasalı hazırlanır.', ['Tasarımlar' => 'İşletmeye Özel CAD Çizim', 'Çerçeve' => 'Fırçalı Alüminyum + Şeffaf Pleksi', 'Teslim' => '3-5 İş Günü'], '/src/assets/images/product_evacuation_plan_1795913389070.jpg', 1450, 1250, 20, 40, '50 x 70 cm', 'Alüminyum Kompozit + 4mm Pleksi + Krom Vidalı Montaj', 'Gümüş / Kurumsal Renk', ['50x70 cm Pleksi Kasa', '70x100 cm Büyük Boy'], 'ozel-tasarim-kat-bazli-acil-durum-ve-kacis-plani-panosu', 1],
                ['Sigara İçilmez ve Ateşle Yaklaşılmaz Yasak Levhası', 'ULC-YAS-007', 'SKU-YAS-007', 'yasaklayici-isaretler', 'Yasak İşaretleri', 'Depo, akaryakıt, doğalgaz ve üretim alanları için yüksek kontrastlı yasaklayıcı güvenlik levhası.', ['Standart' => 'ISO 7010 P002 / P003', 'Kalınlık' => '3mm Dekota'], '/src/assets/images/product_safety_signs_1795913387455.jpg', 115, null, 20, 310, '25 x 35 cm', '3mm Dekota PVC', 'Kırmızı / Beyaz', ['25x35 cm', '35x50 cm'], 'sigara-icilmez-ve-atesle-yaklasilmaz-yasak-levhasi', 0],
                ['İSG Eğitim, Zimmet ve Ramak Kala Form Paketi (100 Adet)', 'ULC-FRM-008', 'SKU-FRM-008', 'is-guvenligi-formlari', 'Matbu İSG Formları', 'KKD zimmet tutanağı, iş başı eğitim katılım formu, ramak kala bildirim formu ve periyodik kontrol çizelgelerinden oluşan baskılı set.', ['Kağıt' => '90gr 1. Hamur / Otokopili', 'Cilt' => 'Tutkallı Bloknot veya Delikli Dosya'], '/src/assets/images/service_print_application_1795913388881.jpg', 420, 375, 20, 75, 'A4 (21 x 29.7 cm)', '1. Hamur Kağıt + Firma Logolu Başlık', 'Kurumsal Baskı', ['Standart ULC Baskı', 'Firma Logolu Özel Baskı'], 'isg-egitim-zimmet-ve-ramak-kala-form-paketi-100-adet', 0],
                ['Kurumsal Şantiye & Fabrika Genel İSG Talimat Panosu', 'ULC-OZL-009', 'SKU-OZL-009', 'ozel-tasarim-urunler', 'Kurumsal Özel Pano', 'Firmanızın logosu, acil telefon numaraları, genel İSG kuralları ve zorunlu işaretleri tek panoda toplayan dış mekan dayanıklı kompozit tabela.', ['Ölçü' => '100 x 150 cm', 'Malzeme' => 'Alüminyum Kompozit Panel', 'Baskı' => 'UV + Laminasyon'], '/src/assets/images/service_print_application_1795913388881.jpg', 3200, 2850, 20, 20, '100 x 150 cm', '4mm Alüminyum Kompozit', 'Sarı / Siyah / Kurumsal', ['100x150 cm', '120x200 cm'], 'kurumsal-santiye-fabrika-genel-isg-talimat-panosu', 1],
                ['Yerinde Güvenlik Şeridi ve Levha Montaj Hizmeti (Paket)', 'ULC-UYG-010', 'SKU-UYG-010', 'baski-ve-uygulama-hizmetleri', 'Saha Uygulama', 'Adıyaman ve çevre illerde fabrika, depo, okul ve işletmelerde tüm yönlendirme levhaları, kaçış planları ve zemin uyarı şeritlerinin yerinde uygulanması.', ['Kapsam' => 'Keşif + Tasarım + Baskı + Yerinde Montaj', 'Bölge' => 'Adıyaman Merkez & İlçeler / Çevre İller'], '/src/assets/images/hero_safety_engineer_1795913387592.jpg', 4500, null, 20, 999, 'Proje Bazlı', 'Hizmet + Malzeme Dahil Paket', 'Standart İSG Renkleri', ['Küçük İşletme (<500 m²)', 'Orta Ölçekli Tesis (500-2000 m²)'], 'yerinde-guvenlik-seridi-ve-levha-montaj-hizmeti-paket', 0],
            ];

            $stmtProd = $pdo->prepare('
                INSERT INTO products (
                    name, code, sku, category_id, sub_category, description, specs_json, image_url,
                    price, discount_price, vat_rate, stock_qty, dimensions, material, color, options_json,
                    slug, is_active, is_featured, sort_order
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
            ');
            foreach ($products as $idx => $p) {
                $catId = $catMap[$p[3]] ?? $fallbackCatId;
                $stmtProd->execute([
                    $p[0], $p[1], $p[2], $catId, $p[4], $p[5], json_encode($p[6], JSON_UNESCAPED_UNICODE),
                    $p[7], $p[8], $p[9], $p[10], $p[11], $p[12], $p[13], $p[14],
                    json_encode($p[15], JSON_UNESCAPED_UNICODE), $p[16], $p[17], $idx + 1,
                ]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM cms_pages')->fetchColumn() === 0) {
            $pages = [
                ['Ana Sayfa', 'ana-sayfa', 'Ana Sayfa', 1, 1, 'home', 'ULC İş Güvenliği kurumsal web sitesi ve ULCStore ana vitrini.', 'Adıyaman Merkez merkezli ULC İş Güvenliği; iş güvenliği levhaları, KKD ekipmanları, acil durum ve kaçış planları tasarım-baskı-uygulama çözümleri sunar.'],
                ['Hakkımızda', 'hakkimizda', 'Hakkımızda', 1, 2, 'corporate', 'ULC İş Güvenliği kurumsal vizyon, üretim kalitesi ve saha tecrübesi.', 'ULC İş Güvenliği olarak Adıyaman Mimar Sinan Mahallesi Karapınar Caddesi No:48 adresindeki merkezimizden tüm Türkiye’ye iş güvenliği yönlendirme tabelaları, KKD ekipmanları, işletmelere özel kaçış planları, İSG formları ve yerinde uygulama hizmetleri sunuyoruz.'],
                ['Hizmetlerimiz', 'hizmetlerimiz', 'Hizmetlerimiz', 1, 3, 'corporate', 'Tasarımdan baskıya ve yerinde montaja uçtan uca İSG çözümleri.', 'İşletmelerin sektörüne ve tehlike sınıfına göre özel keşif yapıyor; iş güvenliği levha projelendirme, acil durum ve kat kaçış planı çizimi, UV baskı üretimi, zemin işaretleme ve saha montaj uygulamalarını anahtar teslim gerçekleştiriyoruz.'],
                ['İş Güvenliği', 'is-guvenligi', 'İş Güvenliği', 1, 4, 'corporate', '6331 sayılı kanun kapsamında işyeri güvenlik kültürü ve görsel standartlar.', 'İş sağlığı ve güvenliği yalnızca yasal bir yükümlülük değil, çalışan sağlığını ve üretim sürekliliğini koruyan temel iş standardıdır. Doğru konumlandırılmış levhalar, erişilebilir KKD ekipmanları ve anlaşılır acil durum planları kaza riskini azaltır.'],
                ['İş Güvenliği Levhaları', 'is-guvenligi-levhalari', 'İş Güvenliği Levhaları', 1, 5, 'corporate', 'Yasaklayıcı, uyarıcı, zorunluluk, yangın ve acil durum levhaları.', 'Sağlık ve Güvenlik İşaretleri Yönetmeliği renk ve piktogram standartlarına uygun 3mm dekota PVC, galvaniz sac ve alüminyum kompozit levhalar yüksek çözünürlüklü UV baskı ile üretilir.'],
                ['Acil Durum ve Kaçış Planları', 'acil-durum-ve-kacis-planlari', 'Acil Durum ve Kaçış Planları', 1, 6, 'corporate', 'Kat bazlı profesyonel mimari kaçış krokileri ve pleksi/alüminyum panolar.', 'Bina veya tesis kat planınız üzerinden "Buradasınız" işaretçisi, birincil/ikincil tahliye rotaları, yangın dolapları, ilkyardım istasyonları ve toplanma bölgesi net sembollerle tasarlanır; pleksi veya alüminyum kasalı olarak basılır ve monte edilir.'],
                ['İş Güvenliği Formları', 'is-guvenligi-formlari', 'İş Güvenliği Formları', 1, 7, 'corporate', 'KKD zimmet, ramak kala, saha denetim ve eğitim takip dokümanları.', 'İşletmelerin saha denetimlerinde ve yasal kayıt süreçlerinde ihtiyaç duyduğu tüm İSG formları firmanızın logosu ve unvanıyla basılı bloknot, klasör veya pano setleri olarak hazırlanır.'],
                ['Tasarım ve Baskı', 'tasarim-ve-baski', 'Tasarım ve Baskı', 1, 8, 'corporate', 'İşletmelere özel kurumsal İSG görsel tasarımı ve UV endüstriyel baskı.', 'Şantiye giriş güvenlik kuralları panolarından makine başı kullanım talimatlarına kadar her türlü iş güvenliği görseli grafik ekibimizce tasarlanır ve UV flatbed makinelerimizde solmaya karşı dayanıklı şekilde basılır.'],
                ['Uygulama Hizmetleri', 'uygulama-hizmetleri', 'Uygulama Hizmetleri', 1, 9, 'corporate', 'Yerinde levha montajı, zemin şerit boyama ve tesis işaretleme.', 'Üretilen tüm levhalar, kaçış planları, forklift-yaya yolu zemin çizgileri ve reflekte şeritler saha ekibimiz tarafından iş güvenliği kurallarına uygun yükseklik ve açılarda yerine uygulanır.'],
                ['İş Güvenliği Danışmanlığı', 'is-guvenligi-danismanligi', 'İş Güvenliği Danışmanlığı', 1, 10, 'corporate', 'Görsel işaretleme, dokümantasyon ve saha düzeni danışmanlığı.', 'İşletmenizin mevcut saha işaretleme eksiklerini tespit ediyor, hangi alana hangi standartta levha ve acil durum planı gerektiğini raporlayarak eksiksiz uygulama planı oluşturuyoruz.'],
                ['İş Güvenliği Mevzuatı', 'is-guvenligi-mevzuati', 'İş Güvenliği Mevzuatı', 1, 11, 'legislation', '6331 Sayılı İSG Kanunu ve yürürlükteki yönetmeliklere genel bakış.', '6331 Sayılı İş Sağlığı ve Güvenliği Kanunu ile Sağlık ve Güvenlik İşaretleri Yönetmeliği başta olmak üzere temel mevzuat başlıklarını resmi kaynak bağlantılarıyla inceleyin. Bu bölüm bilgilendirme amaçlıdır, hukuki danışmanlık niteliği taşımaz.'],
                ['İş Güvenliği Sınıfları', 'is-guvenligi-siniflari', 'İş Güvenliği Sınıfları', 1, 12, 'legislation', 'A, B, C sınıfı uzmanlık ile Az Tehlikeli, Tehlikeli ve Çok Tehlikeli işyerleri.', 'İşyerleri NACE kodlarına göre Az Tehlikeli, Tehlikeli ve Çok Tehlikeli olarak üçe ayrılır. İş güvenliği uzmanları ise belge derecelerine göre C, B ve A sınıfı olarak görev yapar.'],
                ['ULCStore', 'ulcstore', 'ULCStore', 1, 13, 'store', 'ULC İş Güvenliği online mağaza — levha, KKD ekipman ve kaçış planları.', 'Üye olmadan hızlı sipariş veya kurumsal hesap avantajlarıyla ULCStore üzerinden doğrudan satın alabilirsiniz.'],
                ['İletişim', 'iletisim', 'İletişim', 1, 14, 'contact', 'Mimar Sinan Mh, Karapınar Cd, No:48 Merkez/Adıyaman — 0552 708 49 80.', 'Teklif talepleriniz, özel tasarım baskı siparişleriniz ve yerinde keşif randevularınız için telefon, WhatsApp veya teklif formu üzerinden bize ulaşabilirsiniz.'],
                ['KVKK Aydınlatma ve Gizlilik Metni (Taslak)', 'kvkk-gizlilik', 'KVKK ve Gizlilik', 0, 15, 'legal', '6698 sayılı KVKK kapsamında bilgilendirme taslağı — işletme bilgilerinize göre özelleştiriniz.', 'ÖNEMLİ UYARI: Bu metin örnek bir şablon taslaktır ve hukuki onay yerine geçmez. Yayın öncesi işletmenizin veri sorumlusu unvanı, veri işleme amaçları ve saklama sürelerine göre güncellenmelidir. Veri Sorumlusu: ULC İş Güvenliği — info@ulcmedya.com.'],
                ['Mesafeli Satış ve Çerez Politikası (Taslak)', 'mesafeli-satis-kosullari', 'Satış Koşulları', 0, 16, 'legal', 'Mesafeli satış sözleşmesi ve çerez bilgilendirme taslağı.', 'ÖNEMLİ UYARI: Bu metin şablon amaçlıdır; hukuki onaylı sözleşme yerine geçmez. Satıcı: ULC İş Güvenliği (0552 708 49 80 / info@ulcmedya.com).'],
            ];
            $stmtPage = $pdo->prepare('INSERT INTO cms_pages (title, slug, menu_label, show_in_menu, sort_order, section_type, summary, content, seo_title, seo_description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($pages as $p) {
                $stmtPage->execute([$p[0], $p[1], $p[2], $p[3], $p[4], $p[5], $p[6], $p[7], $p[0] . ' | ULC İş Güvenliği', $p[6]]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM legislation_articles')->fetchColumn() === 0) {
            $legislation = [
                ['6331 Sayılı İş Sağlığı ve Güvenliği Kanunu', '6331-sayili-isg-kanunu', 'Temel Kanun', 'Kanun No: 6331', '30.06.2012 (Resmî Gazete: 28339)', 'İşyerlerinde iş sağlığı ve güvenliğinin sağlanması ve mevcut sağlık ve güvenlik şartlarının iyileştirilmesi için işveren ve çalışanların görev, yetki, sorumluluk, hak ve yükümlülüklerini düzenleyen temel kanundur.', 'Madde 4 (İşverenin genel yükümlülüğü), Madde 6 (İSG hizmetleri), Madde 10 (Risk değerlendirmesi), Madde 11-12 (Acil durum planları ve tahliye).', 'T.C. Cumhurbaşkanlığı Mevzuat Bilgi Sistemi', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6331&MevzuatTur=1&MevzuatTertip=5', '2026-11-28'],
                ['Sağlık ve Güvenlik İşaretleri Yönetmeliği', 'saglik-ve-guvenlik-isaretleri-yonetmeligi', 'İşaret ve Levhalar', 'Resmî Gazete: 28762', '11.09.2013', 'İşyerlerinde kullanılacak yasaklayıcı (kırmızı), uyarıcı (sarı), emredici/zorunluluk (mavi), acil çıkış/ilkyardım (yeşil) ve yangınla mücadele işaretlerinin şekil, renk ve uygulama esaslarını belirler.', 'Ek-1 (Genel asgari gerekler), Ek-2 (Kullanılacak işaret levhaları), Ek-5 (Engeller ve tehlikeli yerlerde sarı-siyah şerit işaretleme).', 'Mevzuat Bilgi Sistemi (ÇSGB)', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=18842&MevzuatTur=7&MevzuatTertip=5', '2026-11-28'],
                ['İşyerlerinde Acil Durumlar Hakkında Yönetmelik', 'isyerlerinde-acil-durumlar-yonetmeligi', 'Acil Durum ve Kaçış', 'Resmî Gazete: 28681', '18.06.2013', 'İşyerlerinde acil durum planlarının hazırlanması, önleme, koruma, tahliye, yangınla mücadele, ilk yardım ve kaçış yolu krokilerini düzenler.', 'Madde 5-12 (Acil durum planı hazırlama, tahliye yolları ve toplanma yerlerini gösteren kroki/planların işyerinde kolayca görülebilecek yerlerde asılı bulundurulması).', 'Mevzuat Bilgi Sistemi', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=18493&MevzuatTur=7&MevzuatTertip=5', '2026-11-28'],
                ['İşyeri Tehlike Sınıfları Tebliği (Az Tehlikeli, Tehlikeli, Çok Tehlikeli)', 'isyeri-tehlike-siniflari-tebligi', 'Tehlike Sınıfları', 'Resmî Gazete: 28509', '26.12.2012 (Güncel Değişikliklerle)', 'NACE Rev.2 altı haneli ekonomik faaliyet kodlarına göre işyerlerinin Az Tehlikeli, Tehlikeli ve Çok Tehlikeli sınıflara ayrılmasını belirler.', 'Az Tehlikeli, Tehlikeli ve Çok Tehlikeli işyeri sınıflarına göre risk değerlendirme ve eğitim yenileme periyotları farklılaşır.', 'ÇSGB / İSG Genel Müdürlüğü & Mevzuat.gov.tr', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=16909&MevzuatTur=9&MevzuatTertip=5', '2026-11-28'],
                ['İş Güvenliği Uzmanlarının Görev, Yetki, Sorumluluk ve Eğitimleri (A, B, C Sınıfları)', 'is-guvenligi-uzmanlari-siniflari-yonetmeligi', 'Uzmanlık Sınıfları', 'Resmî Gazete: 28512', '29.12.2012', 'C Sınıfı (Az Tehlikeli), B Sınıfı (Az Tehlikeli ve Tehlikeli) ve A Sınıfı (Tüm tehlike sınıfları) iş güvenliği uzmanlarının görevlendirme esaslarını düzenler.', 'Madde 7-9 (Uzmanların çalışma süreleri ve sınıf yetkileri), Madde 11 (Rehberlik ve risk değerlendirmesi görevleri).', 'Mevzuat Bilgi Sistemi', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=16923&MevzuatTur=7&MevzuatTertip=5', '2026-11-28'],
            ];
            $stmtLeg = $pdo->prepare('INSERT INTO legislation_articles (title, slug, category, law_no, law_date, summary, key_articles, official_source_name, official_source_url, last_verified_date, seo_title, seo_description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($legislation as $idx => $l) {
                $stmtLeg->execute([$l[0], $l[1], $l[2], $l[3], $l[4], $l[5], $l[6], $l[7], $l[8], $l[9], $l[0] . ' | ULC İş Güvenliği Mevzuat', mb_substr($l[5], 0, 155), $idx + 1]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM notification_templates')->fetchColumn() === 0) {
            $tpls = [
                ['sms', 'sms_order_created', 'Sipariş Oluşturuldu SMS', '', 'Sayin {ad_soyad}, {siparis_kodu} nolu ULCStore siparisiniz alindi. Takip kodu: {takip_kodu}'],
                ['sms', 'sms_order_shipped', 'Kargoya Verildi SMS', '', '{siparis_kodu} nolu siparisiniz {kargo_firmasi} ile kargoya verildi. Takip No: {kargo_takip_no}'],
                ['email', 'email_order_created', 'Sipariş Onay E-postası', 'ULCStore Siparişiniz Alındı ({siparis_kodu})', "Sayın {ad_soyad},\n\n{siparis_kodu} numaralı siparişiniz başarıyla oluşturulmuştur. Toplam Tutar: {tutar} TL.\nGüvenli takip kodunuz: {takip_kodu}"],
                ['email', 'email_quote_received', 'Teklif Talebi Alındı', 'ULC İş Güvenliği Teklif Talebiniz ({teklif_kodu})', "Sayın {ad_soyad},\n\n{teklif_kodu} numaralı teklif talebiniz ekibimize ulaşmıştır. En kısa sürede dönüş yapılacaktır."],
            ];
            $stmtTpl = $pdo->prepare('INSERT INTO notification_templates (channel, template_key, name, subject, body) VALUES (?, ?, ?, ?, ?)');
            foreach ($tpls as $t) {
                $stmtTpl->execute($t);
            }
        }
    }
}
