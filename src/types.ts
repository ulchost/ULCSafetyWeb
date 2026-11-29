export interface SiteSettings {
  siteName: string;
  siteDescription: string;
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  logoUrl: string;
  faviconUrl: string;
  openingMessage: string;
  mapsUrl: string;
  footerText: string;
  social: {
    instagram?: string;
    facebook?: string;
    twitter?: string;
    youtube?: string;
  };
}

export interface BankAccountInfo {
  id: string;
  bankName: string;
  accountHolder: string;
  iban: string;
  description: string;
  instructions: string;
}

export interface PublicPaymentConfig {
  bankTransferEnabled: boolean;
  bankAccounts: BankAccountInfo[];
  creditCardEnabled: boolean;
  creditCardProvider: string;
  creditCardMode: 'test' | 'live';
  cardNote: string;
  alternativeMethods: Array<{
    id: string;
    name: string;
    enabled: boolean;
    instructions: string;
  }>;
}

export interface CargoCompanyConfig {
  id: string;
  name: string;
  trackingBaseUrl: string;
  apiReady: boolean;
}

export interface CargoConfig {
  flatRate: number;
  freeThreshold: number;
  defaultCompany: string;
  companies: CargoCompanyConfig[];
  note?: string;
}

export interface CmsPage {
  id: number;
  title: string;
  slug: string;
  menu_label: string;
  show_in_menu: number;
  sort_order: number;
  section_type: string;
  summary: string;
  content: string;
  seo_title: string;
  seo_description: string;
  is_active: number;
  updated_at?: string;
}

export interface LegislationArticle {
  id: number;
  title: string;
  slug: string;
  category: string;
  law_no: string;
  law_date: string;
  summary: string;
  key_articles: string;
  official_source_name: string;
  official_source_url: string;
  last_verified_date: string;
  seo_title: string;
  seo_description: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  is_active: number;
}

export interface Product {
  id: number;
  name: string;
  code: string;
  sku: string;
  barcode?: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  sub_category: string;
  description: string;
  specs_json: string;
  image_url: string;
  price: number;
  discount_price: number | null;
  vat_rate: number;
  stock_qty: number;
  track_stock: number;
  dimensions: string;
  material: string;
  color: string;
  options_json: string;
  lead_time: string;
  seo_title: string;
  seo_description: string;
  slug: string;
  is_active: number;
  is_featured: number;
  sort_order: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  option: string;
}

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'staff' | 'customer';
}

export interface BootstrapPayload {
  site: SiteSettings;
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    canonicalBase: string;
  };
  cargo: CargoConfig;
  payment: PublicPaymentConfig;
  pages: CmsPage[];
  legislation: LegislationArticle[];
  categories: Category[];
  products: Product[];
}

export interface OrderRecord {
  id: number;
  order_code: string;
  tracking_token: string;
  customer_id: number | null;
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  district: string;
  tax_office: string;
  tax_no: string;
  order_note: string;
  items_json: string;
  subtotal: number;
  vat_total: number;
  shipping_cost: number;
  discount_total: number;
  grand_total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  cargo_company: string;
  cargo_tracking_no: string;
  cargo_tracking_url: string;
  created_at: string;
  updated_at: string;
}

export interface QuoteRecord {
  id: number;
  quote_code: string;
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  service_type: string;
  product_interest: string;
  description: string;
  attachment_name: string;
  contact_preference: string;
  status: string;
  converted_job_id: number | null;
  converted_sale_id: number | null;
  created_at: string;
}

export interface JobRecord {
  id: number;
  job_code: string;
  customer_id: number;
  customer_name?: string;
  customer_phone?: string;
  company_name: string;
  title: string;
  category: string;
  created_date: string;
  planned_delivery_date: string;
  completed_date: string;
  status: string;
  description: string;
  notes: string;
  expenses_total: number;
  total_amount: number;
  paid_amount: number;
  delivery_info: string;
  financials?: {
    totalAmount: number;
    paidAmount: number;
    expensesTotal: number;
    remainingBalance: number;
    grossMargin: number;
  };
}

export interface CustomerRecord {
  id: number;
  customer_code: string;
  customer_type: 'individual' | 'corporate';
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  district: string;
  tax_office: string;
  tax_no: string;
  tc_no_masked: string;
  notes: string;
  is_active: number;
  created_at: string;
  ledger?: {
    totalSales: number;
    totalCollections: number;
    remainingBalance: number;
    reversedSalesTotal: number;
    reversedCollectionsTotal: number;
  };
}
