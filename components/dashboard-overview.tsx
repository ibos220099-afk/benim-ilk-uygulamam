'use client'

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownLeft, ArrowUpRight, Bot, CircleHelp, Plus, Sparkles, Wallet } from 'lucide-react'

type DashboardTransaction = { id?: string; type: 'income' | 'expense'; amount: string | number; category: string; categoryName: string; transactionDate: string; currency: string; notes?: string | null }
type WeekDatum = { name: string; income: number; expense: number }
type CategoryDatum = { name: string; label: string; value: number }
type Props = {
  isLoading?: boolean
  language?: string
  currency: string
  netBalance: number
  monthlyIncome: number
  monthlyExpenses: number
  projectedSavings: number
  weeks: WeekDatum[]
  categories: CategoryDatum[]
  recent: DashboardTransaction[]
  formatMoney: (amount: number) => string
  onAdd: () => void
  onCoach: () => void
}

const chartColors = ['#2A4BDB', '#FF7A59', '#F5B841', '#E0457B', '#7CA8F5', '#3FB68B']

export function DashboardOverview({ isLoading = false, language, currency, netBalance, monthlyIncome, monthlyExpenses, projectedSavings, weeks, categories, recent, formatMoney, onAdd, onCoach }: Props) {
  const tr = language === 'Türkçe'
  const transactionCount = recent.length
  const copy = tr ? {
    eyebrow: 'AYLIK PARA ÖZETİN', headline: transactionCount ? 'Paranın nereye gittiği artık daha net.' : 'Finansal görünümünü ilk kayıtla başlat.',
    intro: transactionCount ? 'Gerçek hareketlerine göre bu ayın özeti ve sonraki adımın.' : 'Bir gelir veya harcama ekle; nakit akışını, harcama dağılımını ve koç önerilerini burada gör.',
    add: 'İlk işlemi ekle', askCoach: 'Koça danış', net: 'Toplam bakiye', netDetail: 'Kaydedilen tüm hareketler', spend: 'Bu ay harcama', income: 'Bu ay gelir', savings: 'Tahmini birikim', savingsDetail: 'Mevcut tempoya göre',
    flow: 'Haftalık nakit akışı', flowSub: 'Sadece kaydedilmiş bu ay işlemleri', flowEmpty: 'Gelir ve giderler haftalara göre burada görünür.', mix: 'Harcama dağılımı', mixSub: 'Bu ay kategorilere göre', emptyMix: 'Harcama eklediğinde kategoriler burada görünür.', recent: 'Son hareketler', recentSub: 'En son kaydedilen 4 işlem', recentEmpty: 'Son kayıtların tarih sırasıyla burada listelenir.', insight: 'Akıllı özet', insightEmpty: 'İlk işlemini eklediğinde kişisel bir içgörü burada görünecek.', noTransactions: 'Bu ay henüz hareket yok', noActivity: 'Henüz işlem yok', firstInsight: 'Başlamak için küçük bir adım', stepOne: 'Bir geliri veya harcamayı kaydet', stepTwo: 'Haftalık akışını ve kategorilerini gör', stepThree: 'Koçla sonraki adımını planla', topCategory: 'En yüksek harcama kategorin', share: 'Aylık harcamalarının', incomeShare: 'kaydedilen gelirine oranı', noIncome: 'Gelir eklediğinde harcama oranını hesaplayabiliriz.', ask: 'Bir sonraki finansal kararını konuş',
  } : {
    eyebrow: 'YOUR MONTHLY MONEY SNAPSHOT', headline: transactionCount ? 'A clearer picture of where your money goes.' : 'Start your financial picture with one entry.',
    intro: transactionCount ? 'This month at a glance, based on your actual activity.' : 'Add an income or expense to see cash flow, spending mix, and guidance based on your own activity.',
    add: 'Add your first transaction', askCoach: 'Ask your coach', net: 'Net balance', netDetail: 'All recorded activity', spend: 'Spent this month', income: 'Income this month', savings: 'Projected savings', savingsDetail: 'At your current pace',
    flow: 'Weekly cash flow', flowSub: 'Recorded transactions this month', flowEmpty: 'Income and spending will appear here by week.', mix: 'Spending mix', mixSub: 'This month by category', emptyMix: 'Your categories will appear after you add an expense.', recent: 'Recent activity', recentSub: 'Your latest 4 transactions', recentEmpty: 'Your latest entries will appear here in date order.', insight: 'Smart snapshot', insightEmpty: 'Your first personal insight will appear after you add an activity.', noTransactions: 'No activity recorded this month', noActivity: 'No transactions yet', firstInsight: 'A simple first step', stepOne: 'Record income or an expense', stepTwo: 'See weekly cash flow and categories', stepThree: 'Plan your next move with your coach', topCategory: 'Your top spending category', share: 'Of your monthly spending', incomeShare: 'of recorded income', noIncome: 'Add income to see spending as a share of your earnings.', ask: 'Talk through your next money decision',
  }
  const topCategory = categories[0]
  const incomeShare = monthlyIncome > 0 ? Math.min(100, Math.round((monthlyExpenses / monthlyIncome) * 100)) : 0

  if (isLoading) {
    return <div aria-label="Loading financial overview" aria-busy="true" className="space-y-4">
      <div className="skeleton-shimmer h-56 rounded-[1.75rem] border border-[#D3DCEB] sm:h-64" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="skeleton-shimmer h-28 rounded-2xl border border-[#D3DCEB]" />)}</div>
      <div className="grid gap-4 xl:grid-cols-2">{Array.from({ length: 2 }, (_, index) => <div key={index} className="skeleton-shimmer h-72 rounded-2xl border border-[#D3DCEB]" />)}</div>
      <span className="sr-only">Loading your latest transactions and summaries</span>
    </div>
  }

  return <div className="space-y-5 finwise-enter">
    <section className="grid gap-4 xl:grid-cols-[1.35fr_.65fr]">
      <div className="rounded-[1.75rem] border border-[#D3DCEB] bg-gradient-to-br from-[#ffffff] via-[#F2F4F8] to-[#E6EBF4] p-5 shadow-[0_18px_50px_rgba(48,52,38,.08)] sm:p-8">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.22em] text-[#2A4BDB]"><Sparkles className="size-4" />{copy.eyebrow}</div>
        <h1 className="mt-4 max-w-2xl text-2xl font-semibold leading-tight text-[#111B2E] sm:text-3xl">{copy.headline}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#111B2E]">{copy.intro}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={onAdd} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#2A4BDB] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F3BB8]"><Plus className="size-4" />{copy.add}</button>
          <button onClick={onCoach} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#DCE3F0] bg-[#F4F6FB] px-4 py-2.5 text-sm font-medium text-[#111B2E] transition hover:bg-[#E6EBF4]"><Bot className="size-4 text-[#2A4BDB]" />{copy.askCoach}</button>
        </div>
      </div>
      <div className="rounded-3xl border border-[#D3DCEB] bg-[#111B2E] p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-medium text-[#636E88]"><Wallet className="size-4 text-[#FF7A59]" />{topCategory ? copy.topCategory : copy.firstInsight}</div>
        {topCategory ? <div className="mt-5"><div className="flex items-end justify-between gap-3"><p className="text-xl font-semibold text-white">{topCategory.label}</p><p className="text-sm font-semibold text-[#FF7A59]">{formatMoney(topCategory.value)}</p></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-[#E6EBF4]"><div className="h-full rounded-full bg-[#2A4BDB]" style={{ width: `${Math.max(5, (topCategory.value / Math.max(monthlyExpenses, 1)) * 100)}%` }} /></div><p className="mt-2 text-xs text-[#636E88]">{copy.share} · {Math.round((topCategory.value / Math.max(monthlyExpenses, 1)) * 100)}%</p></div> : <div className="mt-4 space-y-3">{[copy.stepOne, copy.stepTwo, copy.stepThree].map((step, index) => <div key={step} className="flex items-center gap-3 rounded-xl border border-[#DCE3F0] bg-[#F4F6FB] p-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#2A4BDB]/10 text-[10px] font-bold text-[#FF7A59]">0{index + 1}</span><p className="text-xs leading-5 text-[#111B2E]">{step}</p></div>)}</div>}
      </div>
    </section>

    <section className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
      <Metric icon={Wallet} label={copy.net} value={formatMoney(netBalance)} detail={copy.netDetail} />
      <Metric icon={ArrowUpRight} label={copy.spend} value={formatMoney(monthlyExpenses)} detail={currency} accent="violet" />
      <Metric icon={ArrowDownLeft} label={copy.income} value={formatMoney(monthlyIncome)} detail={currency} />
      <Metric icon={Sparkles} label={copy.savings} value={formatMoney(projectedSavings)} detail={copy.savingsDetail} accent="orange" />
    </section>

    <section className="grid gap-4 xl:grid-cols-[1.25fr_.75fr]">
      <Panel title={copy.flow} subtitle={copy.flowSub}>
        {weeks.some((week) => week.income > 0 || week.expense > 0) ? <div className="h-56 sm:h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={weeks} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}><CartesianGrid stroke="#ffffff10" vertical={false} /><XAxis dataKey="name" stroke="#64748b" fontSize={11} axisLine={false} tickLine={false} /><YAxis stroke="#64748b" fontSize={10} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => formatMoney(Number(value))} contentStyle={{ background: '#111927', border: '1px solid #ffffff14', borderRadius: 12 }} /><Bar dataKey="income" name={copy.income} fill="#2A4BDB" radius={[5, 5, 0, 0]} /><Bar dataKey="expense" name={copy.spend} fill="#FF7A59" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState icon={CircleHelp} title={copy.noTransactions} description={copy.flowEmpty} />}
      </Panel>
      <Panel title={copy.mix} subtitle={copy.mixSub}>
        {categories.length ? <div className="grid items-center gap-3 sm:grid-cols-[150px_1fr]"><div className="h-40"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="value" nameKey="label" innerRadius={42} outerRadius={63} paddingAngle={3}>{categories.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip formatter={(value) => formatMoney(Number(value))} contentStyle={{ background: '#111927', border: '1px solid #ffffff14', borderRadius: 12 }} /></PieChart></ResponsiveContainer></div><div className="space-y-2">{categories.slice(0, 5).map((item, index) => <div key={item.name} className="flex items-center justify-between gap-2 text-xs"><span className="flex min-w-0 items-center gap-2 truncate text-[#636E88]"><span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />{item.label}</span><span className="shrink-0 font-medium text-[#111B2E]">{formatMoney(item.value)}</span></div>)}</div></div> : <EmptyState icon={CircleHelp} title={copy.mix} description={copy.emptyMix} />}
      </Panel>
    </section>

    <section className="grid gap-4 xl:grid-cols-2">
      <Panel title={copy.recent} subtitle={copy.recentSub}>
        {recent.length ? <div className="divide-y divide-white/[.06]">{recent.map((item) => <div key={item.id ?? `${item.category}-${item.transactionDate}-${item.amount}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><div className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${item.type === 'income' ? 'bg-[#2A4BDB]/10 text-[#2A4BDB]' : 'bg-[#FF7A59]/15 text-[#C2472A]'}`}><span className="text-sm font-semibold">{item.type === 'income' ? '+' : '−'}</span></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-[#111B2E]">{item.notes?.trim() || item.categoryName}</p><p className="mt-1 text-[11px] text-[#636E88]">{item.categoryName} · {formatDate(item.transactionDate, language)}</p></div><p className={`shrink-0 text-sm font-semibold ${item.type === 'income' ? 'text-[#2A4BDB]' : 'text-[#111B2E]'}`}>{item.type === 'income' ? '+' : '−'}{formatMoney(Number(item.amount))}</p></div>)}</div> : <EmptyState icon={ArrowUpRight} title={copy.noActivity} description={copy.recentEmpty} />}
      </Panel>
      <div className="rounded-2xl border border-[#2A4BDB]/40/10 bg-gradient-to-br from-[#F2F4F8] to-[#ffffff] p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#C2472A]">{copy.insight}</p>
        <h2 className="mt-3 text-lg font-semibold text-[#111B2E]">{topCategory ? `${copy.topCategory}: ${topCategory.label}` : copy.firstInsight}</h2>
        <p className="mt-2 text-sm leading-6 text-[#636E88]">{topCategory ? `${formatMoney(topCategory.value)} · ${Math.round((topCategory.value / Math.max(monthlyExpenses, 1)) * 100)}% ${copy.share.toLowerCase()}.` : copy.insightEmpty}</p>
        {monthlyIncome > 0 ? <div className="mt-5"><div className="flex justify-between text-xs text-[#636E88]"><span>{copy.incomeShare}</span><span>{incomeShare}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E6EBF4]"><div className="h-full rounded-full bg-[#2A4BDB]" style={{ width: `${incomeShare}%` }} /></div></div> : <p className="mt-4 text-xs text-[#636E88]">{copy.noIncome}</p>}
        <button onClick={onCoach} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#D3DCEB]/15 bg-[#F4F6FB] px-3 py-2 text-sm font-medium text-[#111B2E] hover:bg-[#E6EBF4]"><Bot className="size-4 text-[#C2472A]" />{copy.ask}</button>
      </div>
    </section>
  </div>
}

function Metric({ icon: Icon, label, value, detail, accent = 'teal' }: { icon: typeof Wallet; label: string; value: string; detail: string; accent?: 'teal' | 'violet' | 'orange' }) {
  return <div className="rounded-2xl border border-[#D3DCEB] bg-[#ffffff] p-3.5 sm:p-5"><div className="flex items-center justify-between gap-2"><p className="text-xs text-[#636E88] sm:text-sm">{label}</p><Icon className={`size-4 ${accent === 'violet' ? 'text-[#C2472A]' : accent === 'orange' ? 'text-orange-300' : 'text-[#2A4BDB]'}`} /></div><p className="mt-2 truncate text-lg font-semibold sm:mt-3 sm:text-2xl" title={value}>{value}</p><p className="mt-1 text-[11px] text-[#636E88] sm:mt-2 sm:text-xs">{detail}</p></div>
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-[#D3DCEB] bg-[#ffffff] p-4 sm:p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#111B2E] sm:text-base">{title}</h2><p className="mt-1 text-xs text-[#636E88]">{subtitle}</p></div>{children}</section>
}

function EmptyState({ icon: Icon, title, description }: { icon: typeof CircleHelp; title: string; description: string }) {
  return <div className="flex min-h-48 flex-col items-start justify-center rounded-xl border border-dashed border-[#DCE3F0] bg-white/[.015] p-4 sm:p-5"><div className="flex size-9 items-center justify-center rounded-xl bg-[#2A4BDB]/10 text-[#2A4BDB]"><Icon className="size-4" /></div><p className="mt-3 text-sm font-medium text-[#111B2E]">{title}</p><p className="mt-1 max-w-sm text-xs leading-5 text-[#636E88]">{description}</p></div>
}

function formatDate(value: string, language?: string) {
  const date = new Date(`${value}T00:00:00`)
  return new Intl.DateTimeFormat(language === 'Türkçe' ? 'tr-TR' : undefined, { day: 'numeric', month: 'short' }).format(date)
}
