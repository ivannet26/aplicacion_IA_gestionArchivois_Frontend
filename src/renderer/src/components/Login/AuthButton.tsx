import { ArrowRight, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'

interface AuthButtonProps {
  children: ReactNode
  type?: 'button' | 'submit'
  onClick?: () => void
  loading?: boolean
  disabled?: boolean
  withArrow?: boolean
}

export default function AuthButton({
  children,
  type = 'submit',
  onClick,
  loading = false,
  disabled = false,
  withArrow = false
}: AuthButtonProps): React.JSX.Element {
  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className="tactile-btn vol-accent-dark flex h-[clamp(44px,5.4vh,54px)] w-full cursor-pointer items-center justify-center rounded-full text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
          Procesando...
        </span>
      ) : (
        <span className="flex items-center gap-2">
          {children}
          {withArrow && <ArrowRight size={17} strokeWidth={2.3} aria-hidden="true" />}
        </span>
      )}
    </button>
  )
}
