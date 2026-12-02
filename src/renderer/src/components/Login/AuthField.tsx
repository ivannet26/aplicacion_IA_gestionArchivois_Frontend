import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface AuthFieldProps {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  icon: LucideIcon
  placeholder?: string
  value: string
  onChange: (value: string) => void
  autoComplete?: string
  autoFocus?: boolean
  disabled?: boolean
  error?: string
}

export default function AuthField({
  id,
  label,
  type = 'text',
  icon: Icon,
  placeholder,
  value,
  onChange,
  autoComplete,
  autoFocus,
  disabled,
  error
}: AuthFieldProps): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type
  const errorId = error ? `${id}-error` : undefined

  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange(event.target.value)
  }

  function togglePasswordVisibility(): void {
    setShowPassword((previous) => !previous)
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>

      <div className="relative">
        <Icon
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/45"
        />

        <input
          id={id}
          name={id}
          type={inputType}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={`vol-well-dark h-[clamp(44px,5.4vh,54px)] w-full rounded-full pl-11 text-[14.5px] text-ink outline-none placeholder:text-white/40 ${
            error ? '!border-red-400/70 focus:!border-red-400 focus:ring-2 focus:ring-red-400/15' : ''
          } ${isPassword ? 'pr-11' : 'pr-4'}`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={togglePasswordVisibility}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white/55 transition hover:bg-white/[0.08] hover:text-white"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} className="text-[11.5px] leading-tight text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
