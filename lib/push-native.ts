// Server-only: native push delivery for the Capacitor apps.
//   Android -> Firebase Cloud Messaging (firebase-admin)
//   iOS     -> Apple Push Notification service, called directly over HTTP/2 with a .p8 key
// Web push (VAPID) is untouched and lives in lib/server.ts.
import { createPrivateKey, createSign } from 'node:crypto'
import { connect } from 'node:http2'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getMessaging } from 'firebase-admin/messaging'

export type NativePlatform = 'android' | 'ios'
export type NativeMessage = { kind: string; title: string; body: string }
/** 'ok' = delivered, 'invalid' = token is dead and must be deleted, 'error' = temporary failure / not configured. */
export type NativeResult = 'ok' | 'invalid' | 'error'
export type NativeOutcome = { result: NativeResult; detail?: string }

/* ------------------------------ config check ------------------------------ */

function readServiceAccount(): Record<string, string> | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim()
  if (!raw) return null
  try {
    const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')
    const parsed = JSON.parse(json)
    if (typeof parsed.private_key === 'string') parsed.private_key = parsed.private_key.replace(/\\n/g, '\n')
    return parsed
  } catch {
    console.error('[push] FIREBASE_SERVICE_ACCOUNT is not valid JSON/base64 JSON')
    return null
  }
}

const apnsKey = () => process.env.APNS_KEY?.replace(/\\n/g, '\n').trim() || null

export const nativePushConfig = () => ({
  android: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT),
  ios: Boolean(apnsKey() && process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID),
})

/* ---------------------------------- FCM ---------------------------------- */

function fcm() {
  const account = readServiceAccount()
  if (!account) return null
  const app = getApps()[0] ?? initializeApp({ credential: cert(account as never) })
  return getMessaging(app)
}

const DEAD_FCM_CODES = new Set(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'])

async function sendFcm(token: string, message: NativeMessage): Promise<NativeOutcome> {
  const messaging = fcm()
  if (!messaging) return { result: 'error', detail: 'FIREBASE_SERVICE_ACCOUNT is missing or invalid on the server' }
  try {
    await messaging.send({
      token,
      notification: { title: message.title, body: message.body },
      data: { kind: message.kind },
      android: { priority: 'high', notification: { tag: message.kind } },
    })
    return { result: 'ok' }
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String((error as { code?: string }).code) : ''
    const text = error instanceof Error ? error.message : String(error)
    if (DEAD_FCM_CODES.has(code)) return { result: 'invalid', detail: `${code}: ${text}` }
    console.error('[push] FCM delivery failed', code || error)
    return { result: 'error', detail: `${code || 'fcm-error'}: ${text}`.slice(0, 300) }
  }
}

/* ---------------------------------- APNs ---------------------------------- */

let cachedJwt: { token: string; issuedAt: number } | null = null

function apnsJwt(): string | null {
  const key = apnsKey()
  const keyId = process.env.APNS_KEY_ID
  const teamId = process.env.APNS_TEAM_ID
  if (!key || !keyId || !teamId) return null
  const now = Math.floor(Date.now() / 1000)
  // Apple wants a token refreshed at most every 60 min and at least every 20 min.
  if (cachedJwt && now - cachedJwt.issuedAt < 40 * 60) return cachedJwt.token
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const unsigned = `${encode({ alg: 'ES256', kid: keyId })}.${encode({ iss: teamId, iat: now })}`
  const signature = createSign('SHA256').update(unsigned).sign({ key: createPrivateKey(key), dsaEncoding: 'ieee-p1363' }).toString('base64url')
  cachedJwt = { token: `${unsigned}.${signature}`, issuedAt: now }
  return cachedJwt.token
}

function apnsRequest(host: string, deviceToken: string, jwt: string, message: NativeMessage): Promise<{ status: number; reason: string }> {
  return new Promise((resolve) => {
    const client = connect(`https://${host}`)
    const done = (value: { status: number; reason: string }) => { client.close(); resolve(value) }
    client.on('error', () => done({ status: 0, reason: 'ConnectionError' }))
    const request = client.request({
      ':method': 'POST',
      ':path': `/3/device/${deviceToken}`,
      authorization: `bearer ${jwt}`,
      'apns-topic': process.env.APNS_BUNDLE_ID || 'com.finwise.app',
      'apns-push-type': 'alert',
      'apns-priority': '10',
    })
    let status = 0
    let raw = ''
    request.setEncoding('utf8')
    request.on('response', (headers) => { status = Number(headers[':status']) })
    request.on('data', (chunk) => { raw += chunk })
    request.on('end', () => {
      let reason = ''
      try { reason = raw ? JSON.parse(raw).reason ?? '' : '' } catch { /* ignore */ }
      done({ status, reason })
    })
    request.on('error', () => done({ status: 0, reason: 'RequestError' }))
    request.setTimeout(10_000, () => { request.close(); done({ status: 0, reason: 'Timeout' }) })
    request.end(JSON.stringify({ aps: { alert: { title: message.title, body: message.body }, sound: 'default' }, kind: message.kind }))
  })
}

async function sendApns(deviceToken: string, message: NativeMessage): Promise<NativeOutcome> {
  let jwt: string | null = null
  try { jwt = apnsJwt() } catch (error) { return { result: 'error', detail: `APNS_KEY could not be read: ${error instanceof Error ? error.message : error}` } }
  if (!jwt) return { result: 'error', detail: 'APNS_KEY / APNS_KEY_ID / APNS_TEAM_ID is missing on the server' }
  const production = process.env.APNS_PRODUCTION !== 'false'
  // Xcode debug builds get sandbox tokens, TestFlight/App Store builds get production tokens. A token only works on
  // its own host (otherwise Apple answers BadDeviceToken), so we try the configured host first and the other one second.
  const hosts = production ? ['api.push.apple.com', 'api.sandbox.push.apple.com'] : ['api.sandbox.push.apple.com', 'api.push.apple.com']
  let last = { status: 0, reason: '' }
  for (const host of hosts) {
    last = await apnsRequest(host, deviceToken, jwt, message)
    if (last.status === 200) return { result: 'ok' }
    if (last.status === 410) return { result: 'invalid', detail: 'Unregistered (410)' }
    if (last.reason !== 'BadDeviceToken') break
  }
  const detail = `APNs ${last.status} ${last.reason}`.trim()
  if (last.reason === 'BadDeviceToken' || last.reason === 'Unregistered' || last.reason === 'DeviceTokenNotForTopic') return { result: 'invalid', detail }
  console.error('[push] APNs delivery failed', last.status, last.reason)
  return { result: 'error', detail }
}

/* --------------------------------- public --------------------------------- */

export async function sendNativePushDetailed(platform: NativePlatform, token: string, message: NativeMessage): Promise<NativeOutcome> {
  return platform === 'android' ? sendFcm(token, message) : sendApns(token, message)
}

export async function sendNativePush(platform: NativePlatform, token: string, message: NativeMessage): Promise<NativeResult> {
  return (await sendNativePushDetailed(platform, token, message)).result
}
