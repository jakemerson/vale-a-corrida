import { describe, expect, it } from 'vitest'
import { calculateRide, DEFAULT_PROFILE, type RideRecord } from './ride'
import {
  DEFAULT_GOAL,
  isToday,
  sanitizeGoal,
  sanitizeProfile,
  sanitizeRides,
  sanitizeTheme,
} from './storage'

const offer = { fare: 20, pickupKm: 1, tripKm: 5, minutes: 15 }

function validRecord(): RideRecord {
  return {
    id: 'abc',
    createdAt: new Date().toISOString(),
    offer,
    result: calculateRide(DEFAULT_PROFILE, offer),
  }
}

describe('sanitizeProfile', () => {
  it('devolve o perfil padrão para lixo', () => {
    const profile = sanitizeProfile('corrompido')
    expect(profile.consumptionKmPerL).toBe(DEFAULT_PROFILE.consumptionKmPerL)
    expect(profile.wearMode).toBe('direct')
    expect(profile.commissionPct).toBe(DEFAULT_PROFILE.commissionPct)
  })

  it('preserva valores válidos e limita os inválidos', () => {
    const profile = sanitizeProfile({
      consumptionKmPerL: 12.5,
      fuelPricePerL: -3,
      commissionPct: 250,
      wearMode: 'parts',
      wearParts: { tireSetPrice: 2000, tireSetKm: 40000 },
      kmPerMonth: 0,
    })

    expect(profile.consumptionKmPerL).toBe(12.5)
    expect(profile.fuelPricePerL).toBe(0)
    expect(profile.commissionPct).toBe(100)
    expect(profile.wearMode).toBe('parts')
    expect(profile.wearParts.tireSetPrice).toBe(2000)
    expect(profile.wearParts.tireSetKm).toBe(40000)
    expect(profile.kmPerMonth).toBe(0)
  })

  it('rejeita modo de desgaste desconhecido', () => {
    expect(sanitizeProfile({ wearMode: 'outro' }).wearMode).toBe('direct')
  })
})

describe('sanitizeRides', () => {
  it('devolve lista vazia para lixo', () => {
    expect(sanitizeRides(null)).toEqual([])
    expect(sanitizeRides({})).toEqual([])
    expect(sanitizeRides([null, 42, 'x'])).toEqual([])
  })

  it('mantém corridas válidas e descarta registros quebrados', () => {
    const good = validRecord()
    const rides = sanitizeRides([
      good,
      { ...good, result: { ...good.result, profit: 'muito' } },
      { ...good, createdAt: 'data-invalida' },
      { ...good, offer: null },
    ])

    expect(rides).toHaveLength(1)
    expect(rides[0].id).toBe('abc')
    expect(rides[0].result.profit).toBeCloseTo(good.result.profit)
  })

  it('gera identificador quando falta o id', () => {
    const rides = sanitizeRides([{ ...validRecord(), id: '' }])
    expect(rides[0].id.length).toBeGreaterThan(0)
  })
})

describe('meta, tema e dia', () => {
  it('sanitiza a meta', () => {
    expect(sanitizeGoal(null)).toBe(DEFAULT_GOAL)
    expect(sanitizeGoal(-50)).toBe(0)
    expect(sanitizeGoal(350)).toBe(350)
    expect(sanitizeGoal('400')).toBe(DEFAULT_GOAL)
  })

  it('sanitiza o tema', () => {
    expect(sanitizeTheme('dark')).toBe('dark')
    expect(sanitizeTheme('light')).toBe('light')
    expect(sanitizeTheme('roxo')).toBe('light')
  })

  it('compara o dia no fuso local', () => {
    const now = new Date(2026, 11, 6, 18, 0, 0)
    expect(isToday(new Date(2026, 11, 6, 1, 0, 0).toISOString(), now)).toBe(true)
    expect(isToday(new Date(2026, 11, 5, 23, 0, 0).toISOString(), now)).toBe(false)
    expect(isToday('inválido', now)).toBe(false)
  })
})
