import { describe, expect, it } from 'vitest'
import {
  calculateRide,
  DEFAULT_PROFILE,
  effectiveWearPerKm,
  fixedCostPerKm,
  formatBRL,
  formatDuration,
  formatNumber,
  goalStatus,
  parseNumber,
  summarizeRides,
  wearFromParts,
  type RideOffer,
  type RideRecord,
  type VehicleProfile,
} from './ride'

const profile: VehicleProfile = {
  ...DEFAULT_PROFILE,
  consumptionKmPerL: 10,
  fuelPricePerL: 6,
  wearMode: 'direct',
  wearPerKm: 0.4,
  fixedMonthly: 1200,
  kmPerMonth: 3000,
  commissionPct: 25,
}

const offer: RideOffer = { fare: 30, pickupKm: 2, tripKm: 8, minutes: 30 }

describe('parseNumber', () => {
  it('aceita vírgula, ponto e símbolo de real', () => {
    expect(parseNumber('3,5')).toBe(3.5)
    expect(parseNumber('3.5')).toBe(3.5)
    expect(parseNumber('R$ 1.234,50')).toBe(1234.5)
    expect(parseNumber('12 km')).toBe(12)
  })

  it('trata vazio, inválido e negativo como zero', () => {
    expect(parseNumber('')).toBe(0)
    expect(parseNumber('abc')).toBe(0)
    expect(parseNumber('-4')).toBe(0)
    expect(parseNumber('0')).toBe(0)
  })
})

describe('calculateRide', () => {
  it('calcula comissão, combustível, desgaste e custo fixo sobre o km total', () => {
    const result = calculateRide(profile, offer)

    expect(result.totalKm).toBe(10)
    expect(result.commission).toBeCloseTo(7.5)
    expect(result.netRevenue).toBeCloseTo(22.5)
    expect(result.fuelCost).toBeCloseTo(6)
    expect(result.wearCost).toBeCloseTo(4)
    expect(result.fixedCost).toBeCloseTo(4)
    expect(result.totalCost).toBeCloseTo(14)
    expect(result.profit).toBeCloseTo(8.5)
  })

  it('calcula lucro por km, lucro por hora, custo por km e equilíbrio', () => {
    const result = calculateRide(profile, offer)

    expect(result.profitPerKm).toBeCloseTo(0.85)
    expect(result.profitPerHour).toBeCloseTo(17)
    expect(result.netPerKm).toBeCloseTo(2.25)
    expect(result.costPerKm).toBeCloseTo(1.4)
    expect(result.breakEvenFare).toBeCloseTo(14 / 0.75)
    expect(result.verdict).toBe('good')
  })

  it('não divide por zero quando km e minutos são zero', () => {
    const result = calculateRide(profile, { fare: 10, pickupKm: 0, tripKm: 0, minutes: 0 })

    expect(result.totalKm).toBe(0)
    expect(result.fuelCost).toBe(0)
    expect(result.profitPerKm).toBe(0)
    expect(result.profitPerHour).toBe(0)
    expect(Number.isFinite(result.profitPerHour)).toBe(true)
    expect(Number.isFinite(result.profitPerKm)).toBe(true)
    expect(result.breakEvenFare).toBe(0)
    expect(result.verdict).toBe('good')
  })

  it('trata a comissão de 100% sem receita e sem tarifa de equilíbrio', () => {
    const result = calculateRide(
      { ...profile, commissionPct: 100 },
      { fare: 20, pickupKm: 0, tripKm: 10, minutes: 20 },
    )

    expect(result.commission).toBeCloseTo(20)
    expect(result.netRevenue).toBe(0)
    expect(result.profit).toBeLessThan(0)
    expect(result.breakEvenFare).toBeNull()
    expect(result.verdict).toBe('loss')
  })

  it('marca "no limite" quando o lucro existe mas a margem é curta', () => {
    const base: VehicleProfile = {
      ...profile,
      fuelPricePerL: 10,
      wearPerKm: 0,
      fixedMonthly: 0,
      commissionPct: 0,
    }
    const result = calculateRide(base, { fare: 12, pickupKm: 0, tripKm: 10, minutes: 20 })

    expect(result.profit).toBeCloseTo(2)
    expect(result.verdict).toBe('tight')
  })

  it('marca "vale a pena" no limite de 25% de margem sobre o custo', () => {
    const base: VehicleProfile = {
      ...profile,
      fuelPricePerL: 10,
      wearPerKm: 0,
      fixedMonthly: 0,
      commissionPct: 0,
    }
    const result = calculateRide(base, { fare: 12.5, pickupKm: 0, tripKm: 10, minutes: 20 })

    expect(result.profit).toBeCloseTo(2.5)
    expect(result.verdict).toBe('good')
  })

  it('zera o rateio fixo quando não há km por mês', () => {
    expect(fixedCostPerKm({ ...profile, kmPerMonth: 0 })).toBe(0)
    const result = calculateRide(
      { ...profile, kmPerMonth: 0 },
      { fare: 30, pickupKm: 0, tripKm: 10, minutes: 20 },
    )
    expect(result.fixedCost).toBe(0)
  })

  it('ignora valores negativos nas entradas', () => {
    const result = calculateRide(profile, { fare: -10, pickupKm: -2, tripKm: -8, minutes: -30 })
    expect(result.grossFare).toBe(0)
    expect(result.totalKm).toBe(0)
    expect(result.minutes).toBe(0)
    expect(result.profit).toBe(0)
  })
})

describe('desgaste por componentes', () => {
  it('soma pneus, manutenção e depreciação por km', () => {
    const wear = wearFromParts(
      {
        tireSetPrice: 2400,
        tireSetKm: 50000,
        servicePrice: 600,
        serviceKm: 10000,
        carValue: 60000,
        yearlyDepreciationPct: 8,
      },
      3000,
    )

    expect(wear).toBeCloseTo(0.2413333, 6)
  })

  it('usa os componentes quando o modo é "parts"', () => {
    const partsProfile: VehicleProfile = {
      ...profile,
      wearMode: 'parts',
      wearParts: {
        tireSetPrice: 2400,
        tireSetKm: 50000,
        servicePrice: 600,
        serviceKm: 10000,
        carValue: 60000,
        yearlyDepreciationPct: 8,
      },
    }
    expect(effectiveWearPerKm(partsProfile)).toBeCloseTo(0.2413333, 6)
  })

  it('não gera divisão por zero em componentes vazios', () => {
    expect(
      wearFromParts(
        {
          tireSetPrice: 0,
          tireSetKm: 0,
          servicePrice: 0,
          serviceKm: 0,
          carValue: 0,
          yearlyDepreciationPct: 0,
        },
        0,
      ),
    ).toBe(0)
  })
})

describe('formatação', () => {
  it('formata reais em pt-BR', () => {
    expect(formatBRL(1234.56).replace(/\u00a0/g, ' ')).toBe('R$ 1.234,56')
    expect(formatBRL(-5).replace(/\u00a0/g, ' ')).toBe('-R$ 5,00')
    expect(formatBRL(Number.NaN).replace(/\u00a0/g, ' ')).toBe('R$ 0,00')
    expect(formatBRL(-0.001).replace(/\u00a0/g, ' ')).toBe('R$ 0,00')
  })

  it('formata números, duração e percentual', () => {
    expect(formatNumber(12.34)).toBe('12,3')
    expect(formatDuration(75)).toBe('1 h 15 min')
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(0)).toBe('0 min')
  })
})

describe('resumo do dia', () => {
  function record(fare: number, tripKm: number, minutes: number): RideRecord {
    const rideOffer = { fare, pickupKm: 0, tripKm, minutes }
    return {
      id: String(fare),
      createdAt: new Date().toISOString(),
      offer: rideOffer,
      result: calculateRide(profile, rideOffer),
    }
  }

  it('soma lucro, km, tempo, receita e ticket médio', () => {
    const rides = [record(20, 5, 15), record(30, 10, 25)]
    const summary = summarizeRides(rides)

    expect(summary.count).toBe(2)
    expect(summary.km).toBe(15)
    expect(summary.minutes).toBe(40)
    expect(summary.gross).toBeCloseTo(50)
    expect(summary.averageTicket).toBeCloseTo(25)
    expect(summary.averageProfit).toBeCloseTo(summary.profit / 2)
    expect(summary.profitPerKm).toBeCloseTo(summary.profit / 15)
    expect(summary.profitPerHour).toBeCloseTo(summary.profit / (40 / 60))
  })

  it('devolve zeros sem corridas', () => {
    const summary = summarizeRides([])
    expect(summary.count).toBe(0)
    expect(summary.averageTicket).toBe(0)
    expect(summary.profit).toBe(0)
  })

  it('acompanha a meta diária', () => {
    const partial = goalStatus(100, 40)
    expect(partial.percent).toBe(40)
    expect(partial.remaining).toBe(60)
    expect(partial.reached).toBe(false)

    const done = goalStatus(100, 120)
    expect(done.percent).toBe(120)
    expect(done.progress).toBe(100)
    expect(done.remaining).toBe(0)
    expect(done.reached).toBe(true)

    expect(goalStatus(0, 50).reached).toBe(false)
  })
})
