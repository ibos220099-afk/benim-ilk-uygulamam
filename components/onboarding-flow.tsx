'use client'

import { useState, type FormEvent } from 'react'
import { CURRENCIES, LANGUAGES, cn, type Language, type Profile } from '@/lib/shared'

type OnboardingFlowProps = {
  profile: Profile
  onSave: (next: Profile) => void
}

type Draft = Pick<Profile, 'name' | 'currency' | 'monthlySalary' | 'payday'>

const STEP_COUNT = 4
const fieldClass =
  'mt-2 w-full rounded-xl border border-[#D3DCEB] bg-[#F5F7FB] px-4 py-3 text-base text-[#111B2E] outline-none placeholder:text-[#6F7A93] focus:border-[#2A4BDB]'

const copy = {
  English: {
    dialogLabel: 'Set up Finwise',
    titles: ['Which language should we use?', 'What should we call you?', 'Which currency do you track in?', 'What comes in each month?'],
    hints: [
      'Your coach and every screen will use this language.',
      'Your coach uses your name in its answers. Optional.',
      'Amounts, charts, and savings projections use this currency.',
      'Your income lets the coach project savings. Both fields are optional.',
    ],
    nameLabel: 'Name',
    namePlaceholder: 'Your first name',
    currencyLabel: 'Currency',
    incomeLabel: 'Monthly income',
    paydayLabel: 'Payday (day of month)',
    paydayPlaceholder: '1 to 31',
    back: 'Back',
    skip: 'Skip',
    next: 'Continue',
    finish: 'Start using Finwise',
  },
  Türkçe: {
    dialogLabel: 'Finwise kurulumu',
    titles: ['Hangi dili kullanalım?', 'Sana nasıl hitap edelim?', 'Hangi para biriminde takip edeceksin?', 'Her ay ne kadar geliyor?'],
    hints: [
      'Koçun ve tüm ekranlar bu dili kullanır.',
      'Koçun cevaplarında adını kullanır. İsteğe bağlı.',
      'Tutarlar, grafikler ve birikim tahminleri bu para birimiyle hesaplanır.',
      'Gelirin, koçun birikimini tahmin etmesini sağlar. İki alan da isteğe bağlı.',
    ],
    nameLabel: 'Ad',
    namePlaceholder: 'Adın',
    currencyLabel: 'Para birimi',
    incomeLabel: 'Aylık gelir',
    paydayLabel: 'Maaş günü (ayın günü)',
    paydayPlaceholder: '1 ile 31',
    back: 'Geri',
    skip: 'Atla',
    next: 'Devam',
    finish: 'Finwise’i kullanmaya başla',
  },
} as const

export function OnboardingFlow({ profile, onSave }: OnboardingFlowProps) {
  const [step, setStep] = useState(profile.language ? 1 : 0)
  const [draft, setDraft] = useState<Draft>({
    name: profile.name,
    currency: profile.currency,
    monthlySalary: profile.monthlySalary,
    payday: profile.payday,
  })
  const t = copy[profile.language === 'Türkçe' ? 'Türkçe' : 'English']
  const isLastStep = step === STEP_COUNT - 1

  function chooseLanguage(language: Language) {
    onSave({ ...profile, language })
    setStep(1)
  }

  function updateDraft<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function advance() {
    if (isLastStep) {
      onSave({ ...profile, ...draft, onboarded: true })
      return
    }
    setStep(step + 1)
  }

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    advance()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#111B2E]/40 p-3 backdrop-blur-sm sm:items-center sm:p-5">
      <section role="dialog" aria-modal="true" aria-labelledby="onboarding-title" className="w-full max-w-md rounded-3xl border border-[#D3DCEB] bg-white p-6 shadow-2xl shadow-[#111B2E]/20">
        <div role="progressbar" aria-label={t.dialogLabel} aria-valuemin={1} aria-valuemax={STEP_COUNT} aria-valuenow={step + 1} className="flex gap-1.5">
          {Array.from({ length: STEP_COUNT }, (_, index) => (
            <span key={index} className={cn('h-1.5 flex-1 rounded-full transition-colors', index <= step ? 'bg-[#2A4BDB]' : 'bg-[#DCE3F0]')} />
          ))}
        </div>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[.2em] text-[#2A4BDB]">{t.dialogLabel}</p>
        <h2 id="onboarding-title" className="mt-2 text-2xl font-semibold leading-tight text-[#111B2E]">{t.titles[step]}</h2>
        <p className="mt-2 text-sm leading-6 text-[#4B5670]">{t.hints[step]}</p>

        {step === 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-2">
            {LANGUAGES.map((language) => (
              <button key={language} type="button" onClick={() => chooseLanguage(language)} className="rounded-2xl border border-[#D3DCEB] bg-[#F5F7FB] px-4 py-3 text-left text-sm font-medium text-[#111B2E] transition hover:border-[#2A4BDB] hover:bg-[#E7EEFD]">
                {language}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={handleContinue} className="mt-6 space-y-5">
            {step === 1 && (
              <label className="block text-sm font-medium text-[#2E3A55]">
                {t.nameLabel}
                <input value={draft.name} onChange={(event) => updateDraft('name', event.target.value)} placeholder={t.namePlaceholder} autoComplete="given-name" maxLength={60} className={fieldClass} />
              </label>
            )}
            {step === 2 && (
              <label className="block text-sm font-medium text-[#2E3A55]">
                {t.currencyLabel}
                <select value={draft.currency} onChange={(event) => updateDraft('currency', event.target.value)} className={fieldClass}>
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>{currency}</option>
                  ))}
                </select>
              </label>
            )}
            {step === 3 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-[#2E3A55]">
                  {t.incomeLabel}
                  <input type="number" inputMode="decimal" min="0" step="0.01" value={draft.monthlySalary} onChange={(event) => updateDraft('monthlySalary', event.target.value)} placeholder="0.00" className={fieldClass} />
                </label>
                <label className="block text-sm font-medium text-[#2E3A55]">
                  {t.paydayLabel}
                  <input type="number" inputMode="numeric" min="1" max="31" step="1" value={draft.payday} onChange={(event) => updateDraft('payday', event.target.value)} placeholder={t.paydayPlaceholder} className={fieldClass} />
                </label>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              {step > 0 ? (
                <button type="button" onClick={() => setStep(step - 1)} className="rounded-xl px-3 py-3 text-sm font-medium text-[#4B5670] transition hover:text-[#111B2E]">
                  {t.back}
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button type="button" onClick={advance} className="rounded-xl px-3 py-3 text-sm font-medium text-[#4B5670] transition hover:text-[#111B2E]">
                  {t.skip}
                </button>
                <button type="submit" className="rounded-xl bg-[#FF7A59] px-5 py-3 text-sm font-semibold text-[#111B2E] shadow-lg shadow-[#FF7A59]/25 transition hover:bg-[#FF8E71]">
                  {isLastStep ? t.finish : t.next}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
