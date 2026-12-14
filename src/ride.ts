export const GOOD_MARGIN = 0.25

export type WearMode = 'direct' | 'parts'

export interface WearParts {
  tireSetPrice: number
  tireSetKm: number
  servicePrice: number
  serviceKm: number
  carValue: number
  yearlyDepreciationPct: number
}

export interface VehicleProfile {
  consumptionKmPerL: number
  fuelPricePerL: number
  wearMode: WearMode
  wearPerKm: number
  wearParts: WearParts
  fixedMonthly: number
  kmPerMonth: number
  commissionPct: number
}

export interface RideOffer {
  fare: number
  pickupKm: number
  tripKm: number
  minutes: number
}

export type Verdict = 'good' | 'tight' | 'loss'

export interface RideResult {
  commissionPct: number
  grossFare: number
  commission: number
  netRevenue: number
  pickupKm: number
  tripKm: number
  totalKm: number
  minutes: number
  fuelCost: number
  wearCost: number
  fixedCost: number
  totalCost: number
  profit: number
  profitPerKm: number
  profitPerHour: number
  netPerKm: number
  costPerKm: number
  breakEvenFare: number | null
  marginOnCost: number | null
  verdict: Verdict
}

export interface RideRecord {
  id: string
  createdAt: string
  offer: RideOffer
  result: RideResult
}

export interface DaySummary {
  count: number
  gross: number
  net: number
  cost: number
  profit: number
  km: number
  minutes: number
  averageTicket: number
  averageProfit: number
  profitPerKm: number
  profitPerHour: number
}

export interface GoalStatus {
  goal: number
  progress: number
  percent: number
  remaining: number
  reached: boolean
}

const DEFAULT_WEAR_PARTS: WearParts = {
  tireSetPrice: 2400,
  tireSetKm: 50000,
  servicePrice: 600,
  serviceKm: 10000,
  carValue: 60000,
  yearlyDepreciationPct: 8,
}

export const DEFAULT_PROFILE: VehicleProfile = {
  consumptionKmPerL: 10,
  fuelPricePerL: 5.89,
  wearMode: 'direct',
  wearPerKm: 0.35,
  wearParts: DEFAULT_WEAR_PARTS,
  fixedMonthly: 1200,
  kmPerMonth: 3000,
  commissionPct: 25,
}

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Aceita vírgula decimal, ponto e símbolos como "R$". Inválido vira 0. */
export function parseNumber(value: string): number {
  const cleaned = value.replace(/[^\d,.-]/g, '')
  if (!cleaned) return 0
  const normalized = cleaned.includes(',') ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned
  const parsed = Number(normalized)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0
  return brlFormatter.format(Math.abs(safe) < 0.005 ? 0 : safe)
}

export function formatNumber(value: number, digits = 1): string {
  const safe = Number.isFinite(value) ? value : 0
  return safe.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0
  return `${safe.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0))
  const hours = Math.floor(safe / 60)
  const rest = safe % 60
  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${rest} min`
}

export interface WearBreakdown {
  tires: number
  service: number
  depreciation: number
  total: number
}

export function wearBreakdown(parts: WearParts, kmPerMonth: number): WearBreakdown {
  const tires = nonNegative(parts.tireSetKm) > 0 ? nonNegative(parts.tireSetPrice) / parts.tireSetKm : 0
  const service =
    nonNegative(parts.serviceKm) > 0 ? nonNegative(parts.servicePrice) / parts.serviceKm : 0
  const yearlyKm = nonNegative(kmPerMonth) * 12
  const depreciation =
    yearlyKm > 0
      ? (nonNegative(parts.carValue) * (nonNegative(parts.yearlyDepreciationPct) / 100)) / yearlyKm
      : 0
  return { tires, service, depreciation, total: tires + service + depreciation }
}

export function wearFromParts(parts: WearParts, kmPerMonth: number): number {
  return wearBreakdown(parts, kmPerMonth).total
}

export function effectiveWearPerKm(profile: VehicleProfile): number {
  if (profile.wearMode === 'parts') {
    return wearFromParts(profile.wearParts, profile.kmPerMonth)
  }
  return nonNegative(profile.wearPerKm)
}

export function fixedCostPerKm(profile: VehicleProfile): number {
  return nonNegative(profile.kmPerMonth) > 0
    ? nonNegative(profile.fixedMonthly) / profile.kmPerMonth
    : 0
}

export function fuelCostPerKm(profile: VehicleProfile): number {
  const consumption = nonNegative(profile.consumptionKmPerL)
  return consumption > 0 ? nonNegative(profile.fuelPricePerL) / consumption : 0
}

export function calculateRide(profile: VehicleProfile, offer: RideOffer): RideResult {
  const grossFare = nonNegative(offer.fare)
  const commissionPct = clamp(Number.isFinite(profile.commissionPct) ? profile.commissionPct : 0, 0, 100)
  const commission = grossFare * (commissionPct / 100)
  const netRevenue = grossFare - commission

  const pickupKm = nonNegative(offer.pickupKm)
  const tripKm = nonNegative(offer.tripKm)
  const totalKm = pickupKm + tripKm
  const minutes = nonNegative(offer.minutes)

  const fuelPerKm = fuelCostPerKm(profile)
  const wearPerKm = effectiveWearPerKm(profile)
  const fixedPerKm = fixedCostPerKm(profile)

  const fuelCost = totalKm * fuelPerKm
  const wearCost = totalKm * wearPerKm
  const fixedCost = totalKm * fixedPerKm
  const totalCost = fuelCost + wearCost + fixedCost

  const profit = netRevenue - totalCost
  const profitPerKm = totalKm > 0 ? profit / totalKm : 0
  const profitPerHour = minutes > 0 ? profit / (minutes / 60) : 0
  const netPerKm = totalKm > 0 ? netRevenue / totalKm : 0
  const costPerKm = totalKm > 0 ? totalCost / totalKm : fuelPerKm + wearPerKm + fixedPerKm
  const breakEvenFare = commissionPct >= 100 ? null : totalCost / (1 - commissionPct / 100)
  const marginOnCost = totalCost > 0 ? profit / totalCost : null

  let verdict: Verdict = 'tight'
  if (profit < 0) {
    verdict = 'loss'
  } else if (totalCost === 0) {
    verdict = profit > 0 ? 'good' : 'tight'
  } else if (profitPerKm >= costPerKm * GOOD_MARGIN) {
    verdict = 'good'
  }

  return {
    commissionPct,
    grossFare,
    commission,
    netRevenue,
    pickupKm,
    tripKm,
    totalKm,
    minutes,
    fuelCost,
    wearCost,
    fixedCost,
    totalCost,
    profit,
    profitPerKm,
    profitPerHour,
    netPerKm,
    costPerKm,
    breakEvenFare,
    marginOnCost,
    verdict,
  }
}

export function summarizeRides(rides: readonly RideRecord[]): DaySummary {
  const summary: DaySummary = {
    count: rides.length,
    gross: 0,
    net: 0,
    cost: 0,
    profit: 0,
    km: 0,
    minutes: 0,
    averageTicket: 0,
    averageProfit: 0,
    profitPerKm: 0,
    profitPerHour: 0,
  }

  for (const ride of rides) {
    summary.gross += ride.result.grossFare
    summary.net += ride.result.netRevenue
    summary.cost += ride.result.totalCost
    summary.profit += ride.result.profit
    summary.km += ride.result.totalKm
    summary.minutes += ride.result.minutes
  }

  if (summary.count > 0) {
    summary.averageTicket = summary.gross / summary.count
    summary.averageProfit = summary.profit / summary.count
  }
  if (summary.km > 0) summary.profitPerKm = summary.profit / summary.km
  if (summary.minutes > 0) summary.profitPerHour = summary.profit / (summary.minutes / 60)

  return summary
}

export function goalStatus(goal: number, profit: number): GoalStatus {
  const safeGoal = nonNegative(goal)
  const safeProfit = Number.isFinite(profit) ? profit : 0
  const percent = safeGoal > 0 ? (safeProfit / safeGoal) * 100 : 0
  return {
    goal: safeGoal,
    progress: Math.min(safeProfit, safeGoal),
    percent,
    remaining: Math.max(0, safeGoal - safeProfit),
    reached: safeGoal > 0 && safeProfit >= safeGoal,
  }
}

export function buildShareText(rides: readonly RideRecord[], goal: number, date: Date): string {
  const summary = summarizeRides(rides)
  const status = goalStatus(goal, summary.profit)
  const day = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const lines = [
    `Vale a Corrida — ${day}`,
    `${summary.count} ${summary.count === 1 ? 'corrida' : 'corridas'} • ${formatNumber(summary.km, 1)} km • ${formatDuration(summary.minutes)}`,
    `Receita bruta: ${formatBRL(summary.gross)}`,
    `Custos: ${formatBRL(summary.cost)}`,
    `Lucro: ${formatBRL(summary.profit)}`,
  ]
  if (goal > 0) {
    lines.push(
      status.reached
        ? `Meta de ${formatBRL(goal)} batida.`
        : `Meta: ${formatBRL(goal)} — faltam ${formatBRL(status.remaining)}.`,
    )
  }
  return lines.join('\n')
}
