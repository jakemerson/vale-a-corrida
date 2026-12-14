import {
  CarFront,
  CheckCircle2,
  Moon,
  Route,
  Sun,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { formatBRL, summarizeRides, type RideOffer, type RideResult } from './ride'
import {
  createRideId,
  isToday,
  loadGoal,
  loadProfile,
  loadRides,
  loadTheme,
  saveGoal,
  saveProfile,
  saveRides,
  saveTheme,
  type Theme,
} from './storage'
import { EMPTY_OFFER, type OfferDraft, type Tab } from './model'
import CalculateScreen from './screens/Calculate'
import DayScreen from './screens/Day'
import VehicleScreen from './screens/Vehicle'

interface TabItem {
  id: Tab
  label: string
  icon: LucideIcon
}

const TABS: readonly TabItem[] = [
  { id: 'corrida', label: 'Corrida', icon: Route },
  { id: 'dia', label: 'Meu dia', icon: Wallet },
  { id: 'carro', label: 'Carro', icon: CarFront },
]

interface ToastAction {
  label: string
  onClick: () => void
}

interface ToastState {
  id: number
  message: string
  action?: ToastAction
}

export default function App() {
  const [profile, setProfile] = useState(loadProfile)
  const [rides, setRides] = useState(() => loadRides().filter((ride) => isToday(ride.createdAt)))
  const [goal, setGoal] = useState(loadGoal)
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [tab, setTab] = useState<Tab>('corrida')
  const [offer, setOffer] = useState<OfferDraft>(EMPTY_OFFER)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    saveProfile(profile)
  }, [profile])

  useEffect(() => {
    saveRides(rides)
  }, [rides])

  useEffect(() => {
    saveGoal(goal)
  }, [goal])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    saveTheme(theme)
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = theme === 'dark' ? '#101813' : '#eef1e9'
  }, [theme])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [tab])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.action ? 5000 : 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const todayRides = useMemo(() => rides.filter((ride) => isToday(ride.createdAt)), [rides])
  const summary = useMemo(() => summarizeRides(todayRides), [todayRides])

  function notify(message: string, action?: ToastAction) {
    setToast({ id: Date.now(), message, action })
  }

  function handleAddRide(rideOffer: RideOffer, result: RideResult) {
    const ride = {
      id: createRideId(),
      createdAt: new Date().toISOString(),
      offer: rideOffer,
      result,
    }
    setRides((previous) => [ride, ...previous.filter((item) => isToday(item.createdAt))])
    notify(
      result.profit < 0
        ? `Corrida adicionada. Prejuízo de ${formatBRL(Math.abs(result.profit))}.`
        : `Corrida adicionada. Lucro de ${formatBRL(result.profit)}.`,
    )
  }

  function handleRemoveRide(id: string) {
    const ride = todayRides.find((item) => item.id === id)
    if (!ride) return
    setRides((previous) => previous.filter((item) => item.id !== id))
    notify('Corrida removida do dia.', {
      label: 'Desfazer',
      onClick: () => {
        setRides((previous) =>
          [ride, ...previous.filter((item) => isToday(item.createdAt))].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        )
        notify('Corrida restaurada.')
      },
    })
  }

  function openNewRide() {
    setTab('corrida')
    window.requestAnimationFrame(() => document.getElementById('fare')?.focus())
  }

  const navButtons = (context: 'header' | 'bottom') =>
    TABS.map((item) => {
      const Icon = item.icon
      const active = tab === item.id
      return (
        <button
          key={item.id}
          type="button"
          className={`${context === 'header' ? 'nav-button' : 'bottom-button'} ${active ? 'is-active' : ''}`}
          aria-current={active ? 'page' : undefined}
          onClick={() => setTab(item.id)}
        >
          <Icon aria-hidden="true" />
          <span>{item.label}</span>
        </button>
      )
    })

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>

      <header className="site-header">
        <div className="shell header-inner">
          <button type="button" className="brand" onClick={() => setTab('corrida')}>
            <span className="brand-mark" aria-hidden="true">
              <Route />
            </span>
            <span className="brand-copy">
              <strong>Vale a Corrida</strong>
              <span>decida antes de aceitar</span>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Seções do aplicativo">
            {navButtons('header')}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn theme-btn"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              title={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            >
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main id="conteudo" className="shell app-main" tabIndex={-1}>
        {tab === 'corrida' ? (
          <CalculateScreen
            profile={profile}
            offer={offer}
            summary={summary}
            onOfferChange={setOffer}
            onAddRide={handleAddRide}
            onOpenDay={() => setTab('dia')}
            onOpenCar={() => setTab('carro')}
          />
        ) : null}
        {tab === 'dia' ? (
          <DayScreen
            rides={todayRides}
            summary={summary}
            goal={goal}
            onGoalChange={setGoal}
            onRemove={handleRemoveRide}
            onNewRide={openNewRide}
            onNotify={notify}
          />
        ) : null}
        {tab === 'carro' ? <VehicleScreen profile={profile} onChange={setProfile} /> : null}
      </main>

      <footer className="site-footer shell">
        <p>
          <strong>Vale a Corrida</strong> — cálculo local, sem cadastro, sem servidor. Perfil,
          corridas e meta ficam apenas neste navegador.
        </p>
        <p className="footer-hint">Estimativa para decidir. Confira seus custos reais de vez em quando.</p>
      </footer>

      <nav className="bottom-nav" aria-label="Seções do aplicativo">
        {navButtons('bottom')}
      </nav>

      {toast ? (
        <div className="toast" role="status" aria-live="polite" key={toast.id}>
          <CheckCircle2 aria-hidden="true" />
          <span>{toast.message}</span>
          {toast.action ? (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                toast.action?.onClick()
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
