import { parseNumber, type RideOffer } from './ride'

export type Tab = 'corrida' | 'dia' | 'carro'

export interface OfferDraft {
  fare: string
  pickupKm: string
  tripKm: string
  minutes: string
}

export const EMPTY_OFFER: OfferDraft = {
  fare: '',
  pickupKm: '',
  tripKm: '',
  minutes: '',
}

export function numberToInput(value: number): string {
  return Number.isFinite(value) && value >= 0 ? String(value).replace('.', ',') : '0'
}

export function offerFromDraft(draft: OfferDraft): RideOffer {
  return {
    fare: parseNumber(draft.fare),
    pickupKm: parseNumber(draft.pickupKm),
    tripKm: parseNumber(draft.tripKm),
    minutes: parseNumber(draft.minutes),
  }
}

export function draftTotalKm(draft: OfferDraft): number {
  return parseNumber(draft.pickupKm) + parseNumber(draft.tripKm)
}

export function hasOffer(draft: OfferDraft): boolean {
  return parseNumber(draft.fare) > 0
}

export function canAddOffer(draft: OfferDraft): boolean {
  return parseNumber(draft.fare) > 0 && draftTotalKm(draft) > 0
}
