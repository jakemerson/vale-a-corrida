import {
  Check,
  ClipboardList,
  Clock3,
  Copy,
  Gauge,
  Plus,
  Route,
  Share2,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  buildShareText,
  formatBRL,
  formatDuration,
  formatNumber,
  goalStatus,
  parseNumber,
  type DaySummary,
  type RideRecord,
} from '../ride'
import { numberToInput } from '../model'
import { NumberField } from '../ui'

interface DayScreenProps {
  rides: RideRecord[]
  summary: DaySummary
  goal: number
  onGoalChange: (goal: number) => void
  onRemove: (id: string) => void
  onNewRide: () => void
  onNotify: (message: string) => void
}

function timeOf(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '--:--'
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = value
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const copied = document.execCommand('copy')
      area.remove()
      return copied
    } catch {
      return false
    }
  }
}

export default function DayScreen({
  rides,
  summary,
  goal,
  onGoalChange,
  onRemove,
  onNewRide,
  onNotify,
}: DayScreenProps) {
  const [goalDraft, setGoalDraft] = useState(() => (goal > 0 ? numberToInput(goal) : ''))
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2200)
    return () => window.clearTimeout(timer)
  }, [copied])

  const status = goalStatus(goal, summary.profit)
  const progressPercent = Math.max(0, Math.min(100, status.percent))
  const dateLabel = useMemo(() => {
    const label = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    })
    return label.charAt(0).toUpperCase() + label.slice(1)
  }, [])

  const shareText = buildShareText(rides, goal, new Date())
  const canShare = typeof navigator.share === 'function'

  function changeGoal(value: string) {
    setGoalDraft(value)
    onGoalChange(parseNumber(value))
  }

  async function handleShare() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Vale a Corrida', text: shareText })
        onNotify('Resumo compartilhado.')
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    const copiedNow = await copyText(shareText)
    if (copiedNow) {
      setCopied(true)
      onNotify('Resumo copiado. Cole no WhatsApp.')
    } else {
      onNotify('Não foi possível copiar. Selecione o resumo e copie manualmente.')
    }
  }

  return (
    <div className="day-page">
      <header className="page-intro">
        <div className="intro-copy">
          <p className="kicker">
            <span className="kicker-mark" aria-hidden="true" />
            {dateLabel}
          </p>
          <h1>Seu dia em números.</h1>
          <p className="lede">
            Cada corrida entra aqui com o lucro calculado na hora. A meta mostra se o dia já pagou o
            esforço.
          </p>
        </div>
        <div className="intro-actions">
          <button type="button" className="btn btn-primary btn-inline" onClick={onNewRide}>
            <Plus aria-hidden="true" />
            Nova corrida
          </button>
        </div>
      </header>

      <section className="panel goal-panel" aria-labelledby="goal-title">
        <div className="goal-head">
          <div>
            <h2 id="goal-title">Meta de lucro do dia</h2>
            <p>O progresso usa o lucro depois de todos os custos.</p>
          </div>
          <NumberField
            id="goal"
            label="Meta"
            prefix="R$"
            placeholder="200"
            value={goalDraft}
            onChange={changeGoal}
            className="goal-field"
          />
        </div>

        <div className="goal-amount">
          <strong>{formatBRL(summary.profit)}</strong>
          <span>{goal > 0 ? `de ${formatBRL(goal)}` : 'sem meta definida'}</span>
        </div>

        <div
          className="progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressPercent)}
          aria-label="Progresso da meta diária"
        >
          <span
            className="progress-fill"
            data-reached={status.reached ? 'true' : 'false'}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <p className={`goal-foot ${status.reached ? 'is-reached' : ''}`} aria-live="polite">
          {goal <= 0
            ? 'Defina uma meta para acompanhar o dia.'
            : status.reached
              ? `Meta batida. Sobraram ${formatBRL(summary.profit - goal)} acima da meta.`
              : `Faltam ${formatBRL(status.remaining)} para bater a meta.`}
        </p>
      </section>

      <section aria-labelledby="stats-title" className="stats-section">
        <h2 className="sr-only" id="stats-title">
          Totais do dia
        </h2>
        <div className="stats-grid">
          <article className="stat-card stat-main">
            <span className="stat-icon" aria-hidden="true">
              <Wallet />
            </span>
            <span className="stat-label">Lucro do dia</span>
            <strong className={`stat-value ${summary.profit < 0 ? 'is-loss' : ''}`}>
              {formatBRL(summary.profit)}
            </strong>
            <span className="stat-note">
              {summary.count} {summary.count === 1 ? 'corrida' : 'corridas'} no dia
            </span>
          </article>
          <article className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <Route />
            </span>
            <span className="stat-label">Km rodados</span>
            <strong className="stat-value">
              {formatNumber(summary.km)}
              <span className="stat-unit">km</span>
            </strong>
            <span className="stat-note">lucro de {formatBRL(summary.profitPerKm)}/km</span>
          </article>
          <article className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <Clock3 />
            </span>
            <span className="stat-label">Tempo ao volante</span>
            <strong className="stat-value stat-value-small">{formatDuration(summary.minutes)}</strong>
            <span className="stat-note">{formatBRL(summary.profitPerHour)}/h</span>
          </article>
          <article className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <ClipboardList />
            </span>
            <span className="stat-label">Ticket médio</span>
            <strong className="stat-value stat-value-small">{formatBRL(summary.averageTicket)}</strong>
            <span className="stat-note">receita de {formatBRL(summary.gross)}</span>
          </article>
        </div>
      </section>

      <div className="day-lower">
        <section className="panel rides-panel" aria-labelledby="rides-title">
          <div className="panel-heading">
            <div>
              <h2 id="rides-title">Corridas de hoje</h2>
              <p>
                {summary.count === 0
                  ? 'Nenhuma corrida registrada ainda.'
                  : `${summary.count} ${summary.count === 1 ? 'corrida' : 'corridas'}, da mais recente para a mais antiga.`}
              </p>
            </div>
            <span className="count-chip">{summary.count}</span>
          </div>

          {rides.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">
                <Gauge />
              </span>
              <h3>Comece pela próxima oferta</h3>
              <p>
                Calcule uma corrida, veja o lucro real e toque em <strong>Adicionar corrida</strong>{' '}
                para começar o dia.
              </p>
              <button type="button" className="btn btn-primary btn-inline" onClick={onNewRide}>
                <Plus aria-hidden="true" />
                Calcular uma oferta
              </button>
            </div>
          ) : (
            <ul className="ride-list">
              {rides.map((ride) => {
                const time = timeOf(ride.createdAt)
                return (
                  <li key={ride.id} className="ride-item">
                    <span className="ride-time">{time}</span>
                    <div className="ride-main">
                      <strong>{formatBRL(ride.result.grossFare)}</strong>
                      <span>
                        {formatNumber(ride.result.totalKm)} km ·{' '}
                        {formatDuration(ride.result.minutes)}
                      </span>
                    </div>
                    <div
                      className={`ride-profit ${ride.result.profit < 0 ? 'is-loss' : ''}`}
                    >
                      <span>{ride.result.profit < 0 ? 'Prejuízo' : 'Lucro'}</span>
                      <strong>{formatBRL(ride.result.profit)}</strong>
                    </div>
                    <button
                      type="button"
                      className="icon-btn danger-btn"
                      onClick={() => onRemove(ride.id)}
                      aria-label={`Remover corrida das ${time} de ${formatBRL(ride.result.grossFare)}`}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <aside className="panel share-panel" aria-labelledby="share-title">
          <div className="panel-heading">
            <div>
              <h2 id="share-title">Resumo do dia</h2>
              <p>Um texto pronto para colar no WhatsApp ou nas notas.</p>
            </div>
            <span className="panel-icon" aria-hidden="true">
              <Share2 />
            </span>
          </div>

          <dl className="share-ledger">
            <div>
              <dt>Corridas</dt>
              <dd>{summary.count}</dd>
            </div>
            <div>
              <dt>Receita bruta</dt>
              <dd>{formatBRL(summary.gross)}</dd>
            </div>
            <div>
              <dt>Custos</dt>
              <dd>{summary.cost > 0 ? `− ${formatBRL(summary.cost)}` : formatBRL(0)}</dd>
            </div>
            <div className="share-total">
              <dt>Lucro</dt>
              <dd>{formatBRL(summary.profit)}</dd>
            </div>
          </dl>

          <button
            type="button"
            className={`btn btn-secondary ${copied ? 'is-done' : ''}`}
            onClick={handleShare}
            disabled={rides.length === 0}
          >
            {copied ? (
              <Check aria-hidden="true" />
            ) : canShare ? (
              <Share2 aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            {copied ? 'Resumo copiado' : canShare ? 'Compartilhar resumo' : 'Copiar resumo'}
          </button>
          <p className="share-note">
            {goal > 0 && !status.reached
              ? `Faltam ${formatBRL(status.remaining)} da meta.`
              : 'Seus dados nunca saem deste navegador.'}
          </p>
        </aside>
      </div>
    </div>
  )
}
