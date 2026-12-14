import {
  DEFAULT_PROFILE,
  type RideOffer,
  type RideRecord,
  type RideResult,
  type VehicleProfile,
  type Verdict,
  type WearMode,
  type WearParts,
} from './ride'

const KEYS = {
  profile: 'vac:profile',
  rides: 'vac:rides',
  goal: 'vac:goal',
  theme: 'vac:theme',
} as const

export const DEFAULT_GOAL = 200
export type Theme = 'light' | 'dark'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finite(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function readJSON(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Armazenamento bloqueado ou cheio: o app continua funcionando na sessão.
  }
}

function sanitizeWearParts(raw: unknown): WearParts {
  const source = isRecord(raw) ? raw : {}
  const defaults = DEFAULT_PROFILE.wearParts
  return {
    tireSetPrice: finite(source.tireSetPrice, defaults.tireSetPrice, 0, 1_000_000),
    tireSetKm: finite(source.tireSetKm, defaults.tireSetKm, 0, 1_000_000),
    servicePrice: finite(source.servicePrice, defaults.servicePrice, 0, 1_000_000),
    serviceKm: finite(source.serviceKm, defaults.serviceKm, 0, 1_000_000),
    carValue: finite(source.carValue, defaults.carValue, 0, 10_000_000),
    yearlyDepreciationPct: finite(
      source.yearlyDepreciationPct,
      defaults.yearlyDepreciationPct,
      0,
      100,
    ),
  }
}

export function sanitizeProfile(raw: unknown): VehicleProfile {
  const source = isRecord(raw) ? raw : {}
  const wearMode: WearMode = source.wearMode === 'parts' ? 'parts' : 'direct'
  return {
    consumptionKmPerL: finite(source.consumptionKmPerL, DEFAULT_PROFILE.consumptionKmPerL, 0, 100),
    fuelPricePerL: finite(source.fuelPricePerL, DEFAULT_PROFILE.fuelPricePerL, 0, 100),
    wearMode,
    wearPerKm: finite(source.wearPerKm, DEFAULT_PROFILE.wearPerKm, 0, 100),
    wearParts: sanitizeWearParts(source.wearParts),
    fixedMonthly: finite(source.fixedMonthly, DEFAULT_PROFILE.fixedMonthly, 0, 1_000_000),
    kmPerMonth: finite(source.kmPerMonth, DEFAULT_PROFILE.kmPerMonth, 0, 1_000_000),
    commissionPct: finite(source.commissionPct, DEFAULT_PROFILE.commissionPct, 0, 100),
  }
}

function sanitizeOffer(raw: unknown): RideOffer | null {
  if (!isRecord(raw)) return null
  return {
    fare: finite(raw.fare, 0, 0, 1_000_000),
    pickupKm: finite(raw.pickupKm, 0, 0, 100_000),
    tripKm: finite(raw.tripKm, 0, 0, 100_000),
    minutes: finite(raw.minutes, 0, 0, 100_000),
  }
}

const VERDICTS: readonly Verdict[] = ['good', 'tight', 'loss']

function sanitizeResult(raw: unknown): RideResult | null {
  if (!isRecord(raw)) return null

  const numericKeys = [
    'commissionPct',
    'grossFare',
    'commission',
    'netRevenue',
    'pickupKm',
    'tripKm',
    'totalKm',
    'minutes',
    'fuelCost',
    'wearCost',
    'fixedCost',
    'totalCost',
    'profit',
    'profitPerKm',
    'profitPerHour',
    'netPerKm',
    'costPerKm',
  ] as const

  const values: Partial<Record<(typeof numericKeys)[number], number>> = {}
  for (const key of numericKeys) {
    const value = raw[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) return null
    values[key] = value
  }

  const verdict = raw.verdict
  if (typeof verdict !== 'string' || !VERDICTS.includes(verdict as Verdict)) return null

  const breakEven = raw.breakEvenFare
  const margin = raw.marginOnCost
  if (breakEven !== null && (typeof breakEven !== 'number' || !Number.isFinite(breakEven))) return null
  if (margin !== null && (typeof margin !== 'number' || !Number.isFinite(margin))) return null

  return {
    commissionPct: values.commissionPct as number,
    grossFare: values.grossFare as number,
    commission: values.commission as number,
    netRevenue: values.netRevenue as number,
    pickupKm: values.pickupKm as number,
    tripKm: values.tripKm as number,
    totalKm: values.totalKm as number,
    minutes: values.minutes as number,
    fuelCost: values.fuelCost as number,
    wearCost: values.wearCost as number,
    fixedCost: values.fixedCost as number,
    totalCost: values.totalCost as number,
    profit: values.profit as number,
    profitPerKm: values.profitPerKm as number,
    profitPerHour: values.profitPerHour as number,
    netPerKm: values.netPerKm as number,
    costPerKm: values.costPerKm as number,
    breakEvenFare: breakEven as number | null,
    marginOnCost: margin as number | null,
    verdict: verdict as Verdict,
  }
}

export function sanitizeRides(raw: unknown): RideRecord[] {
  if (!Array.isArray(raw)) return []
  const rides: RideRecord[] = []
  for (const entry of raw.slice(0, 500)) {
    if (!isRecord(entry)) continue
    const offer = sanitizeOffer(entry.offer)
    const result = sanitizeResult(entry.result)
    if (!offer || !result) continue
    const createdAt = text(entry.createdAt)
    if (Number.isNaN(Date.parse(createdAt))) continue
    rides.push({
      id: text(entry.id) || `ride-${rides.length}-${createdAt}`,
      createdAt,
      offer,
      result,
    })
  }
  return rides
}

export function sanitizeGoal(raw: unknown): number {
  return finite(raw, DEFAULT_GOAL, 0, 1_000_000)
}

export function sanitizeTheme(raw: unknown): Theme {
  return raw === 'light' || raw === 'dark' ? raw : 'light'
}

export function loadProfile(): VehicleProfile {
  return sanitizeProfile(readJSON(KEYS.profile))
}

export function saveProfile(profile: VehicleProfile): void {
  writeJSON(KEYS.profile, profile)
}

export function loadRides(): RideRecord[] {
  return sanitizeRides(readJSON(KEYS.rides))
}

export function saveRides(rides: RideRecord[]): void {
  writeJSON(KEYS.rides, rides.slice(0, 500))
}

export function loadGoal(): number {
  return sanitizeGoal(readJSON(KEYS.goal))
}

export function saveGoal(goal: number): void {
  writeJSON(KEYS.goal, sanitizeGoal(goal))
}

export function loadTheme(): Theme {
  const stored = readJSON(KEYS.theme)
  if (stored === 'light' || stored === 'dark') return stored
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function saveTheme(theme: Theme): void {
  writeJSON(KEYS.theme, theme)
}

export function isToday(iso: string, now = new Date()): boolean {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return false
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

export function createRideId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
  } catch {
    // segue para o fallback
  }
  return `ride-${Date.now()}-${Math.random().toString(16).slice(2)}`
}
