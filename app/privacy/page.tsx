import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy — Finwise',
  description: 'How Finwise handles your data.',
  robots: { index: true, follow: true },
}

const contact = process.env.CONTACT_EMAIL

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 text-[#111B2E]">
      <h1 className="text-2xl font-semibold">Finwise Privacy Policy</h1>
      <p className="mt-1 text-sm text-[#636E88]">Last updated: December 17, 2026</p>

      <Section title="Who we are">
        Finwise is a personal finance app (website, Android and iOS) that helps you track income and expenses, set budgets and
        get tips from an AI coach. Finwise does not require an account, an email address or a password.
      </Section>

      <Section title="What we collect">
        <ul className="list-disc space-y-1 pl-5">
          <li><b>Money entries you type in:</b> transactions (type, amount, category, date, notes, currency, whether recurring) and category budgets.</li>
          <li><b>Profile preferences:</b> name or nickname, currency, language, monthly income and payday, if you enter them.</li>
          <li><b>AI coach activity:</b> the messages you send to the coach, the tips it returns, and a counter of how many AI credits you have used.</li>
          <li><b>Anonymous identifier:</b> a random ID stored in a cookie or in the app so your data stays linked to your device. It is not linked to your real identity.</li>
          <li><b>Notification token:</b> if you turn on reminders, the push token of your device (Firebase Cloud Messaging on Android, Apple Push Notification service on iOS, or a web push subscription in a browser).</li>
          <li><b>Basic usage and technical data:</b> aggregated page-view analytics and short-lived request counters used to prevent abuse.</li>
        </ul>
        We do not collect your precise location, contacts, photos, or advertising identifiers, and the app currently shows no ads.
      </Section>

      <Section title="How we use it">
        To show your balance, budgets and history; to generate AI tips; to send the reminders you asked for; to keep the service secure
        and working. We do not sell your data and we do not use it for advertising or tracking across other apps and websites.
      </Section>

      <Section title="AI coach and Google Gemini">
        When you use the AI coach, your message and a summary of your relevant financial entries are sent to Google&apos;s Gemini API
        to produce the answer. Do not type information into the coach that you do not want processed this way. AI answers are
        general information, not financial, tax, legal or investment advice, and can be wrong.
      </Section>

      <Section title="Service providers">
        We use trusted providers to run Finwise: Vercel (hosting and analytics), Neon (database), Upstash (rate limiting), Google
        (Gemini AI and Firebase Cloud Messaging) and Apple (push notifications). They process data only to provide their service to us.
        Data is sent over encrypted connections (HTTPS).
      </Section>

      <Section title="Your choices and deleting your data">
        You can delete individual transactions inside the app, turn reminders off at any time in the notification panel or in your
        phone settings, and uninstall the app. To have the data connected to your device deleted from our servers,{' '}
        {contact ? <>email us at <a className="text-[#2A4BDB] underline" href={`mailto:${contact}`}>{contact}</a></> : <>contact us through the support contact on our store listing</>}
        {' '}and we will work with you to identify and delete it. Because there are no accounts, we may ask for details that help us find your device&apos;s data.
      </Section>

      <Section title="Children">
        Finwise is not directed to children under 13 (or the minimum age in your country), and we do not knowingly collect their data.
      </Section>

      <Section title="Changes">
        If we change this policy we will update the date above. Continued use of Finwise after a change means you accept the updated policy.
      </Section>

      <Section title="Contact">
        {contact ? <a className="text-[#2A4BDB] underline" href={`mailto:${contact}`}>{contact}</a> : <>Use the support contact shown on our Google Play or App Store listing.</>}
      </Section>
    </main>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-6 text-[#2B364D]">{children}</div>
    </section>
  )
}
