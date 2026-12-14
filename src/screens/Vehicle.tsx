import {
  CalendarClock,
  Check,
  Fuel,
  Gauge,
  Percent,
  Smartphone,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  effectiveWearPerKm,
  fixedCostPerKm,
  formatBRL,
  formatPercent,
  fuelCostPerKm,
  parseNumber,
  wearBreakdown,
  type VehicleProfile,
  type WearMode,
} from '../ride'
import { numberToInput } from '../model'
import { NumberField } from '../ui'

interface VehicleScreenProps {
  profile: VehicleProfile
  onChange: (profile: VehicleProfile) => void
}

interface VehicleDraft {
  consumption: string
  fuelPrice: string
  wearPerKm: string
  fixedMonthly: string
  kmPerMonth: string
  commission: string
  tirePrice: string
  tireKm: string
  servicePrice: string
  serviceKm: string
  carValue: string
  depreciation: string
}

function draftFromProfile(profile: VehicleProfile): VehicleDraft {
  return {
    consumption: numberToInput(profile.consumptionKmPerL),
    fuelPrice: numberToInput(profile.fuelPricePerL),
    wearPerKm: numberToInput(profile.wearPerKm),
    fixedMonthly: numberToInput(profile.fixedMonthly),
    kmPerMonth: numberToInput(profile.kmPerMonth),
    commission: numberToInput(profile.commissionPct),
    tirePrice: numberToInput(profile.wearParts.tireSetPrice),
    tireKm: numberToInput(profile.wearParts.tireSetKm),
    servicePrice: numberToInput(profile.wearParts.servicePrice),
    serviceKm: numberToInput(profile.wearParts.serviceKm),
    carValue: numberToInput(profile.wearParts.carValue),
    depreciation: numberToInput(profile.wearParts.yearlyDepreciationPct),
  }
}

function PanelTitle({
  icon: Icon,
  title,
  id,
  children,
}: {
  icon: LucideIcon
  title: string
  id: string
  children: ReactNode
}) {
  return (
    <div className="panel-heading">
      <div className="heading-with-icon">
        <span className="panel-icon" aria-hidden="true">
          <Icon />
        </span>
        <div>
          <h2 id={id}>{title}</h2>
          <p>{children}</p>
        </div>
      </div>
    </div>
  )
}

function CostLegendRow({
  label,
  value,
  kind,
}: {
  label: string
  value: number
  kind: 'fuel' | 'wear' | 'fixed'
}) {
  return (
    <div className="cost-legend-row">
      <span className={`legend-dot legend-${kind}`} aria-hidden="true" />
      <span className="legend-label">{label}</span>
      <strong>{formatBRL(value)}/km</strong>
    </div>
  )
}

export default function VehicleScreen({ profile, onChange }: VehicleScreenProps) {
  const [draft, setDraft] = useState<VehicleDraft>(() => draftFromProfile(profile))

  const fuel = fuelCostPerKm(profile)
  const wear = effectiveWearPerKm(profile)
  const fixed = fixedCostPerKm(profile)
  const total = fuel + wear + fixed
  const parts = wearBreakdown(profile.wearParts, profile.kmPerMonth)

  function commit(next: VehicleDraft, mode: WearMode = profile.wearMode) {
    onChange({
      consumptionKmPerL: parseNumber(next.consumption),
      fuelPricePerL: parseNumber(next.fuelPrice),
      wearMode: mode,
      wearPerKm: parseNumber(next.wearPerKm),
      wearParts: {
        tireSetPrice: parseNumber(next.tirePrice),
        tireSetKm: parseNumber(next.tireKm),
        servicePrice: parseNumber(next.servicePrice),
        serviceKm: parseNumber(next.serviceKm),
        carValue: parseNumber(next.carValue),
        yearlyDepreciationPct: Math.min(100, parseNumber(next.depreciation)),
      },
      fixedMonthly: parseNumber(next.fixedMonthly),
      kmPerMonth: parseNumber(next.kmPerMonth),
      commissionPct: Math.min(100, parseNumber(next.commission)),
    })
  }

  function update(key: keyof VehicleDraft, value: string) {
    const next = { ...draft, [key]: value }
    setDraft(next)
    commit(next)
  }

  function changeMode(mode: WearMode) {
    onChange({ ...profile, wearMode: mode })
  }

  const width = (value: number) => (total > 0 ? `${(value / total) * 100}%` : '0%')
  const commission = Math.min(100, profile.commissionPct)
  const takeHome = 100 - commission

  return (
    <div className="car-page">
      <header className="page-intro">
        <div className="intro-copy">
          <p className="kicker">
            <span className="kicker-mark" aria-hidden="true" />
            Perfil do veículo
          </p>
          <h1>Seu carro, seus custos.</h1>
          <p className="lede">
            Ajuste uma vez. Toda oferta passa a usar estes números — e nada é enviado para fora do
            aparelho.
          </p>
        </div>
        <div className="intro-actions">
          <span className="saved-chip">
            <Check aria-hidden="true" />
            Salvo neste aparelho
          </span>
        </div>
      </header>

      <section className="panel cost-summary" aria-labelledby="cost-summary-title">
        <div className="cost-summary-head">
          <div>
            <span className="stat-label" id="cost-summary-title">
              Custo real por km
            </span>
            <strong className="cost-number">{formatBRL(total)}</strong>
            <p className="cost-caption">
              Combustível, desgaste e custo fixo somados. É o piso que cada quilômetro precisa pagar.
            </p>
          </div>
          <div className="cost-big-icon" aria-hidden="true">
            <Gauge />
          </div>
        </div>

        <div className="cost-stack" aria-hidden="true">
          <span className="stack-fuel" style={{ width: width(fuel) }} />
          <span className="stack-wear" style={{ width: width(wear) }} />
          <span className="stack-fixed" style={{ width: width(fixed) }} />
        </div>

        <div className="cost-legend">
          <CostLegendRow label="Combustível" value={fuel} kind="fuel" />
          <CostLegendRow label="Desgaste" value={wear} kind="wear" />
          <CostLegendRow label="Custo fixo" value={fixed} kind="fixed" />
        </div>
      </section>

      <div className="car-grid">
        <section className="panel" aria-labelledby="fuel-title">
          <PanelTitle icon={Fuel} title="Combustível" id="fuel-title">
            Média do carro e preço que você paga.
          </PanelTitle>
          <div className="field-pair">
            <NumberField
              id="consumption"
              label="Consumo médio"
              suffix="km/L"
              value={draft.consumption}
              onChange={(value) => update('consumption', value)}
              hint="Mistura cidade e estrada."
            />
            <NumberField
              id="fuel-price"
              label="Preço do combustível"
              prefix="R$"
              suffix="/L"
              value={draft.fuelPrice}
              onChange={(value) => update('fuelPrice', value)}
            />
          </div>
          <p className="derived-line">
            Combustível: <strong>{formatBRL(fuel)} por km</strong>
          </p>
        </section>

        <section className="panel wear-panel" aria-labelledby="wear-title">
          <PanelTitle icon={Wrench} title="Desgaste do carro" id="wear-title">
            Pneus, revisão e depreciação saem do seu bolso por km.
          </PanelTitle>

          <div className="segmented" role="group" aria-label="Como calcular o desgaste">
            <button
              type="button"
              className={profile.wearMode === 'direct' ? 'is-active' : ''}
              aria-pressed={profile.wearMode === 'direct'}
              onClick={() => changeMode('direct')}
            >
              Valor por km
            </button>
            <button
              type="button"
              className={profile.wearMode === 'parts' ? 'is-active' : ''}
              aria-pressed={profile.wearMode === 'parts'}
              onClick={() => changeMode('parts')}
            >
              Por componentes
            </button>
          </div>

          {profile.wearMode === 'direct' ? (
            <>
              <NumberField
                id="wear-per-km"
                label="Desgaste por km"
                prefix="R$"
                suffix="/km"
                value={draft.wearPerKm}
                onChange={(value) => update('wearPerKm', value)}
                hint="Inclua pneus, manutenção e depreciação."
              />
              <p className="derived-line">
                Desgaste: <strong>{formatBRL(wear)} por km</strong>
              </p>
            </>
          ) : (
            <>
              <div className="field-pair">
                <NumberField
                  id="tire-price"
                  label="Jogo de pneus"
                  prefix="R$"
                  value={draft.tirePrice}
                  onChange={(value) => update('tirePrice', value)}
                />
                <NumberField
                  id="tire-km"
                  label="Duração dos pneus"
                  suffix="km"
                  value={draft.tireKm}
                  onChange={(value) => update('tireKm', value)}
                />
              </div>
              <div className="field-pair">
                <NumberField
                  id="service-price"
                  label="Revisão"
                  prefix="R$"
                  value={draft.servicePrice}
                  onChange={(value) => update('servicePrice', value)}
                />
                <NumberField
                  id="service-km"
                  label="Intervalo da revisão"
                  suffix="km"
                  value={draft.serviceKm}
                  onChange={(value) => update('serviceKm', value)}
                />
              </div>
              <div className="field-pair">
                <NumberField
                  id="car-value"
                  label="Valor do carro"
                  prefix="R$"
                  value={draft.carValue}
                  onChange={(value) => update('carValue', value)}
                />
                <NumberField
                  id="depreciation"
                  label="Depreciação ao ano"
                  suffix="%"
                  value={draft.depreciation}
                  onChange={(value) => update('depreciation', value)}
                  hint="Usa o km/mês dos custos fixos."
                />
              </div>
              <p className="derived-line">
                Desgaste: <strong>{formatBRL(parts.total)} por km</strong>
              </p>
              <div className="wear-parts">
                <span>Pneus {formatBRL(parts.tires)}</span>
                <span>Revisão {formatBRL(parts.service)}</span>
                <span>Depreciação {formatBRL(parts.depreciation)}</span>
              </div>
            </>
          )}
        </section>

        <section className="panel" aria-labelledby="fixed-title">
          <PanelTitle icon={CalendarClock} title="Custos fixos" id="fixed-title">
            Parcela, aluguel, seguro e IPVA divididos pelos km do mês.
          </PanelTitle>
          <div className="field-pair">
            <NumberField
              id="fixed-monthly"
              label="Custo fixo mensal"
              prefix="R$"
              value={draft.fixedMonthly}
              onChange={(value) => update('fixedMonthly', value)}
              hint="Parcela ou aluguel, seguro e IPVA."
            />
            <NumberField
              id="km-per-month"
              label="Km por mês"
              suffix="km"
              value={draft.kmPerMonth}
              onChange={(value) => update('kmPerMonth', value)}
              hint="Quanto você roda em um mês comum."
            />
          </div>
          <p className="derived-line">
            Rateio: <strong>{formatBRL(fixed)} por km</strong>
          </p>
          {profile.kmPerMonth === 0 ? (
            <p className="inline-warning">
              Sem km/mês o custo fixo não entra na conta. Informe sua média para não subestimar a
              corrida.
            </p>
          ) : null}
        </section>

        <section className="panel" aria-labelledby="app-title">
          <PanelTitle icon={Percent} title="Aplicativo" id="app-title">
            Percentual que o aplicativo desconta do valor bruto.
          </PanelTitle>
          <NumberField
            id="commission"
            label="Comissão do aplicativo"
            suffix="%"
            value={draft.commission}
            onChange={(value) => update('commission', value)}
            hint="Máximo de 100%."
          />
          <div className="take-home">
            <div className="take-home-head">
              <Smartphone aria-hidden="true" />
              <strong>
                {formatPercent(takeHome)} fica com você
              </strong>
            </div>
            <div className="take-home-bar" aria-hidden="true">
              <span className="take-home-driver" style={{ width: `${takeHome}%` }} />
            </div>
            <p>
              De cada R$ 100,00, o app leva {formatBRL(commission)} e você recebe{' '}
              {formatBRL(takeHome)}.
            </p>
          </div>
        </section>
      </div>

      <p className="auto-save-note">
        <Check aria-hidden="true" />
        Tudo é salvo automaticamente neste navegador. Ao limpar os dados do site, o perfil volta ao
        padrão.
      </p>
    </div>
  )
}
