// Shared (client + server safe) code: categories, quota rules, utils, offline storage, profile constants.
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

// ===== utils =====

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ===== quota =====
export const INITIAL_QUOTA = 5000
export const REWARDED_QUOTA = 600
export const MIN_RESPONSE_COST = 100

export type QuotaState = {
  userTokens: number
  totalQuestionsAsked: number
}

export const defaultQuota: QuotaState = {
  userTokens: INITIAL_QUOTA,
  totalQuestionsAsked: 0,
}

// ===== offline storage =====
const STORAGE_KEY = 'finwise:transactions'
const QUEUE_KEY = 'finwise:transaction-queue'

export function readOfflineTransactions<T>(): T[] {
  if (typeof window === 'undefined') return []
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value ? (JSON.parse(value) as T[]) : []
  } catch {
    return []
  }
}

export function writeOfflineTransactions<T>(transactions: T[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions))
  } catch {
    // Storage can be unavailable in private browsing or constrained webviews.
  }
}

export function readTransactionQueue<T>() {
  if (typeof window === 'undefined') return [] as T[]
  try {
    const value = window.localStorage.getItem(QUEUE_KEY)
    return value ? (JSON.parse(value) as T[]) : []
  } catch {
    return [] as T[]
  }
}

export function writeTransactionQueue<T>(queue: T[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
  } catch {
    // Storage can be unavailable in private browsing or constrained webviews.
  }
}

// ===== categories =====
export type CategoryOption = { id: string; tr: string }

export const EXPENSE_CATEGORIES: CategoryOption[] = [
  { id: 'Food', tr: 'Yemek' },
  { id: 'Groceries', tr: 'Market' },
  { id: 'Coffee', tr: 'Kahve' },
  { id: 'Restaurants', tr: 'Restoran' },
  { id: 'Rent', tr: 'Kira' },
  { id: 'Utilities', tr: 'Faturalar' },
  { id: 'Internet & Phone', tr: 'İnternet ve telefon' },
  { id: 'Transport', tr: 'Ulaşım' },
  { id: 'Fuel', tr: 'Yakıt' },
  { id: 'Car', tr: 'Araç' },
  { id: 'Shopping', tr: 'Alışveriş' },
  { id: 'Clothing', tr: 'Giyim' },
  { id: 'Tech', tr: 'Teknoloji' },
  { id: 'Home', tr: 'Ev' },
  { id: 'Health', tr: 'Sağlık' },
  { id: 'Insurance', tr: 'Sigorta' },
  { id: 'Education', tr: 'Eğitim' },
  { id: 'Subscriptions', tr: 'Abonelikler' },
  { id: 'Fun', tr: 'Eğlence' },
  { id: 'Travel', tr: 'Seyahat' },
  { id: 'Sports', tr: 'Spor' },
  { id: 'Gifts', tr: 'Hediyeler' },
  { id: 'Family', tr: 'Aile' },
  { id: 'Pets', tr: 'Evcil hayvan' },
  { id: 'Taxes', tr: 'Vergiler' },
  { id: 'Debt', tr: 'Borç ödemesi' },
  { id: 'Investment', tr: 'Yatırım' },
  { id: 'Savings', tr: 'Birikim' },
  { id: 'Other', tr: 'Diğer' },
]

export const INCOME_CATEGORIES: CategoryOption[] = [
  { id: 'Salary', tr: 'Maaş' },
  { id: 'Overtime', tr: 'Mesai' },
  { id: 'Bonus', tr: 'Prim' },
  { id: 'Freelance', tr: 'Serbest iş' },
  { id: 'Side Hustle', tr: 'Ek iş' },
  { id: 'Business', tr: 'İş geliri' },
  { id: 'Rental Income', tr: 'Kira geliri' },
  { id: 'Dividends', tr: 'Temettü' },
  { id: 'Interest', tr: 'Faiz' },
  { id: 'Refund', tr: 'İade' },
  { id: 'Gift Received', tr: 'Hediye' },
  { id: 'Other Income', tr: 'Diğer gelir' },
]

export const ALL_CATEGORY_IDS = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((category) => category.id)

const categoryTranslations: Record<string, Record<string, string>> = {
  English: { Food: 'Food', Groceries: 'Groceries', Coffee: 'Coffee', Restaurants: 'Restaurants', Rent: 'Rent', Utilities: 'Utilities', 'Internet & Phone': 'Internet & phone', Transport: 'Transport', Fuel: 'Fuel', Car: 'Car', Shopping: 'Shopping', Clothing: 'Clothing', Tech: 'Technology', Home: 'Home', Health: 'Health', Insurance: 'Insurance', Education: 'Education', Subscriptions: 'Subscriptions', Fun: 'Entertainment', Travel: 'Travel', Sports: 'Sports', Gifts: 'Gifts', Family: 'Family', Pets: 'Pets', Taxes: 'Taxes', Debt: 'Debt payment', Investment: 'Investment', Savings: 'Savings', Other: 'Other', Salary: 'Salary', Overtime: 'Overtime', Bonus: 'Bonus', Freelance: 'Freelance', 'Side Hustle': 'Side income', Business: 'Business income', 'Rental Income': 'Rental income', Dividends: 'Dividends', Interest: 'Interest', Refund: 'Refund', 'Gift Received': 'Gift received', 'Other Income': 'Other income' },
  Türkçe: Object.fromEntries([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((category) => [category.id, category.tr])),
  Español: { Food: 'Comida', Groceries: 'Supermercado', Coffee: 'Café', Restaurants: 'Restaurantes', Rent: 'Alquiler', Utilities: 'Servicios', 'Internet & Phone': 'Internet y teléfono', Transport: 'Transporte', Fuel: 'Combustible', Car: 'Coche', Shopping: 'Compras', Clothing: 'Ropa', Tech: 'Tecnología', Home: 'Hogar', Health: 'Salud', Insurance: 'Seguro', Education: 'Educación', Subscriptions: 'Suscripciones', Fun: 'Ocio', Travel: 'Viajes', Sports: 'Deporte', Gifts: 'Regalos', Family: 'Familia', Pets: 'Mascotas', Taxes: 'Impuestos', Debt: 'Pago de deuda', Investment: 'Inversión', Savings: 'Ahorros', Other: 'Otros', Salary: 'Salario', Overtime: 'Horas extra', Bonus: 'Bono', Freelance: 'Trabajo freelance', 'Side Hustle': 'Ingresos extra', Business: 'Ingresos del negocio', 'Rental Income': 'Ingresos por alquiler', Dividends: 'Dividendos', Interest: 'Intereses', Refund: 'Reembolso', 'Gift Received': 'Regalo recibido', 'Other Income': 'Otros ingresos' },
  Deutsch: { Food: 'Essen', Groceries: 'Lebensmittel', Coffee: 'Kaffee', Restaurants: 'Restaurants', Rent: 'Miete', Utilities: 'Nebenkosten', 'Internet & Phone': 'Internet und Telefon', Transport: 'Transport', Fuel: 'Kraftstoff', Car: 'Auto', Shopping: 'Einkäufe', Clothing: 'Kleidung', Tech: 'Technik', Home: 'Haushalt', Health: 'Gesundheit', Insurance: 'Versicherung', Education: 'Bildung', Subscriptions: 'Abos', Fun: 'Freizeit', Travel: 'Reisen', Sports: 'Sport', Gifts: 'Geschenke', Family: 'Familie', Pets: 'Haustiere', Taxes: 'Steuern', Debt: 'Schuldentilgung', Investment: 'Investition', Savings: 'Ersparnisse', Other: 'Sonstiges', Salary: 'Gehalt', Overtime: 'Überstunden', Bonus: 'Bonus', Freelance: 'Freiberuflich', 'Side Hustle': 'Nebeneinkommen', Business: 'Geschäftseinnahmen', 'Rental Income': 'Mieteinnahmen', Dividends: 'Dividenden', Interest: 'Zinsen', Refund: 'Erstattung', 'Gift Received': 'Erhaltenes Geschenk', 'Other Income': 'Sonstige Einnahmen' },
  Français: { Food: 'Alimentation', Groceries: 'Courses', Coffee: 'Café', Restaurants: 'Restaurants', Rent: 'Loyer', Utilities: 'Charges', 'Internet & Phone': 'Internet et téléphone', Transport: 'Transport', Fuel: 'Carburant', Car: 'Voiture', Shopping: 'Achats', Clothing: 'Vêtements', Tech: 'Technologie', Home: 'Maison', Health: 'Santé', Insurance: 'Assurance', Education: 'Éducation', Subscriptions: 'Abonnements', Fun: 'Loisirs', Travel: 'Voyages', Sports: 'Sport', Gifts: 'Cadeaux', Family: 'Famille', Pets: 'Animaux', Taxes: 'Impôts', Debt: 'Remboursement de dette', Investment: 'Investissement', Savings: 'Épargne', Other: 'Autre', Salary: 'Salaire', Overtime: 'Heures supplémentaires', Bonus: 'Prime', Freelance: 'Freelance', 'Side Hustle': 'Revenus complémentaires', Business: 'Revenus professionnels', 'Rental Income': 'Revenus locatifs', Dividends: 'Dividendes', Interest: 'Intérêts', Refund: 'Remboursement', 'Gift Received': 'Cadeau reçu', 'Other Income': 'Autres revenus' },
  Italiano: { Food: 'Cibo', Groceries: 'Spesa', Coffee: 'Caffè', Restaurants: 'Ristoranti', Rent: 'Affitto', Utilities: 'Utenze', 'Internet & Phone': 'Internet e telefono', Transport: 'Trasporti', Fuel: 'Carburante', Car: 'Auto', Shopping: 'Shopping', Clothing: 'Abbigliamento', Tech: 'Tecnologia', Home: 'Casa', Health: 'Salute', Insurance: 'Assicurazione', Education: 'Istruzione', Subscriptions: 'Abbonamenti', Fun: 'Tempo libero', Travel: 'Viaggi', Sports: 'Sport', Gifts: 'Regali', Family: 'Famiglia', Pets: 'Animali', Taxes: 'Tasse', Debt: 'Pagamento debiti', Investment: 'Investimenti', Savings: 'Risparmi', Other: 'Altro', Salary: 'Stipendio', Overtime: 'Straordinari', Bonus: 'Bonus', Freelance: 'Freelance', 'Side Hustle': 'Entrate extra', Business: 'Entrate aziendali', 'Rental Income': 'Entrate da affitto', Dividends: 'Dividendi', Interest: 'Interessi', Refund: 'Rimborso', 'Gift Received': 'Regalo ricevuto', 'Other Income': 'Altre entrate' },
  Português: { Food: 'Alimentação', Groceries: 'Mercado', Coffee: 'Café', Restaurants: 'Restaurantes', Rent: 'Aluguel', Utilities: 'Contas', 'Internet & Phone': 'Internet e telefone', Transport: 'Transporte', Fuel: 'Combustível', Car: 'Carro', Shopping: 'Compras', Clothing: 'Roupas', Tech: 'Tecnologia', Home: 'Casa', Health: 'Saúde', Insurance: 'Seguro', Education: 'Educação', Subscriptions: 'Assinaturas', Fun: 'Lazer', Travel: 'Viagens', Sports: 'Esportes', Gifts: 'Presentes', Family: 'Família', Pets: 'Animais', Taxes: 'Impostos', Debt: 'Pagamento de dívida', Investment: 'Investimentos', Savings: 'Poupança', Other: 'Outros', Salary: 'Salário', Overtime: 'Hora extra', Bonus: 'Bônus', Freelance: 'Freelance', 'Side Hustle': 'Renda extra', Business: 'Renda empresarial', 'Rental Income': 'Renda de aluguel', Dividends: 'Dividendos', Interest: 'Juros', Refund: 'Reembolso', 'Gift Received': 'Presente recebido', 'Other Income': 'Outras receitas' },
  العربية: { Food: 'طعام', Groceries: 'بقالة', Coffee: 'قهوة', Restaurants: 'مطاعم', Rent: 'إيجار', Utilities: 'فواتير', 'Internet & Phone': 'إنترنت وهاتف', Transport: 'مواصلات', Fuel: 'وقود', Car: 'سيارة', Shopping: 'تسوق', Clothing: 'ملابس', Tech: 'تقنية', Home: 'منزل', Health: 'صحة', Insurance: 'تأمين', Education: 'تعليم', Subscriptions: 'اشتراكات', Fun: 'ترفيه', Travel: 'سفر', Sports: 'رياضة', Gifts: 'هدايا', Family: 'عائلة', Pets: 'حيوانات أليفة', Taxes: 'ضرائب', Debt: 'سداد ديون', Investment: 'استثمار', Savings: 'مدخرات', Other: 'أخرى', Salary: 'راتب', Overtime: 'عمل إضافي', Bonus: 'مكافأة', Freelance: 'عمل حر', 'Side Hustle': 'دخل إضافي', Business: 'دخل تجاري', 'Rental Income': 'دخل الإيجار', Dividends: 'أرباح الأسهم', Interest: 'فوائد', Refund: 'استرداد', 'Gift Received': 'هدية مستلمة', 'Other Income': 'دخل آخر' },
  日本語: { Food: '食費', Groceries: '食料品', Coffee: 'コーヒー', Restaurants: '外食', Rent: '家賃', Utilities: '光熱費', 'Internet & Phone': '通信費', Transport: '交通費', Fuel: '燃料', Car: '車', Shopping: '買い物', Clothing: '衣類', Tech: 'テクノロジー', Home: '住居', Health: '健康', Insurance: '保険', Education: '教育', Subscriptions: 'サブスク', Fun: '娯楽', Travel: '旅行', Sports: 'スポーツ', Gifts: '贈り物', Family: '家族', Pets: 'ペット', Taxes: '税金', Debt: '借金返済', Investment: '投資', Savings: '貯金', Other: 'その他', Salary: '給与', Overtime: '残業代', Bonus: 'ボーナス', Freelance: 'フリーランス', 'Side Hustle': '副収入', Business: '事業収入', 'Rental Income': '家賃収入', Dividends: '配当', Interest: '利息', Refund: '返金', 'Gift Received': '受け取った贈り物', 'Other Income': 'その他の収入' },
}

export function categoryLabel(id: string, language: string | null) {
  return categoryTranslations[language ?? 'English']?.[id] ?? categoryTranslations.English[id] ?? id
}

// ===== profile constants/types =====
export const LANGUAGES = ['English', 'Türkçe', 'Español', 'Deutsch', 'Français', 'Italiano', 'Português', 'العربية', '日本語'] as const
export type Language = (typeof LANGUAGES)[number]

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'TRY', 'CAD', 'AUD', 'JPY', 'CHF', 'CNY', 'INR', 'BRL', 'MXN', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'AED', 'SAR', 'ZAR', 'KRW', 'SGD', 'NZD', 'HKD'] as const

export type Profile = {
  language: Language | null
  name: string
  workplace: string
  jobTitle: string
  monthlySalary: string
  hourlyRate: string
  currency: string
  payday: string
  onboarded?: boolean
}

export const PROFILE_STORAGE_KEY = 'finwise:profile'
export const emptyProfile: Profile = {
  language: null,
  name: '',
  workplace: '',
  jobTitle: '',
  monthlySalary: '',
  hourlyRate: '',
  currency: 'USD',
  payday: '',
}
