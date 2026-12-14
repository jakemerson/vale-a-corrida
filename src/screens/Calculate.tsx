import {
  Check,
  CircleDollarSign,
  Gauge,
  Plus,
  Route,
  SlidersHorizontal,
  TrendingDown,
  TriangleAlert,
  Wrench,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  calculateRide,
  formatBRL,
  formatDuration,
  formatNumber,
  formatPercent,
  GOOD_MARGIN,
  type DaySummary,
  type RideOffer,
  type RideResult,
  type VehicleProfile,
  type Verdict,
} from '../ride'
import { canAddOffer, EMPTY_OFFER, hasOffer, offerFromDraft, type OfferDraft } from '../model'
import { NumberField, Stepper, verdictCopy } from '../ui'

interface CalculateScreenProps {
  profile: VehicleProfile
  offer: OfferDraft
  summary: DaySummary
  onOfferChange: (offer: OfferDraft) => void
  onAddRide: (offer: RideOffer, result: RideResult) => void
  onOpenDay: () => void
  onOpenCar: () => void
}

function VerdictIcon({ verdict }: { verdict: Verdict }) {
  if (verdict === 'good') return <Check aria-hidden="true" />
  if (verdict === 'tight') return <TriangleAlert aria-hidden="true" />
  return <TrendingDown aria-hidden="true" />
}

function LedgerRow({
  label,
  value,
  strong,
  muted,
}: {
  label: string
  value: string
  strong?: boolean
  muted?: boolean
}) {
  return (
    <div className={['ledger-row', strong ? 'is-strong' : '', muted ? 'is-muted' : ''].join(' ')}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
    </div>
  )
}

function VerdictPanel({
  result,
  ready,
  totalKm,
}: {
  result: RideResult
  ready: boolean
  totalKm: number
}) {
  if (!ready) {
    return (
      <article className="verdict" id="veredito" data-verdict="idle" aria-label="Resultado da oferta">
        <span className="meter-ticks" aria-hidden="true" />
        <div className="verdict-empty">
          <span className="verdict-empty-icon">
            <Gauge aria-hidden="true" />
          </span>
          <p className="verdict-eyebrow">A resposta aparece aqui</p>
          <p className="verdict-number verdict-number-idle">R$ 0,00</p>
          <p className="verdict-hint">
            Preencha o valor da oferta para ver o lucro real depois de comissão, combustível,
            desgaste e custo fixo.
          </p>
        </div>
      </article>
    )
  }

  const copy = verdictCopy[result.verdict]
  const isLoss = result.profit < 0

  return (
    <article
      className="verdict"
      id="veredito"
      data-verdict={result.verdict}
      aria-label="Resultado da oferta"
    >
      <span className="meter-ticks" aria-hidden="true" />
      <div className="verdict-head">
        <div>
          <p className="verdict-eyebrow">{isLoss ? 'Prejuízo nesta corrida' : 'Lucro desta corrida'}</p>
          <p className="verdict-number">{formatBRL(result.profit)}</p>
        </div>
        <span className={`verdict-badge verdict-badge-${result.verdict}`}>
          <VerdictIcon verdict={result.verdict} />
          {copy.label}
        </span>
      </div>
      <p className="verdict-hint">{copy.hint}</p>

      <dl className="ledger">
        <LedgerRow label="Oferta bruta" value={formatBRL(result.grossFare)} />
        <LedgerRow
          label={`Comissão do app (${formatPercent(result.commissionPct)})`}
          value={`− ${formatBRL(result.commission)}`}
        />
        <LedgerRow label="Recebido líquido" value={formatBRL(result.netRevenue)} strong />
        <LedgerRow
          label={`Combustível · ${formatNumber(result.totalKm)} km`}
          value={`− ${formatBRL(result.fuelCost)}`}
          muted
        />
        <LedgerRow label="Desgaste do carro" value={`− ${formatBRL(result.wearCost)}`} muted />
        <LedgerRow label="Custo fixo rateado" value={`− ${formatBRL(result.fixedCost)}`} muted />
      </dl>

      <div className="verdict-metrics">
        <Metric label="Lucro por km" value={formatBRL(result.profitPerKm)} />
        <Metric label="Lucro por hora" value={formatBRL(result.profitPerHour)} />
        <Metric
          label="Equilíbrio"
          value={result.breakEvenFare === null ? '—' : formatBRL(result.breakEvenFare)}
        />
      </div>

      {result.breakEvenFare === null ? (
        <p className="verdict-foot">Com 100% de comissão não existe tarifa de equilíbrio.</p>
      ) : totalKm > 0 ? (
        <p className="verdict-foot">
          Abaixo de <strong>{formatBRL(result.breakEvenFare)}</strong> esta oferta dá prejuízo.
        </p>
      ) : (
        <p className="verdict-foot">Informe os km da viagem para incluir combustível e desgaste.</p>
      )}

      <span className="sr-only" aria-live="polite">
        {`Lucro de ${formatBRL(result.profit)}. ${copy.label}.`}
      </span>
    </article>
  )
}

function CostComparison({ result }: { result: RideResult }) {
  const max = Math.max(result.costPerKm, result.netPerKm, 0.01)
  const costWidth = Math.min(100, (result.costPerKm / max) * 100)
  const netWidth = Math.min(100, (result.netPerKm / max) * 100)
  const profit = result.profitPerKm

  return (
    <section className="panel compare-panel" aria-labelledby="compare-title">
      <div className="panel-heading">
        <div>
          <h2 id="compare-title">Custo por km</h2>
          <p>O que entra e o que sobra em cada quilômetro.</p>
        </div>
      </div>
      <div className="compare-bars">
        <div className="compare-row">
          <div className="compare-labels">
            <span>Custo total</span>
            <strong>{formatBRL(result.costPerKm)}/km</strong>
          </div>
          <div className="bar-track">
            <span className="bar-fill bar-cost" style={{ width: `${costWidth}%` }} />
          </div>
        </div>
        <div className="compare-row">
          <div className="compare-labels">
            <span>Recebido líquido</span>
            <strong>{formatBRL(result.netPerKm)}/km</strong>
          </div>
          <div className="bar-track">
            <span className="bar-fill bar-net" style={{ width: `${netWidth}%` }} />
          </div>
        </div>
      </div>
      <p className={`compare-result ${profit < 0 ? 'is-loss' : ''}`}>
        {profit < 0
          ? `Faltam ${formatBRL(Math.abs(profit))} por km para cobrir os custos.`
          : `Sobram ${formatBRL(profit)} por km depois de todos os custos.`}
        <span className="compare-note">
          Margem de referência para valer a pena: {formatPercent(GOOD_MARGIN * 100)} do custo por km.
        </span>
      </p>
    </section>
  )
}

interface SimulatorProps {
  profile: VehicleProfile
  offer: RideOffer
  baseResult: RideResult
}

function Simulator({ profile, offer, baseResult }: SimulatorProps) {
  const [fareDelta, setFareDelta] = useState(0)
  const [kmDelta, setKmDelta] = useState(0)
  const [minuteDelta, setMinuteDelta] = useState(0)

  const simulated = useMemo(
    () => ({
      fare: Math.max(0, offer.fare + fareDelta),
      pickupKm: offer.pickupKm,
      tripKm: Math.max(0, offer.tripKm + kmDelta),
      minutes: Math.max(0, offer.minutes + minuteDelta),
    }),
    [offer, fareDelta, kmDelta, minuteDelta],
  )
  const result = calculateRide(profile, simulated)
  const difference = result.profit - baseResult.profit
  const hasChanges = fareDelta !== 0 || kmDelta !== 0 || minuteDelta !== 0

  function reset() {
    setFareDelta(0)
    setKmDelta(0)
    setMinuteDelta(0)
  }

  return (
    <section className="panel sim-panel" aria-labelledby="sim-title">
      <div className="panel-heading">
        <div>
          <h2 id="sim-title">E se?</h2>
          <p>Mude a oferta sem perder os números originais.</p>
        </div>
        <span className="panel-icon" aria-hidden="true">
          <SlidersHorizontal />
        </span>
      </div>

      <div className="sim-result">
        <div>
          <span className="sim-label">Lucro simulado</span>
          <strong className={`sim-value ${result.profit < 0 ? 'is-loss' : ''}`}>
            {formatBRL(result.profit)}
          </strong>
        </div>
        <span
          className={`sim-delta ${difference < 0 ? 'is-loss' : difference === 0 ? 'is-zero' : ''}`}
        >
          {difference === 0
            ? 'sem mudança'
            : `${difference > 0 ? '+' : ''}${formatBRL(difference)} vs. oferta`}
        </span>
      </div>

      <div className="stepper-list">
        <Stepper
          label="Valor"
          value={formatBRL(simulated.fare)}
          onMinus={() => setFareDelta((value) => Math.max(-offer.fare, value - 1))}
          onPlus={() => setFareDelta((value) => value + 1)}
          minusLabel="Diminuir valor em 1 real"
          plusLabel="Aumentar valor em 1 real"
          canMinus={simulated.fare >= 1}
        />
        <Stepper
          label="Distância"
          value={`${formatNumber(result.totalKm)} km`}
          onMinus={() => setKmDelta((value) => Math.max(-offer.tripKm, value - 1))}
          onPlus={() => setKmDelta((value) => value + 1)}
          minusLabel="Diminuir distância em 1 quilômetro"
          plusLabel="Aumentar distância em 1 quilômetro"
          canMinus={result.totalKm >= 1}
        />
        <Stepper
          label="Tempo"
          value={formatDuration(simulated.minutes)}
          onMinus={() => setMinuteDelta((value) => Math.max(-offer.minutes, value - 5))}
          onPlus={() => setMinuteDelta((value) => value + 5)}
          minusLabel="Diminuir tempo em 5 minutos"
          plusLabel="Aumentar tempo em 5 minutos"
          canMinus={simulated.minutes >= 5}
        />
      </div>

      {hasChanges ? (
        <button type="button" className="text-btn" onClick={reset}>
          Voltar à oferta original
        </button>
      ) : (
        <p className="sim-foot">Toque em − ou + para testar outro cenário.</p>
      )}
    </section>
  )
}

export default function CalculateScreen({
  profile,
  offer,
  summary,
  onOfferChange,
  onAddRide,
  onOpenDay,
  onOpenCar,
}: CalculateScreenProps) {
  const [justAdded, setJustAdded] = useState(false)

  useEffect(() => {
    if (!justAdded) return
    const timer = window.setTimeout(() => setJustAdded(false), 2200)
    return () => window.clearTimeout(timer)
  }, [justAdded])

  const numbers = offerFromDraft(offer)
  const result = calculateRide(profile, numbers)
  const ready = hasOffer(offer)
  const addable = canAddOffer(offer)
  const totalKm = numbers.pickupKm + numbers.tripKm

  function update(patch: Partial<OfferDraft>) {
    onOfferChange({ ...offer, ...patch })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!addable) return
    onAddRide(numbers, result)
    onOfferChange(EMPTY_OFFER)
    setJustAdded(true)
    window.requestAnimationFrame(() => document.getElementById('fare')?.focus())
  }

  return (
    <div className="calc-page">
      <header className="page-intro">
        <div className="intro-copy">
          <p className="kicker">
            <span className="kicker-mark" aria-hidden="true" />
            Oferta na tela
          </p>
          <h1>Essa corrida paga a conta?</h1>
          <p className="lede">
            Digite o que o aplicativo ofereceu. A conta desconta comissão, combustível, desgaste e o
            custo fixo do seu carro.
          </p>
        </div>
        <div className="intro-actions">
          <button type="button" className="ghost-btn" onClick={onOpenCar}>
            <Wrench aria-hidden="true" />
            Ajustar carro
          </button>
          {summary.count > 0 ? (
            <button
              type="button"
              className={`day-chip ${summary.profit < 0 ? 'is-loss' : ''}`}
              onClick={onOpenDay}
            >
              <CircleDollarSign aria-hidden="true" />
              <span>
                Hoje: <strong>{formatBRL(summary.profit)}</strong>
                {summary.profit < 0 ? ' de prejuízo' : ' de lucro'}
              </span>
            </button>
          ) : null}
        </div>
      </header>

      <div className="calc-grid">
        <section aria-labelledby="offer-title">
          <form className="panel offer-panel" onSubmit={handleSubmit}>
            <div className="panel-heading">
              <div>
                <h2 id="offer-title">Sua oferta</h2>
                <p>Valores como aparecem no aplicativo.</p>
              </div>
              <span className="commission-chip">
                {formatPercent(profile.commissionPct)} comissão
              </span>
            </div>

            <div className="offer-fields">
              <NumberField
                id="fare"
                label="Valor bruto"
                prefix="R$"
                placeholder="14,00"
                value={offer.fare}
                onChange={(fare) => update({ fare })}
                required
              />

              <div className="field-pair">
                <NumberField
                  id="pickup-km"
                  label="Até o passageiro"
                  suffix="km"
                  placeholder="1,5"
                  hint="Opcional"
                  value={offer.pickupKm}
                  onChange={(pickupKm) => update({ pickupKm })}
                />
                <NumberField
                  id="trip-km"
                  label="Km da viagem"
                  suffix="km"
                  placeholder="8,0"
                  value={offer.tripKm}
                  onChange={(tripKm) => update({ tripKm })}
                />
              </div>

              <NumberField
                id="minutes"
                label="Tempo total"
                suffix="min"
                placeholder="18"
                hint="Inclua a ida até o passageiro."
                value={offer.minutes}
                onChange={(minutes) => update({ minutes })}
              />
            </div>

            <div className="distance-note">
              <Route aria-hidden="true" />
              <span>
                Distância total: <strong>{formatNumber(totalKm)} km</strong>. Combustível e desgaste
                contam ida e viagem.
              </span>
            </div>

            {ready ? (
              <div className="live-result" data-verdict={result.verdict}>
                <span className="live-dot" aria-hidden="true" />
                <span className="live-label">{verdictCopy[result.verdict].label}</span>
                <strong className="live-profit">{formatBRL(result.profit)}</strong>
                <span className="live-rate">{formatBRL(result.profitPerHour)}/h</span>
              </div>
            ) : null}

            <button
              type="submit"
              className={`btn btn-primary btn-add ${justAdded ? 'is-done' : ''}`}
              disabled={!addable}
            >
              {justAdded ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
              {justAdded ? 'Corrida adicionada' : 'Adicionar corrida'}
            </button>
            <p className="add-hint" aria-live="polite">
              {addable
                ? 'A corrida entra no seu dia com o resultado calculado agora.'
                : 'Informe o valor e ao menos os km da viagem para adicionar.'}
            </p>
          </form>
        </section>

        <aside className="calc-side" aria-label="Resultado e simulação">
          <VerdictPanel result={result} ready={ready} totalKm={totalKm} />
          {ready ? <Simulator profile={profile} offer={numbers} baseResult={result} /> : null}
          {ready && totalKm > 0 ? <CostComparison result={result} /> : null}
        </aside>
      </div>
    </div>
  )
}
