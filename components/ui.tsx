'use client'

// Shared UI parts: Button, CategoryPicker, FeedbackLayer, NotificationCenter, TokenQuotaGate,
// ProfilePanel and the client hooks (useProfile, useTokenQuota).
import { useCallback, useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { Bell, BellOff, BellRing, Check, LoaderCircle, LockKeyhole, Sparkles, X } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import {
  cn, EXPENSE_CATEGORIES, INCOME_CATEGORIES, categoryLabel,
  CURRENCIES, LANGUAGES, emptyProfile, PROFILE_STORAGE_KEY, type Language, type Profile,
  defaultQuota, MIN_RESPONSE_COST, type QuotaState,
} from '@/lib/shared'

// ===== Button =====


const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a]:hover:bg-primary/80',
        outline:
          'border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default:
          'h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        icon: 'size-8',
        'icon-xs':
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        'icon-sm':
          'size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

// ===== CategoryPicker =====


type CategoryPickerProps = { type: 'income' | 'expense'; value: string; language: string | null; label: string; onChange: (id: string) => void }
const categoryHeadings: Record<string, string> = { English: 'Category', Türkçe: 'Kategori', Español: 'Categoría', Deutsch: 'Kategorie', Français: 'Catégorie', Italiano: 'Categoria', Português: 'Categoria', العربية: 'الفئة', 日本語: 'カテゴリー' }

export function CategoryPicker({ type, value, language, label, onChange }: CategoryPickerProps) {
  const options = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  return (
    <fieldset className="sm:col-span-2">
      <legend className="text-xs text-[#4B5670]">{categoryHeadings[language ?? 'English'] ?? label}</legend>
      <div className="mt-2 flex max-h-44 flex-wrap gap-2 overflow-y-auto rounded-lg border border-[#D3DCEB] bg-[#F4F6FB] p-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={value === option.id}
            className={cn('rounded-lg border px-2.5 py-1.5 text-xs transition', value === option.id ? 'border-[#2A4BDB] bg-[#FF7A59] font-semibold text-slate-950' : 'border-[#D3DCEB] text-[#111B2E] hover:border-[#2A4BDB]/40')}
          >
            {categoryLabel(option.id, language)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

// ===== FeedbackLayer =====


export function FeedbackLayer() {
  const [message, setMessage] = useState<string | null>(null)
  const [celebrate, setCelebrate] = useState(false)

  useEffect(() => {
    const handleToast = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      setMessage(detail)
      window.setTimeout(() => setMessage(null), 3200)
    }
    const handleStreak = () => {
      setCelebrate(true)
      window.setTimeout(() => setCelebrate(false), 1800)
    }
    window.addEventListener('finwise:toast', handleToast)
    window.addEventListener('finwise:streak-milestone', handleStreak)
    window.addEventListener('finwise:reward-milestone', handleStreak)
    return () => {
      window.removeEventListener('finwise:toast', handleToast)
      window.removeEventListener('finwise:streak-milestone', handleStreak)
      window.removeEventListener('finwise:reward-milestone', handleStreak)
    }
  }, [])

  return <>
    {message && <div role="status" className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-[#2A4BDB]/20 bg-[#ffffff] px-4 py-3 text-sm text-[#111B2E] shadow-2xl shadow-black/30"><Check className="size-4 text-[#2A4BDB]" />{message}<button onClick={() => setMessage(null)} aria-label="Dismiss notification"><X className="size-4 text-[#636E88]" /></button></div>}
    {celebrate && <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">{Array.from({ length: 28 }, (_, index) => <Sparkles key={index} className="absolute animate-bounce text-[#2A4BDB]" style={{ left: `${(index * 37) % 100}%`, top: `${(index * 19) % 80}%`, animationDelay: `${index * 35}ms` }} />)}</div>}
  </>
}

export function showToast(message: string) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('finwise:toast', { detail: message }))
}

export function celebrateStreak() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('finwise:streak-milestone'))
}

export function celebrateReward() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event('finwise:reward-milestone'))
  try {
    const audioContext = new AudioContext()
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    oscillator.frequency.value = 660
    gain.gain.setValueAtTime(0.04, audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.18)
    oscillator.connect(gain).connect(audioContext.destination)
    oscillator.start()
    oscillator.stop(audioContext.currentTime + 0.18)
  } catch {
    // Audio can be unavailable or blocked by the browser.
  }
}

// ===== NotificationCenter =====

type AppNotification = { id: string; kind: string; title: string; body: string; readAt: string | null; createdAt: string }
type ReminderStatus = 'checking' | 'unsupported' | 'needs-install' | 'unconfigured' | 'off' | 'enabling' | 'on' | 'denied' | 'failed'

const fetcher = (url: string) => fetch(url).then((response) => response.json())

// ----- native push (Capacitor Android/iOS apps). Web behaviour below is unchanged. -----
const NATIVE_TOKEN_KEY = 'finwise-native-push-token'
const isNativeApp = () => typeof window !== 'undefined' && Capacitor.isNativePlatform()
const nativePlatform = () => Capacitor.getPlatform() === 'ios' ? 'ios' : 'android'
const readNativeToken = () => { try { return localStorage.getItem(NATIVE_TOKEN_KEY) } catch { return null } }
const writeNativeToken = (token: string | null) => { try { token ? localStorage.setItem(NATIVE_TOKEN_KEY, token) : localStorage.removeItem(NATIVE_TOKEN_KEY) } catch { /* storage unavailable */ } }

async function saveNativeToken(token: string) {
  const saved = await fetch('/api/notifications/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ native: true, platform: nativePlatform(), token }),
  })
  if (!saved.ok) throw new Error('Device token could not be saved')
  writeNativeToken(token)
}

// Asks the OS for a device token (FCM token on Android, APNs token on iOS).
async function requestNativeToken(): Promise<string> {
  const { PushNotifications } = await import('@capacitor/push-notifications')
  return new Promise<string>((resolve, reject) => {
    const cleanup: Array<() => void> = []
    const finish = (action: () => void) => { cleanup.forEach((fn) => fn()); clearTimeout(timer); action() }
    const timer = setTimeout(() => finish(() => reject(new Error('Push registration timed out'))), 20_000)
    void PushNotifications.addListener('registration', (token) => finish(() => resolve(token.value))).then((handle) => cleanup.push(() => void handle.remove()))
    void PushNotifications.addListener('registrationError', (error) => finish(() => reject(new Error(error.error)))).then((handle) => cleanup.push(() => void handle.remove()))
    void PushNotifications.register().catch((error) => finish(() => reject(error)))
  })
}
const formatNotificationTime = (value: string) => new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function ReminderToggle({ status, onEnable, onDisable, errorDetail, onTest }: { status: ReminderStatus; onEnable: () => void; onDisable: () => void; errorDetail?: string; onTest?: () => void }) {
  if (status === 'checking') return null
  if (status === 'unsupported') return <p className="px-2 pb-3 text-xs leading-5 text-[#636E88]">This browser does not support reminders. Try Chrome or Safari on your phone.</p>
  if (status === 'needs-install') return <p className="px-2 pb-3 text-xs leading-5 text-[#636E88]">To get reminders on iPhone, tap Share, then Add to Home Screen. Open Finwise from your Home Screen and turn them on there.</p>
  if (status === 'unconfigured') return <p className="px-2 pb-3 text-xs leading-5 text-[#636E88]">Reminders are not set up yet.</p>
  if (status === 'denied') return <div className="mb-3 flex flex-col gap-2">
    <p className="px-1 text-xs leading-5 text-[#636E88]">Notifications are blocked for this app. Allow them in your phone settings, then try again.</p>
    <button type="button" onClick={onEnable} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D3DCEB] px-3 py-2 text-xs font-medium text-[#111B2E] hover:bg-[#F4F6FB]">Try again</button>
  </div>
  if (status === 'on') return <div className="mb-3 flex flex-col gap-2">
    {onTest && <button type="button" onClick={onTest} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2A4BDB] px-3 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#2340B8]"><BellRing className="size-3.5" aria-hidden="true" />Send test notification</button>}
    <button type="button" onClick={onDisable} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D3DCEB] px-3 py-2 text-xs font-medium text-[#111B2E] hover:bg-[#F4F6FB]"><BellOff className="size-3.5" aria-hidden="true" />Turn off reminders</button>
  </div>

  return <div className="mb-3 flex flex-col gap-2">
    <button type="button" onClick={onEnable} disabled={status === 'enabling'} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2A4BDB] px-3 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#2340B8] disabled:opacity-60">
      {status === 'enabling' ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" /> : <BellRing className="size-3.5" aria-hidden="true" />}
      {status === 'enabling' ? 'Please wait...' : 'Turn on reminders'}
    </button>
    {status === 'failed' && <p role="alert" className="px-1 text-xs text-[#B42318]">Reminders could not be turned on. Try again.{errorDetail ? ` (${errorDetail})` : ''}</p>}
  </div>
}

export function NotificationCenter() {
  const { data: response, error, mutate } = useSWR<AppNotification[] | { error: string }>('/api/notifications', fetcher, { refreshInterval: 60_000 })
  const { data: config } = useSWR<{ publicKey: string | null; native?: { android: boolean; ios: boolean } }>('/api/notifications/config', fetcher)
  const [open, setOpen] = useState(false)
  const [pushStatus, setPushStatus] = useState<ReminderStatus>('checking')
  const [pushError, setPushError] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const items = Array.isArray(response) ? response : []
  const loadFailed = Boolean(error) || (response !== undefined && !Array.isArray(response))
  const unread = items.filter((item) => !item.readAt).length
  const native = typeof window !== 'undefined' && isNativeApp()
  const nativeConfigured = Boolean(config?.native?.[nativePlatform()])
  const reminderStatus: ReminderStatus = native
    ? (config && !nativeConfigured ? 'unconfigured' : pushStatus)
    : (config && !config.publicKey ? 'unconfigured' : pushStatus)

  useEffect(() => {
    if (isNativeApp()) {
      let removeListener: (() => void) | undefined
      let cancelled = false
      void (async () => {
        try {
          const { PushNotifications } = await import('@capacitor/push-notifications')
          const permission = await PushNotifications.checkPermissions()
          if (cancelled) return
          if (permission.receive === 'denied') return setPushStatus('denied')
          const stored = readNativeToken()
          if (permission.receive !== 'granted' || !stored) return setPushStatus('off')
          setPushStatus('on')
          // Device tokens can rotate: silently refresh and re-save on every launch.
          requestNativeToken().then((fresh) => fresh !== stored ? saveNativeToken(fresh) : undefined).catch(() => undefined)
          const handle = await PushNotifications.addListener('pushNotificationReceived', () => void mutate())
          removeListener = () => void handle.remove()
        } catch {
          if (!cancelled) setPushStatus('off')
        }
      })()
      return () => { cancelled = true; removeListener?.() }
    }
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (isIOS && !isStandalone) {
      setPushStatus('needs-install')
      return
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setPushStatus('unsupported')
      return
    }
    void navigator.serviceWorker.getRegistration('/sw.js')
      .then((registration) => registration?.pushManager.getSubscription())
      .then((subscription) => setPushStatus(subscription ? 'on' : window.Notification.permission === 'denied' ? 'denied' : 'off'))
      .catch(() => setPushStatus('off'))
  }, [])

  useEffect(() => {
    if (!open) return
    const closeOnPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnPointerDown)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnPointerDown)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  function togglePanel() {
    const nextOpen = !open
    setOpen(nextOpen)
    if (nextOpen && unread > 0) void fetch('/api/notifications', { method: 'PATCH' }).then(() => mutate())
  }

  async function enableReminders() {
    if (isNativeApp()) {
      setPushStatus('enabling')
      try {
        const { PushNotifications } = await import('@capacitor/push-notifications')
        let permission = await PushNotifications.checkPermissions()
        if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') permission = await PushNotifications.requestPermissions()
        if (permission.receive === 'denied') return setPushStatus('denied')
        if (permission.receive !== 'granted') return setPushStatus('off')
        await saveNativeToken(await requestNativeToken())
        setPushError('')
        setPushStatus('on')
      } catch (error) {
        setPushError(error instanceof Error ? error.message.slice(0, 160) : String(error).slice(0, 160))
        setPushStatus('failed')
      }
      return
    }
    if (!config?.publicKey) return
    setPushStatus('enabling')
    try {
      const permission = await window.Notification.requestPermission()
      if (permission === 'denied') return setPushStatus('denied')
      if (permission !== 'granted') return setPushStatus('off')
      const registration = await navigator.serviceWorker.register('/sw.js')
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: config.publicKey })
      const saved = await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      })
      if (!saved.ok) throw new Error('Subscription could not be saved')
      setPushStatus('on')
    } catch {
      setPushStatus('failed')
    }
  }

  async function sendTestNotification() {
    try {
      const response = await fetch('/api/notifications/test', { method: 'POST' })
      const data = await response.json()
      if (!response.ok) return showToast(data?.error ?? 'Test failed')
      if (!data.registeredDevices) return showToast('No device registered. Turn reminders off and on again.')
      const failed = (data.devices as Array<{ platform: string; result: string; detail?: string }>).find((device) => device.result !== 'ok')
      showToast(failed ? `Not delivered (${failed.platform}): ${failed.detail ?? failed.result}` : 'Test sent. Check your notification shade.')
    } catch {
      showToast('Test failed: server unreachable')
    }
  }

  async function disableReminders() {
    setPushStatus('enabling')
    if (isNativeApp()) {
      try {
        const token = readNativeToken()
        if (token) {
          await fetch('/api/notifications/subscribe', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: token }),
          })
        }
        writeNativeToken(null)
        setPushStatus('off')
      } catch {
        setPushStatus('on')
      }
      return
    }
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js')
      const subscription = await registration?.pushManager.getSubscription()
      if (subscription) {
        await fetch('/api/notifications/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        })
        await subscription.unsubscribe()
      }
      setPushStatus('off')
    } catch {
      setPushStatus('on')
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        aria-controls="notification-panel"
        onClick={togglePanel}
        className="relative rounded-xl border border-[#D3DCEB] bg-[#E2E8F3] p-3 text-[#111B2E] hover:bg-[#E6EBF4]"
      >
        <Bell className="size-4" aria-hidden="true" />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-[#FF7A59] text-[9px] font-bold text-slate-950">{unread}</span>}
      </button>
      {open && (
        <div
          id="notification-panel"
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-4 top-20 z-30 rounded-2xl border border-[#D3DCEB] bg-[#ffffff] p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-14 sm:w-80"
        >
          <div className="px-2 pb-3">
            <p className="text-sm font-semibold text-[#111B2E]">Notifications</p>
            <p className="text-[11px] text-[#636E88]">Reminders, budget alerts, and coaching.</p>
          </div>
          <div className="px-2">
            <ReminderToggle status={reminderStatus} onEnable={enableReminders} onDisable={disableReminders} errorDetail={native ? pushError : undefined} onTest={native ? sendTestNotification : undefined} />
          </div>
          <div className="flex max-h-80 flex-col gap-1 overflow-y-auto">
            {loadFailed && <p className="px-2 py-8 text-center text-xs text-[#636E88]">Notifications could not be loaded.</p>}
            {!loadFailed && items.length === 0 && <p className="px-2 py-8 text-center text-xs text-[#636E88]">You&apos;re all caught up.</p>}
            {!loadFailed && items.map((item) => (
              <div key={item.id} className={cn('rounded-xl p-3', item.readAt ? 'bg-[#F4F6FB]' : 'bg-[#FF7A59]/[.07]')}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-[#111B2E]">{item.title}</p>
                  <time dateTime={item.createdAt} className="shrink-0 text-[10px] text-[#636E88]">{formatNotificationTime(item.createdAt)}</time>
                </div>
                <p className="mt-1 text-xs leading-5 text-[#4B5670]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ===== TokenQuotaGate =====


export function TokenQuotaGate({ open, onClose, tokens, language }: { open: boolean; onClose: () => void; tokens: number | null; language: Language }) {
  if (!open) return null
  const isTurkish = language === 'Türkçe'
  const loading = tokens === null
  const exhausted = !loading && tokens < MIN_RESPONSE_COST

  return <div role="dialog" aria-modal="true" aria-labelledby="quota-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-5 backdrop-blur-sm">
    <div className="w-full max-w-md rounded-3xl border border-[#2A4BDB]/20 bg-[#ffffff] p-6 shadow-2xl shadow-teal-950/40">
      <div className="flex items-start justify-between"><div className="flex size-11 items-center justify-center rounded-2xl bg-[#FF7A59]/10 text-[#2A4BDB]"><LockKeyhole className="size-5" /></div><button type="button" onClick={onClose} aria-label={isTurkish ? 'Kota penceresini kapat' : 'Close quota dialog'} className="text-[#636E88] hover:text-[#111B2E]"><X className="size-5" /></button></div>
      <h2 id="quota-title" className="mt-5 text-xl font-semibold text-[#111B2E]">{isTurkish ? loading ? 'AI kredi bakiyen' : exhausted ? 'AI kredin yetersiz' : 'AI kredi bakiyen' : loading ? 'Your AI credit balance' : exhausted ? 'Not enough AI credits' : 'Your AI credit balance'}</h2>
      <p className="mt-2 text-sm leading-6 text-[#4B5670]">{loading ? isTurkish ? 'Güncel bakiyen sunucudan yükleniyor…' : 'Loading your current balance from the server…' : isTurkish ? `Kalan bakiyen: ${tokens.toLocaleString('tr-TR')} kredi. Tamamlanan her AI yanıtı 100 kredi kullanır.` : `Your remaining balance is ${tokens.toLocaleString('en-US')} credits. Each completed AI response uses 100 credits.`}</p>
      <div className="mt-5 rounded-2xl border border-[#D3DCEB] bg-[#E2E8F3] p-4"><div className="flex items-center gap-2 text-sm text-[#111B2E]"><Sparkles className="size-4 text-[#2A4BDB]" />{isTurkish ? 'Bakiye sunucuda güvenle saklanır.' : 'Your balance is securely stored on the server.'}</div><p className="mt-2 text-xs leading-5 text-[#636E88]">{isTurkish ? 'Bu sürümde kredi yükleme henüz kullanılamıyor. Sayfayı yenilemek bakiyeni değiştirmez.' : 'Credit top-ups are not available in this version yet. Reloading the page will not change your balance.'}</p></div>
      <Button className="mt-6 w-full bg-[#FF7A59] text-slate-950 hover:bg-[#1F3BB8]" onClick={onClose}>{isTurkish ? 'Anladım' : 'Got it'}</Button>
    </div>
  </div>
}

// ===== ProfilePanel =====


const copy = {
  English: { title: 'Your profile', subtitle: 'Your coach reads this before every answer.', language: 'Language', name: 'Name', workplace: 'Where do you work?', jobTitle: 'Job title', salary: 'Monthly salary', hourly: 'Hourly rate', currency: 'Currency', payday: 'Payday (day of month)', save: 'Save profile', saved: 'Saved', tokens: 'Tokens left', salaryPlaceholder: '0.00', paydayPlaceholder: '1–31' },
  Türkçe: { title: 'Profilin', subtitle: 'Koçun her cevaptan önce bunu okur.', language: 'Dil', name: 'Ad', workplace: 'Nerede çalışıyorsun?', jobTitle: 'Pozisyon', salary: 'Aylık maaş', hourly: 'Saatlik ücret', currency: 'Para birimi', payday: 'Maaş günü (ayın günü)', save: 'Profili kaydet', saved: 'Kaydedildi', tokens: 'Kalan kredi', salaryPlaceholder: '0,00', paydayPlaceholder: '1–31' },
  Español: { title: 'Tu perfil', subtitle: 'Tu coach lee esto antes de cada respuesta.', language: 'Idioma', name: 'Nombre', workplace: '¿Dónde trabajas?', jobTitle: 'Puesto', salary: 'Salario mensual', hourly: 'Tarifa por hora', currency: 'Moneda', payday: 'Día de pago (del mes)', save: 'Guardar perfil', saved: 'Guardado', tokens: 'Tokens restantes', salaryPlaceholder: '0,00', paydayPlaceholder: '1–31' },
  Deutsch: { title: 'Dein Profil', subtitle: 'Dein Coach liest dies vor jeder Antwort.', language: 'Sprache', name: 'Name', workplace: 'Wo arbeitest du?', jobTitle: 'Berufsbezeichnung', salary: 'Monatliches Gehalt', hourly: 'Stundensatz', currency: 'Währung', payday: 'Zahltag (Tag im Monat)', save: 'Profil speichern', saved: 'Gespeichert', tokens: 'Verbleibende Tokens', salaryPlaceholder: '0,00', paydayPlaceholder: '1–31' },
  Français: { title: 'Votre profil', subtitle: 'Votre coach lit ceci avant chaque réponse.', language: 'Langue', name: 'Nom', workplace: 'Où travaillez-vous ?', jobTitle: 'Intitulé du poste', salary: 'Salaire mensuel', hourly: 'Taux horaire', currency: 'Devise', payday: 'Jour de paie (du mois)', save: 'Enregistrer le profil', saved: 'Enregistré', tokens: 'Tokens restants', salaryPlaceholder: '0,00', paydayPlaceholder: '1–31' },
  Italiano: { title: 'Il tuo profilo', subtitle: 'Il tuo coach legge questo prima di ogni risposta.', language: 'Lingua', name: 'Nome', workplace: 'Dove lavori?', jobTitle: 'Ruolo', salary: 'Stipendio mensile', hourly: 'Paga oraria', currency: 'Valuta', payday: 'Giorno di paga (del mese)', save: 'Salva profilo', saved: 'Salvato', tokens: 'Token rimanenti', salaryPlaceholder: '0,00', paydayPlaceholder: '1–31' },
  Português: { title: 'Seu perfil', subtitle: 'Seu coach lê isto antes de cada resposta.', language: 'Idioma', name: 'Nome', workplace: 'Onde você trabalha?', jobTitle: 'Cargo', salary: 'Salário mensal', hourly: 'Valor por hora', currency: 'Moeda', payday: 'Dia do pagamento (do mês)', save: 'Salvar perfil', saved: 'Salvo', tokens: 'Tokens restantes', salaryPlaceholder: '0,00', paydayPlaceholder: '1–31' },
  العربية: { title: 'ملفك الشخصي', subtitle: 'يقرأ مدربك هذه المعلومات قبل كل إجابة.', language: 'اللغة', name: 'الاسم', workplace: 'أين تعمل؟', jobTitle: 'المسمى الوظيفي', salary: 'الراتب الشهري', hourly: 'الأجر بالساعة', currency: 'العملة', payday: 'يوم الراتب (من الشهر)', save: 'حفظ الملف الشخصي', saved: 'تم الحفظ', tokens: 'الرموز المتبقية', salaryPlaceholder: '0.00', paydayPlaceholder: '1–31' },
  日本語: { title: 'プロフィール', subtitle: 'コーチは回答する前にこの情報を確認します。', language: '言語', name: '名前', workplace: '勤務先', jobTitle: '役職', salary: '月収', hourly: '時給', currency: '通貨', payday: '給料日（月の日付）', save: 'プロフィールを保存', saved: '保存しました', tokens: '残りトークン', salaryPlaceholder: '0.00', paydayPlaceholder: '1–31' },
} satisfies Record<Language, Record<string, string>>

type ProfilePanelProps = { profile: Profile; onSave: (profile: Profile) => void; tokens: number | null; onGetTokens: () => void }

const inputClass = 'w-full rounded-xl border border-[#D3DCEB] bg-[#E6EBF4] px-3.5 py-3 text-sm text-slate-100 outline-none placeholder:text-[#6F7A93] focus:border-[#2A4BDB]/50'

export function ProfilePanel({ profile, onSave, tokens, onGetTokens }: ProfilePanelProps) {
  const [draft, setDraft] = useState(profile)
  const [justSaved, setJustSaved] = useState(false)
  const text = copy[draft.language ?? 'English']
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setJustSaved(false)
  }
  const fields: { key: 'name' | 'workplace' | 'jobTitle'; label: string }[] = [
    { key: 'name', label: text.name },
    { key: 'workplace', label: text.workplace },
    { key: 'jobTitle', label: text.jobTitle },
  ]

  return (
    <form
      className="mt-2 flex flex-col gap-5 pb-28"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(draft)
        setJustSaved(true)
      }}
    >
      <div>
        <h2 className="text-2xl font-semibold text-[#111B2E]">{text.title}</h2>
        <p className="mt-1 text-sm text-[#4B5670]">{text.subtitle}</p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-xs font-medium text-[#4B5670]">{text.language}</legend>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((language) => (
            <button
              key={language}
              type="button"
              onClick={() => { const nextProfile = { ...draft, language }; setDraft(nextProfile); onSave(nextProfile) }}
              aria-pressed={draft.language === language}
              className={cn('rounded-xl border px-3 py-2 text-xs transition', draft.language === language ? 'border-[#2A4BDB] bg-[#FF7A59] font-semibold text-slate-950' : 'border-[#D3DCEB] text-[#111B2E] hover:border-[#2A4BDB]/40')}
            >
              {language}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        {fields.map(({ key, label }) => (
          <label key={key} className="flex flex-col gap-1.5 text-xs text-[#4B5670]">
            {label}
            <input value={draft[key]} onChange={(event) => set(key, event.target.value)} className={inputClass} />
          </label>
        ))}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs text-[#4B5670]">
            {text.salary}
            <input aria-label={text.salary} placeholder={text.salaryPlaceholder} inputMode="decimal" value={draft.monthlySalary} onChange={(event) => set('monthlySalary', event.target.value.replace(/[^0-9.]/g, ''))} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-[#4B5670]">
            {text.hourly}
            <input aria-label={text.hourly} placeholder={text.salaryPlaceholder} inputMode="decimal" value={draft.hourlyRate} onChange={(event) => set('hourlyRate', event.target.value.replace(/[^0-9.]/g, ''))} className={inputClass} />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs text-[#4B5670]">
            {text.currency}
            <select value={draft.currency} onChange={(event) => set('currency', event.target.value)} className={cn(inputClass, 'bg-[#ffffff]')}>
              {CURRENCIES.map((currency) => (
                <option key={currency}>{currency}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-[#4B5670]">
            {text.payday}
            <input aria-label={text.payday} placeholder={text.paydayPlaceholder} inputMode="numeric" maxLength={2} value={draft.payday} onChange={(event) => set('payday', event.target.value.replace(/\D/g, ''))} className={inputClass} />
          </label>
        </div>
      </div>

      <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-[#FF7A59] px-4 py-3.5 text-sm font-semibold text-slate-950 hover:bg-[#1F3BB8]">
        {justSaved && <Check className="size-4" />}
        {justSaved ? text.saved : text.save}
      </button>

      <div className="flex items-center justify-between rounded-xl border border-[#D3DCEB] bg-[#E2E8F3] px-4 py-3">
        <div>
          <p className="text-xs text-[#636E88]">{text.tokens}</p>
          <p className="text-xl font-semibold text-[#2A4BDB]">{tokens === null ? '—' : tokens.toLocaleString(draft.language === 'Türkçe' ? 'tr-TR' : 'en-US')}</p>
        </div>
        <button type="button" onClick={onGetTokens} className="rounded-lg border border-[#2A4BDB]/40 px-3 py-2 text-xs text-[#2A4BDB]">
          +
        </button>
      </div>

      <a href="/privacy" target="_blank" rel="noopener noreferrer" className="block py-2 text-center text-xs text-[#636E88] underline">
        {draft.language === 'Türkçe' ? 'Gizlilik Politikası' : 'Privacy Policy'}
      </a>
    </form>
  )
}

// ===== hooks =====
export function useProfile() {
  const [profile, setProfile] = useState<Profile>(emptyProfile)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(PROFILE_STORAGE_KEY)
      if (stored) setProfile({ ...emptyProfile, ...JSON.parse(stored) })
    } catch {
      // Unreadable storage falls back to an empty profile.
    }
    setReady(true)
  }, [])
  const save = useCallback((next: Profile) => {
    setProfile(next)
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage can be unavailable in private browsing.
    }
  }, [])
  return { profile, ready, save }
}

type ServerQuota = { userId: string; userTokens: number; totalQuestionsAsked: number }

const quotaFetcher = async (url: string): Promise<ServerQuota> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Unable to load AI credit balance')
  return response.json()
}

export function useTokenQuota() {
  const { data, error, isLoading, mutate } = useSWR<ServerQuota>('/api/quota', quotaFetcher, {
    revalidateOnFocus: true,
    dedupingInterval: 30_000,
  })
  const quota: QuotaState = data
    ? { userTokens: data.userTokens, totalQuestionsAsked: data.totalQuestionsAsked }
    : defaultQuota
  const sync = useCallback((next?: ServerQuota) => {
    if (next) void mutate(next, false)
    else void mutate()
  }, [mutate])

  return {
    quota,
    hydrated: !isLoading && Boolean(data),
    error,
    canAsk: Boolean(data && data.userTokens >= MIN_RESPONSE_COST),
    sync,
  }
}
