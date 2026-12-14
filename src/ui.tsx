import { Minus, Plus } from 'lucide-react'
import type { Verdict } from './ride'

interface NumberFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  prefix?: string
  suffix?: string
  hint?: string
  placeholder?: string
  autoFocus?: boolean
  required?: boolean
  className?: string
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
  hint,
  placeholder,
  autoFocus,
  required,
  className,
}: NumberFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div className={['field', className].filter(Boolean).join(' ')}>
      <label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <div className="input-shell">
        {prefix ? <span className="affix">{prefix}</span> : null}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="next"
          value={value}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          aria-describedby={hintId}
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => event.currentTarget.select()}
        />
        {suffix ? <span className="affix affix-end">{suffix}</span> : null}
      </div>
      {hint ? (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

interface StepperProps {
  label: string
  value: string
  onMinus: () => void
  onPlus: () => void
  minusLabel: string
  plusLabel: string
  canMinus?: boolean
  canPlus?: boolean
  hint?: string
}

export function Stepper({
  label,
  value,
  onMinus,
  onPlus,
  minusLabel,
  plusLabel,
  canMinus = true,
  canPlus = true,
  hint,
}: StepperProps) {
  return (
    <div className="stepper-row">
      <div className="stepper-copy">
        <span className="stepper-label">{label}</span>
        <strong className="stepper-value">{value}</strong>
        {hint ? <span className="stepper-hint">{hint}</span> : null}
      </div>
      <div className="stepper-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={onMinus}
          disabled={!canMinus}
          aria-label={minusLabel}
        >
          <Minus aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onPlus}
          disabled={!canPlus}
          aria-label={plusLabel}
        >
          <Plus aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export const verdictCopy: Record<Verdict, { label: string; hint: string }> = {
  good: {
    label: 'Vale a pena',
    hint: 'Sobra acima do custo. Pode aceitar.',
  },
  tight: {
    label: 'No limite',
    hint: 'Paga os custos, mas a margem é curta.',
  },
  loss: {
    label: 'Prejuízo',
    hint: 'A oferta não cobre os custos desta corrida.',
  },
}
