'use client'

import { useEffect, useRef, useState, type TouchEvent } from 'react'
import useSWR from 'swr'
import { BarChart3, Bot, CalendarDays, Download, Plus, Search, UserRound, X } from 'lucide-react'
import { NotificationCenter, FeedbackLayer, celebrateStreak, showToast, useTokenQuota, TokenQuotaGate, useProfile, ProfilePanel, CategoryPicker } from '@/components/ui'
import { readOfflineTransactions, writeOfflineTransactions, readTransactionQueue, writeTransactionQueue, cn, CURRENCIES, LANGUAGES, ALL_CATEGORY_IDS, EXPENSE_CATEGORIES, INCOME_CATEGORIES, categoryLabel } from '@/lib/shared'
import { DashboardOverview } from '@/components/dashboard-overview'
import { OnboardingFlow } from '@/components/onboarding-flow'

type Transaction = { id?: string; type: 'income' | 'expense'; amount: string | number; category: string; transactionDate: string; recurring: boolean; notes?: string | null; currency: string }
type Personality = 'Normal' | 'Serious' | 'Coach' | 'Joking'
const personalityHints: Record<Personality, { English: string; Türkçe: string }> = {
  Normal: { English: 'Balanced, clear, practical advice', Türkçe: 'Dengeli, net ve uygulanabilir öneriler' },
  Serious: { English: 'Direct analysis, numbers, risks', Türkçe: 'Doğrudan analiz, rakamlar ve riskler' },
  Coach: { English: 'A supportive step-by-step plan', Türkçe: 'Destekleyici, adım adım bir plan' },
  Joking: { English: 'Light humor, still useful', Türkçe: 'Hafif mizah, yine de işe yarar öneriler' },
}
type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string }
const categories = ALL_CATEGORY_IDS
const fetcher = (url: string) => fetch(url).then((response) => response.json())

function getClientUserId() {
  const key = 'finwise-client-id'
  const existing = window.localStorage.getItem(key)
  if (existing) return existing
  const created = `web_${crypto.randomUUID()}`
  window.localStorage.setItem(key, created)
  return created
}

export default function FinancialDashboard() {
  const { data, mutate, isLoading } = useSWR<Transaction[]>('/api/transactions', fetcher)
  const [localTransactions, setLocalTransactions] = useState<Transaction[]>([])
  const transactions = Array.isArray(data) ? data : localTransactions
  useEffect(() => {
    setLocalTransactions(readOfflineTransactions<Transaction>())
  }, [])
  useEffect(() => {
    if (data?.length) writeOfflineTransactions(data)
  }, [data])
  useEffect(() => {
    if (!data?.length && localTransactions.length) writeOfflineTransactions(localTransactions)
  }, [data, localTransactions])
  useEffect(() => {
    const syncQueuedTransactions = async () => {
      if (!navigator.onLine) return
      const queue = readTransactionQueue<Omit<Transaction, 'id'> & { queueId: string }>()
      if (!queue.length) return
      const remaining = [...queue]
      for (const item of queue) {
        try {
          const response = await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) })
          if (!response.ok) break
          remaining.shift()
        } catch { break }
      }
      writeTransactionQueue(remaining)
      if (remaining.length !== queue.length) void mutate()
    }
    void syncQueuedTransactions()
    window.addEventListener('online', syncQueuedTransactions)
    return () => window.removeEventListener('online', syncQueuedTransactions)
  }, [mutate])
  const [showAdd, setShowAdd] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'coach' | 'history' | 'profile'>('overview')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [personality, setPersonality] = useState<Personality>('Normal')
  const { profile, ready: profileReady, save: saveProfile } = useProfile()
  const language = profile.language
  const personalityHint = personalityHints[personality][language === 'Türkçe' ? 'Türkçe' : 'English']
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const requestInFlight = useRef(false)
  const [form, setForm] = useState({ type: 'expense', amount: '', category: 'Food', transactionDate: new Date().toISOString().slice(0, 10), recurring: false, notes: '', currency: 'USD' })
  const { quota, canAsk, hydrated: quotaReady, error: quotaError, sync: syncQuota } = useTokenQuota()
  const [showQuotaGate, setShowQuotaGate] = useState(false)
  const [coachPrompt, setCoachPrompt] = useState('')
  const labels = ({ English: { today: 'Today', coach: 'AI Coach', history: 'History', profile: 'Profile' }, Türkçe: { today: 'Bugün', coach: 'AI Koç', history: 'Geçmiş', profile: 'Profil' }, Español: { today: 'Hoy', coach: 'Coach IA', history: 'Historial', profile: 'Perfil' }, Deutsch: { today: 'Heute', coach: 'KI-Coach', history: 'Verlauf', profile: 'Profil' }, Français: { today: "Aujourd’hui", coach: 'Coach IA', history: 'Historique', profile: 'Profil' }, Italiano: { today: 'Oggi', coach: 'Coach IA', history: 'Cronologia', profile: 'Profilo' }, Português: { today: 'Hoje', coach: 'Coach IA', history: 'Histórico', profile: 'Perfil' }, العربية: { today: 'اليوم', coach: 'المدرب الذكي', history: 'السجل', profile: 'الملف' }, 日本語: { today: '今日', coach: 'AIコーチ', history: '履歴', profile: 'プロフィール' } } as const)[language ?? 'English']
  const text = ({
    English: { quickAdd: 'Quick add', netBalance: 'Net balance', tracked: 'after tracked activity', burn: 'Monthly burn', currentMonth: 'current month', income: 'Income', savings: 'Projected savings', currentBurn: 'at current burn rate', flow: 'Income vs expense', flowSub: 'Monthly burn rate and cash flow', mix: 'Spending mix', mixSub: 'Where your money is going', chatEmpty: 'Ask about your spending, savings goals, or next financial move.', chatPlaceholder: 'Ask your AI Coach anything...', send: 'Send', roast: 'Roast my expenses', historyTitle: 'Transaction history', historySub: 'Search, filter, and export your full activity log.', search: 'Search activity', quickTitle: 'Quick add', quickSub: 'Capture the detail while it is fresh.', type: 'Type', amount: 'Amount', date: 'Date', currency: 'Currency', notes: 'Notes', save: 'Save transaction', recurring: 'Recurring', category: 'Category', noData: 'No transactions yet' },
    Türkçe: { quickAdd: 'Hızlı ekle', netBalance: 'Net bakiye', tracked: 'Kaydedilen hareketler', burn: 'Aylık harcama', currentMonth: 'bu ay', income: 'Gelir', savings: 'Tahmini birikim', currentBurn: 'mevcut harcama hızında', flow: 'Gelir ve gider', flowSub: 'Aylık harcama ve nakit akışı', mix: 'Harcama dağılımı', mixSub: 'Harcamalarının kategorileri', chatEmpty: 'Harcamaların, birikim hedeflerin veya sonraki finansal adımın hakkında sor.', chatPlaceholder: 'AI koçuna bir şey sor...', send: 'Gönder', roast: 'Harcamalarımı yorumla', historyTitle: 'İşlem geçmişi', historySub: 'Hareketlerini ara, filtrele ve dışa aktar.', search: 'Hareket ara', quickTitle: 'Hızlı ekle', quickSub: 'Harcamanı hemen kaydet.', type: 'Tür', amount: 'Tutar', date: 'Tarih', currency: 'Para birimi', notes: 'Notlar', save: 'İşlemi kaydet', recurring: 'Tekrarlayan', category: 'Kategori', noData: 'Henüz işlem yok' },
    Español: { quickAdd: 'Añadir', netBalance: 'Balance neto', tracked: 'actividad registrada', burn: 'Gasto mensual', currentMonth: 'este mes', income: 'Ingresos', savings: 'Ahorro previsto', currentBurn: 'al ritmo actual', flow: 'Ingresos y gastos', flowSub: 'Flujo de caja mensual', mix: 'Distribución de gastos', mixSub: 'Tus categorías de gasto', chatEmpty: 'Pregunta sobre gastos, ahorros o tu próximo paso financiero.', chatPlaceholder: 'Pregunta a tu coach IA...', send: 'Enviar', roast: 'Analizar mis gastos', historyTitle: 'Historial de transacciones', historySub: 'Busca, filtra y exporta tus movimientos.', search: 'Buscar movimientos', quickTitle: 'Añadir rápido', quickSub: 'Registra el movimiento ahora.', type: 'Tipo', amount: 'Importe', date: 'Fecha', currency: 'Moneda', notes: 'Notas', save: 'Guardar transacción', recurring: 'Recurrente', category: 'Categoría', noData: 'Aún no hay transacciones' },
    Deutsch: { quickAdd: 'Hinzufügen', netBalance: 'Nettostand', tracked: 'erfasste Aktivitäten', burn: 'Monatliche Ausgaben', currentMonth: 'diesen Monat', income: 'Einnahmen', savings: 'Prognostiziertes Sparen', currentBurn: 'bei aktuellem Tempo', flow: 'Einnahmen und Ausgaben', flowSub: 'Monatlicher Geldfluss', mix: 'Ausgabenmix', mixSub: 'Deine Ausgabenkategorien', chatEmpty: 'Frage zu Ausgaben, Sparzielen oder deinem nächsten Finanzschritt.', chatPlaceholder: 'Frage deinen KI-Coach...', send: 'Senden', roast: 'Ausgaben analysieren', historyTitle: 'Transaktionsverlauf', historySub: 'Aktivitäten suchen, filtern und exportieren.', search: 'Aktivitäten suchen', quickTitle: 'Schnell hinzufügen', quickSub: 'Erfasse deine Ausgabe sofort.', type: 'Typ', amount: 'Betrag', date: 'Datum', currency: 'Währung', notes: 'Notizen', save: 'Transaktion speichern', recurring: 'Wiederkehrend', category: 'Kategorie', noData: 'Noch keine Transaktionen' },
    Français: { quickAdd: 'Ajouter', netBalance: 'Solde net', tracked: 'activité suivie', burn: 'Dépenses mensuelles', currentMonth: 'ce mois-ci', income: 'Revenus', savings: 'Épargne prévue', currentBurn: 'au rythme actuel', flow: 'Revenus et dépenses', flowSub: 'Flux de trésorerie mensuel', mix: 'Répartition des dépenses', mixSub: 'Vos catégories de dépenses', chatEmpty: 'Posez une question sur vos dépenses, votre épargne ou votre prochain objectif.', chatPlaceholder: 'Demandez à votre coach IA...', send: 'Envoyer', roast: 'Analyser mes dépenses', historyTitle: 'Historique des transactions', historySub: 'Recherchez, filtrez et exportez vos opérations.', search: 'Rechercher une opération', quickTitle: 'Ajout rapide', quickSub: 'Enregistrez votre opération maintenant.', type: 'Type', amount: 'Montant', date: 'Date', currency: 'Devise', notes: 'Notes', save: 'Enregistrer', recurring: 'Récurrent', category: 'Catégorie', noData: 'Aucune transaction' },
    Italiano: { quickAdd: 'Aggiungi', netBalance: 'Saldo netto', tracked: 'attività registrate', burn: 'Spese mensili', currentMonth: 'questo mese', income: 'Entrate', savings: 'Risparmio previsto', currentBurn: 'al ritmo attuale', flow: 'Entrate e uscite', flowSub: 'Flusso di cassa mensile', mix: 'Ripartizione spese', mixSub: 'Categorie di spesa', chatEmpty: 'Chiedi di spese, obiettivi di risparmio o prossime mosse.', chatPlaceholder: 'Chiedi al coach IA...', send: 'Invia', roast: 'Analizza le mie spese', historyTitle: 'Cronologia transazioni', historySub: 'Cerca, filtra ed esporta le attività.', search: 'Cerca attività', quickTitle: 'Aggiunta rapida', quickSub: 'Registra subito il movimento.', type: 'Tipo', amount: 'Importo', date: 'Data', currency: 'Valuta', notes: 'Note', save: 'Salva transazione', recurring: 'Ricorrente', category: 'Categoria', noData: 'Nessuna transazione' },
    Português: { quickAdd: 'Adicionar', netBalance: 'Saldo líquido', tracked: 'atividade registrada', burn: 'Gastos mensais', currentMonth: 'este mês', income: 'Receitas', savings: 'Economia prevista', currentBurn: 'no ritmo atual', flow: 'Receitas e despesas', flowSub: 'Fluxo de caixa mensal', mix: 'Distribuição de gastos', mixSub: 'Categorias de gastos', chatEmpty: 'Pergunte sobre gastos, metas de economia ou seu próximo passo.', chatPlaceholder: 'Pergunte ao coach IA...', send: 'Enviar', roast: 'Analisar meus gastos', historyTitle: 'Histórico de transações', historySub: 'Pesquise, filtre e exporte suas movimentações.', search: 'Buscar movimentações', quickTitle: 'Adicionar rápido', quickSub: 'Registre a movimentação agora.', type: 'Tipo', amount: 'Valor', date: 'Data', currency: 'Moeda', notes: 'Notas', save: 'Salvar transação', recurring: 'Recorrente', category: 'Categoria', noData: 'Nenhuma transação ainda' },
    العربية: { quickAdd: 'إضافة سريعة', netBalance: 'الرصيد الصافي', tracked: 'النشاط المسجل', burn: 'المصروفات الشهرية', currentMonth: 'هذا الشهر', income: 'الدخل', savings: 'الادخار المتوقع', currentBurn: 'بالوتيرة الحالية', flow: 'الدخل والمصروفات', flowSub: 'التدفق النقدي الشهري', mix: 'توزيع المصروفات', mixSub: 'فئات إنفاقك', chatEmpty: 'اسأل عن مصروفاتك أو أهداف الادخار أو خطوتك المالية التالية.', chatPlaceholder: 'اسأل مدربك الذكي...', send: 'إرسال', roast: 'حلل مصروفاتي', historyTitle: 'سجل المعاملات', historySub: 'ابحث عن معاملاتك وصفّها وصدرها.', search: 'بحث في النشاط', quickTitle: 'إضافة سريعة', quickSub: 'سجل معاملتك الآن.', type: 'النوع', amount: 'المبلغ', date: 'التاريخ', currency: 'العملة', notes: 'ملاحظات', save: 'حفظ المعاملة', recurring: 'متكرر', category: 'الفئة', noData: 'لا توجد معاملات بعد' },
    日本語: { quickAdd: 'クイック追加', netBalance: '純残高', tracked: '記録済みの取引', burn: '月間支出', currentMonth: '今月', income: '収入', savings: '予測貯蓄', currentBurn: '現在のペース', flow: '収入と支出', flowSub: '月間キャッシュフロー', mix: '支出の内訳', mixSub: '支出カテゴリ', chatEmpty: '支出、貯蓄目標、次の行動について質問してください。', chatPlaceholder: 'AIコーチに質問...', send: '送信', roast: '支出を分析', historyTitle: '取引履歴', historySub: '取引を検索、絞り込み、エクスポートできます。', search: '取引を検索', quickTitle: 'クイック追加', quickSub: '取引をすぐに記録します。', type: '種類', amount: '金額', date: '日付', currency: '通貨', notes: 'メモ', save: '取引を保存', recurring: '定期', category: 'カテゴリ', noData: '取引はまだありません' },
  } as const)[language ?? 'English']
  const chatActions = ({
    English: { newChat: 'New chat', confirmNewChat: 'Start a new chat? This conversation will be cleared.', roast: 'Roast my expenses' },
    Türkçe: { newChat: 'Yeni sohbet', confirmNewChat: 'Yeni sohbet başlatılsın mı? Bu konuşma temizlenecek.', roast: 'Harcamalarımı değerlendir' },
    Español: { newChat: 'Nuevo chat', confirmNewChat: '¿Iniciar un chat nuevo? Esta conversación se borrará.', roast: 'Analizar mis gastos' },
    Deutsch: { newChat: 'Neuer Chat', confirmNewChat: 'Neuen Chat starten? Dieses Gespräch wird gelöscht.', roast: 'Ausgaben analysieren' },
    Français: { newChat: 'Nouveau chat', confirmNewChat: 'Démarrer un nouveau chat ? Cette conversation sera effacée.', roast: 'Analyser mes dépenses' },
    Italiano: { newChat: 'Nuova chat', confirmNewChat: 'Avviare una nuova chat? Questa conversazione verrà cancellata.', roast: 'Analizza le mie spese' },
    Português: { newChat: 'Novo chat', confirmNewChat: 'Iniciar um novo chat? Esta conversa será apagada.', roast: 'Analisar meus gastos' },
    العربية: { newChat: 'محادثة جديدة', confirmNewChat: 'بدء محادثة جديدة؟ سيتم مسح هذه المحادثة.', roast: 'حلل مصروفاتي' },
    日本語: { newChat: '新しいチャット', confirmNewChat: '新しいチャットを開始しますか？この会話は消去されます。', roast: '支出を分析' },
  } as const)[language ?? 'English']

  const filtered = transactions.filter((tx) => (filter === 'All' || tx.category === filter) && `${tx.category} ${tx.notes ?? ''}`.toLowerCase().includes(query.toLowerCase()))
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const currencyTransactions = transactions.filter((tx) => tx.currency === profile.currency)
  const currentMonthTransactions = currencyTransactions.filter((tx) => tx.transactionDate.startsWith(currentMonth))
  const allTimeIncome = currencyTransactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + Number(tx.amount), 0)
  const allTimeExpenses = currencyTransactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + Number(tx.amount), 0)
  const income = currentMonthTransactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + Number(tx.amount), 0)
  const expenses = currentMonthTransactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + Number(tx.amount), 0)
  const netBalance = allTimeIncome - allTimeExpenses
  const categoryData = categories.map((category) => ({ name: category, value: currentMonthTransactions.filter((tx) => tx.type === 'expense' && tx.category === category).reduce((sum, tx) => sum + Number(tx.amount), 0) })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value)
  const weekNames = language === 'Türkçe' ? ['1. hafta', '2. hafta', '3. hafta', '4. hafta'] : ['Week 1', 'Week 2', 'Week 3', 'Week 4']
  const weeklyData = weekNames.map((name, index) => {
    const weekTransactions = currentMonthTransactions.filter((tx) => Math.min(3, Math.floor((Number(tx.transactionDate.slice(8, 10)) - 1) / 7)) === index)
    return {
      name,
      income: weekTransactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + Number(tx.amount), 0),
      expense: weekTransactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + Number(tx.amount), 0),
    }
  })
  const recentTransactions = [...currencyTransactions]
    .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
    .slice(0, 4)
    .map((tx) => ({ ...tx, categoryName: categoryLabel(tx.category, language) }))
  const dashboardCategories = categoryData.slice(0, 5).map((item) => ({ ...item, label: categoryLabel(item.name, language) }))
  const projected = Math.max(0, income - expenses)
  const formatMoney = (amount: number) => new Intl.NumberFormat(language === 'Türkçe' ? 'tr-TR' : 'en-US', { style: 'currency', currency: profile.currency }).format(amount)

  async function addTransaction(event: React.FormEvent) {
    event.preventDefault()
    const payload: Omit<Transaction, 'id'> = { ...form, type: form.type as Transaction['type'], amount: Number(form.amount) }
    try {
      const response = await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!response.ok) throw new Error('Unable to save transaction')
      const saved = await response.json()
      setLocalTransactions((current) => [saved, ...current])
      mutate([saved, ...transactions], false)
      showToast('Transaction saved')
      if (transactions.length + 1 === 5) celebrateStreak()
      setShowAdd(false)
      setForm({ ...form, amount: '', notes: '' })
    } catch (error) {
      if (typeof navigator !== 'undefined' && navigator.onLine) { showToast(error instanceof Error ? error.message : 'Unable to save transaction'); return }
      const queue = readTransactionQueue<Omit<Transaction, 'id'> & { queueId: string }>()
      writeTransactionQueue([...queue, { ...payload, queueId: crypto.randomUUID() }])
      const offlineTransaction = { ...payload, id: `offline-${Date.now()}` }
      const next = [offlineTransaction, ...transactions]
      setLocalTransactions(next)
      writeOfflineTransactions(next)
      showToast('Saved offline; it will sync when you are back online')
      if (transactions.length + 1 === 5) celebrateStreak()
      setShowAdd(false)
      setForm({ ...form, amount: '', notes: '' })
    }
  }
  async function askCoach(promptType: 'roast' | 'projection', customPrompt?: string) {
    if (loading || requestInFlight.current) return
    const prompt = customPrompt?.trim() || (promptType === 'roast' ? 'Analyze my spending and give me one practical next step.' : 'Project my finances based on my current activity.')
    if (!quotaReady) {
      if (quotaError) {
        syncQuota()
        showToast('Unable to load your AI credit balance. Retrying…')
      } else {
        showToast('Loading your AI credit balance…')
      }
      return
    }
    if (!canAsk) { setShowQuotaGate(true); return }
    requestInFlight.current = true
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: prompt }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setLoading(true)
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: nextMessages.map(({ role, content }) => ({ role, content })), personality, language: language ?? 'English' }) })
      const result = await response.json()
      if (!response.ok) {
        if (response.status === 402) {
          syncQuota(result.quota)
          setShowQuotaGate(true)
        } else if (response.status === 429) {
          syncQuota()
        }
        throw new Error(result.error ?? 'AI service unavailable. Please try again.')
      }
      syncQuota(result.quota)
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: result.text ?? 'No response returned.' }])
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'AI service unavailable. Please try again.'
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: errorMessage }])
      showToast(errorMessage)
    } finally { requestInFlight.current = false; setLoading(false) }
  }
  function exportData(format: 'csv' | 'json') { const csvCell = (value: unknown) => { const text = String(value ?? ''); const safe = /^[=+\-@]/.test(text) ? `'${text}` : text; return `"${safe.replaceAll('"', '""')}"` }; const content = format === 'json' ? JSON.stringify(filtered, null, 2) : [ ['type', 'amount', 'category', 'date', 'recurring', 'currency'], ...filtered.map((tx) => [tx.type, tx.amount, tx.category, tx.transactionDate, tx.recurring, tx.currency])].map((row) => row.map(csvCell).join(',')).join('\n'); const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/csv' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `finwise-transactions.${format}`; anchor.click(); URL.revokeObjectURL(url) }

  const tabOrder = ['overview', 'coach', 'history', 'profile'] as const
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    const touch = event.touches[0]
    swipeStart.current = { x: touch.clientX, y: touch.clientY }
  }
  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = swipeStart.current
    swipeStart.current = null
    if (!start || (event.target as HTMLElement).closest('input, textarea, select')) return
    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    if (Math.abs(deltaX) < 60 || Math.abs(deltaX) < Math.abs(deltaY) * 1.5) return
    const nextIndex = tabOrder.indexOf(activeTab) + (deltaX < 0 ? 1 : -1)
    if (nextIndex >= 0 && nextIndex < tabOrder.length) setActiveTab(tabOrder[nextIndex])
  }

  return <div className="min-h-screen bg-[#F2F4F8] text-[#111B2E]"><FeedbackLayer /><TokenQuotaGate open={showQuotaGate} onClose={() => setShowQuotaGate(false)} tokens={quotaReady ? quota.userTokens : null} language={language ?? 'English'} /><main onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} className="relative mx-auto min-h-[100dvh] max-w-[1380px] px-4 pb-28 pt-5 sm:px-8 lg:px-12 lg:py-12">
    <header className="mb-5 flex items-center justify-between gap-2"><div><p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#2A4BDB]">Finwise AI</p><p className="mt-1 text-xs text-[#636E88]">Your money, clearer.</p></div><div className="flex items-center gap-2"><NotificationCenter /><button onClick={() => { setForm((current) => ({ ...current, currency: profile.currency })); setShowAdd(true) }} className="flex items-center justify-center gap-2 rounded-xl bg-[#FF7A59] px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/20 hover:bg-[#FF8E71]"><Plus className="size-4" />{text.quickAdd}</button></div></header>
    {activeTab === 'overview' && <DashboardOverview isLoading={isLoading && localTransactions.length === 0} language={language ?? 'English'} currency={profile.currency} netBalance={netBalance} monthlyIncome={income} monthlyExpenses={expenses} projectedSavings={projected} weeks={weeklyData} categories={dashboardCategories} recent={recentTransactions} formatMoney={formatMoney} onAdd={() => { setForm((current) => ({ ...current, currency: profile.currency, type: 'expense', category: EXPENSE_CATEGORIES[0].id })); setShowAdd(true) }} onCoach={() => setActiveTab('coach')} />}
    {activeTab === 'coach' && <section className="fixed inset-0 z-20 flex h-[100dvh] flex-col overflow-hidden bg-[#F2F4F8] px-3 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-8"><header className="mx-auto flex w-full max-w-4xl items-center justify-between border-b border-[#DCE3F0] pb-4"><div className="min-w-0 pr-2"><p className="text-xs font-semibold text-[#111B2E]">{personality} mode</p><p className="mt-1 truncate text-[10px] text-[#636E88]">{personalityHint}</p></div><div className="flex items-center gap-2"><button type="button" onClick={() => { if (loading) return; if (messages.length && !window.confirm(chatActions.confirmNewChat)) return; setMessages([]); setCoachPrompt('') }} disabled={loading} aria-label={chatActions.newChat} title={chatActions.newChat} className="flex shrink-0 items-center gap-1 rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] px-2 py-2 text-[10px] font-medium text-[#2E3A55] transition hover:border-[#2A4BDB]/40 disabled:opacity-50"><Plus className="size-3.5" /><span className="hidden sm:inline">{chatActions.newChat}</span><span className="sm:hidden">{language === 'Türkçe' ? 'Yeni' : 'New'}</span></button><div className="flex items-center gap-1 rounded-xl border border-[#D3DCEB] bg-[#E2E8F3] p-1">{(['Normal', 'Serious', 'Coach', 'Joking'] as Personality[]).map((mode) => <button key={mode} type="button" onClick={() => setPersonality(mode)} aria-pressed={personality === mode} className={cn('rounded-lg px-2 py-1 text-[10px] transition', personality === mode ? 'bg-[#FF7A59] text-slate-950' : 'text-[#4B5670] hover:text-[#111B2E]')}>{mode}</button>)}</div></div></header><div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-end overflow-hidden"><div className="mobile-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain py-5 sm:py-8"><div className="mx-auto mt-8 max-w-2xl">{messages.length === 0 && !loading && <><div className="rounded-2xl border border-[#DCE3F0] bg-[#E2E8F3] p-5 text-sm leading-7 text-[#4B5670]">{text.chatEmpty}</div><div className="mt-6 space-y-3">{(language === 'Türkçe' ? ['Bu ay bu harcamayı yapmalı mıyım?', 'Bütçemi nasıl düzenleyebilirim?', 'Acil durum birikimim ne kadar olmalı?'] : ['Can I afford this purchase?', 'How can I improve my budget?', 'How much should I keep in emergency savings?']).map((prompt) => <button key={prompt} onClick={() => { askCoach('roast', prompt); }} disabled={loading || !canAsk} className="w-full rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] px-3 py-2.5 text-left text-xs text-[#2E3A55] transition hover:border-[#2A4BDB]/40 hover:bg-[#F4F6FB] hover:text-[#111B2E] disabled:opacity-50">{prompt}</button>)}</div></> } {messages.map((message) => <div key={message.id} className={cn('mb-4 flex', message.role === 'user' ? 'justify-end' : 'justify-start')}><div className={cn('max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm', message.role === 'user' ? 'rounded-br-md bg-[#FF7A59] text-slate-950' : 'rounded-bl-md border border-[#DCE3F0] bg-[#F4F6FB] text-[#111B2E]')}><p className="mb-1 text-[10px] font-semibold uppercase tracking-[.16em] opacity-60">{message.role === 'user' ? 'You' : 'Finwise AI'}</p><p className="whitespace-pre-wrap">{String(String(message.content))}</p></div></div>)}{loading && <div className="flex justify-start"><div className="rounded-2xl border border-[#DCE3F0] bg-[#E2E8F3] px-4 py-3 text-sm text-[#4B5670]">Thinking...</div></div>}</div></div><div className="mx-auto w-full max-w-2xl pb-4"><div className="flex items-end gap-2 rounded-2xl border border-[#D3DCEB] bg-[#F4F6FB] p-2 shadow-2xl"><input value={coachPrompt} onChange={(event) => setCoachPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); if (coachPrompt.trim()) { askCoach('roast', coachPrompt); setCoachPrompt('') } } }} placeholder={language === 'Türkçe' ? 'Finans koçuna bir şey sor...' : 'Message your AI coach...'} aria-label="Message your AI coach" className="min-h-11 min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-[#111B2E] outline-none placeholder:text-[#6F7A93]" /><button type="button" onClick={() => { if (coachPrompt.trim()) { askCoach('roast', coachPrompt); setCoachPrompt('') } }} disabled={loading || !canAsk || !coachPrompt.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#FF7A59] text-sm font-bold text-slate-950 disabled:opacity-40" aria-label="Send message">↑</button></div></div><div className="hidden"><div className="grid gap-2 sm:grid-cols-3">{(['Normal', 'Serious', 'Joking'] as Personality[]).map((item) => <button key={item} onClick={() => setPersonality(item)} className={cn('rounded-xl border p-3 text-left', personality === item ? 'border-[#2A4BDB]/40 bg-[#FF7A59]/10' : 'border-[#DCE3F0] bg-[#F4F6FB]')}><span className="text-sm font-medium">{item}</span><p className="mt-1 text-[11px] text-[#636E88]">{item === 'Joking' ? 'Light humor, mild slang' : item === 'Serious' ? 'Clear and strategic' : 'Balanced and supportive'}</p></button>)}</div><div className="mt-3 flex items-center justify-between rounded-xl border border-[#DCE3F0] bg-[#F4F6FB] px-3 py-2"><span className="text-xs text-[#4B5670]">Language</span><select value={language ?? ''} onChange={(event) => saveProfile({ ...profile, language: event.target.value as (typeof LANGUAGES)[number] })} className="rounded-lg border border-[#D3DCEB] bg-[#ffffff] px-3 py-2 text-xs text-[#2E3A55]"><option>English</option><option>Türkçe</option></select></div><div className="mt-4 rounded-xl border border-[#2A4BDB]/15 bg-[#FF7A59]/[.06] p-4 text-sm leading-6 text-[#2E3A55]"><Bot className="mb-2 size-4 text-[#2A4BDB]" />{loading ? 'Thinking through your spending...' : 'Ready when you are.'}</div><div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#DCE3F0] bg-[#F4F6FB] px-3 py-2"><div><p className="text-xs font-medium text-[#2E3A55]">AI token balance</p><p className="text-[11px] text-[#636E88]">{quota.userTokens} tokens · {quota.totalQuestionsAsked} questions asked</p></div><button onClick={() => setShowQuotaGate(true)} className="text-[11px] font-semibold text-[#2A4BDB] hover:text-[#2A4BDB]">Get more tokens</button></div><div className="mt-4 rounded-xl border border-[#2A4BDB]/15 bg-[#FF7A59]/[.05] px-3 py-2.5" role="status" aria-live="polite"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-medium text-[#111B2E]">Remaining AI quota</p><p className="mt-1 text-[11px] text-[#636E88]">{quota.userTokens} tokens available</p></div></div><div className="mt-4 flex flex-wrap gap-2">
<form onSubmit={(event) => { event.preventDefault(); if (loading || !coachPrompt.trim()) return; askCoach('roast', coachPrompt); setCoachPrompt('') }} className="mt-4 flex items-end gap-2"><input value={coachPrompt} disabled={loading} onKeyDown={(event) => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault() }} onChange={(event) => setCoachPrompt(event.target.value)} placeholder={text.chatPlaceholder} aria-label={text.chatPlaceholder} className="min-w-0 flex-1 rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] px-3 py-2.5 text-sm text-[#111B2E] outline-none placeholder:text-[#6F7A93] focus:border-[#2A4BDB]/40 disabled:opacity-60" /><button type="submit" aria-label={text.send} disabled={loading || !canAsk || !coachPrompt.trim()} className="rounded-lg bg-[#FF7A59] px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50">{text.send}</button></form><button type="button" onClick={() => askCoach('roast')} disabled={loading || !canAsk} className="mt-3 rounded-lg bg-[#FF7A59] px-3 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50">{chatActions.roast}</button>
</div></div></div></div></section>}
    {activeTab === 'history' && <section className="fixed inset-0 z-20 flex h-[100dvh] flex-col overflow-hidden bg-[#F2F4F8] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8 lg:px-12"><div className="mx-auto flex w-full max-w-4xl min-h-0 flex-1 flex-col"><header><h2 className="text-lg font-semibold text-[#111B2E]">{text.historyTitle}</h2><p className="mt-1 text-xs text-[#636E88]">{text.historySub}</p></header><div className="mt-5 flex flex-wrap items-center gap-2"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#D3DCEB] bg-[#ffffff] px-3"><Search className="size-3.5 shrink-0 text-[#636E88]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text.search} aria-label={text.search} className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-[#111B2E] outline-none placeholder:text-[#6F7A93]" /></label><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label={text.historyTitle} className="rounded-lg border border-[#D3DCEB] bg-[#ffffff] px-3 py-2.5 text-xs text-[#2E3A55]"><option>All</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><button type="button" onClick={() => exportData('csv')} className="flex items-center gap-1 rounded-lg border border-[#D3DCEB] bg-[#ffffff] px-3 py-2.5 text-xs text-[#2E3A55] hover:border-[#2A4BDB]/40"><Download className="size-3" />CSV</button></div><ul className="mobile-scroll mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain">{filtered.length ? filtered.map((tx) => <li key={tx.id ?? `${tx.category}-${tx.transactionDate}`} className="flex items-center justify-between gap-3 border-b border-[#DCE3F0] py-3.5"><div className="min-w-0"><p className="truncate text-sm text-[#2E3A55]">{tx.notes || `${tx.category} transaction`}{tx.recurring && <span className="ml-2 rounded bg-[#FF7A59]/10 px-1.5 py-0.5 text-[10px] text-[#2A4BDB]">Recurring</span>}</p><p className="mt-0.5 text-xs text-[#636E88]">{tx.category} · {tx.transactionDate}</p></div><p className={cn('shrink-0 text-sm font-semibold tabular-nums', tx.type === 'income' ? 'text-[#2A4BDB]' : 'text-[#111B2E]')}>{tx.type === 'income' ? '+' : '-'}${Number(tx.amount).toFixed(2)} {tx.currency}</p></li>) : <li className="py-12 text-center text-sm text-[#6F7A93]">No transactions yet. Add your first entry to activate the engine.</li>}</ul></div></section>}
    {activeTab === 'profile' && <ProfilePanel key={profile.language ?? 'none'} profile={profile} onSave={saveProfile} tokens={quotaReady ? quota.userTokens : null} onGetTokens={() => setShowQuotaGate(true)} />}
    {profileReady && !profile.onboarded && <OnboardingFlow profile={profile} onSave={saveProfile} />}
      <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center justify-around rounded-2xl border border-[#D3DCEB] bg-[#ffffff]/95 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl" aria-label="Main navigation">{([{ id: 'overview', label: labels.today, icon: CalendarDays }, { id: 'coach', label: labels.coach, icon: Bot }, { id: 'history', label: labels.history, icon: BarChart3 }, { id: 'profile', label: labels.profile, icon: UserRound }] as const).map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setActiveTab(id)} className={cn('flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-medium transition', activeTab === id ? 'bg-[#FF7A59]/15 text-[#2A4BDB]' : 'text-[#636E88] hover:text-[#111B2E]')} aria-current={activeTab === id ? 'page' : undefined}><Icon className="size-4" />{label}</button>)}</nav>
  {showAdd && <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"><form onSubmit={addTransaction} className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#D3DCEB] bg-[#ffffff] p-6 shadow-2xl"><div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold">{text.quickTitle}</h2><p className="mt-1 text-xs text-[#636E88]">{text.quickSub}</p></div><button type="button" onClick={() => setShowAdd(false)} aria-label={language === 'Türkçe' ? 'Kapat' : 'Close'} className="flex size-10 items-center justify-center rounded-xl border border-[#D3DCEB] bg-[#F4F6FB] text-[#4B5670] transition hover:border-[#2A4BDB]/40 hover:text-[#2A4BDB]"><X className="size-5" /></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs text-[#4B5670]">{text.type}<select value={form.type} onChange={(event) => { const nextType = event.target.value; setForm({ ...form, type: nextType, category: (nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0].id }) }} className="mt-2 w-full rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] p-3 text-sm text-[#111B2E]"><option value="expense">Expense</option><option value="income">Income</option></select></label><label className="text-xs text-[#4B5670]">{text.amount}<input required min="0.01" step="0.01" type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className="mt-2 w-full rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] p-3 text-sm text-[#111B2E]" /></label><CategoryPicker type={form.type as 'income' | 'expense'} value={form.category} language={language} label={text.category} onChange={(category) => setForm({ ...form, category })} /><label className="text-xs text-[#4B5670]">{text.date}<input required type="date" value={form.transactionDate} onChange={(event) => setForm({ ...form, transactionDate: event.target.value })} className="mt-2 w-full rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] p-3 text-sm text-[#111B2E]" /></label><label className="text-xs text-[#4B5670]">{text.currency}<select value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} className="mt-2 w-full rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] p-3 text-sm text-[#111B2E]">{CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}</select></label><label className="flex items-end gap-2 pb-3 text-xs text-[#4B5670]"><input type="checkbox" checked={form.recurring} onChange={(event) => setForm({ ...form, recurring: event.target.checked })} />Recurring monthly</label></div><label className="mt-4 block text-xs text-[#4B5670]">Notes<input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="What was this for?" className="mt-2 w-full rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] p-3 text-sm text-[#111B2E] placeholder:text-[#6F7A93]" /></label><button className="mt-5 w-full rounded-xl bg-[#FF7A59] py-3 text-sm font-semibold text-slate-950">Save transaction</button></form></div>}
  </main></div>
}
