import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import logoVertical from '@renderer/img/vertical_logo_sin_fondo.png'
import DecorLines from './DecorLines'

interface AuthCardProps {
  children: ReactNode
  onBack?: () => void
}

export default function AuthCard({ children, onBack }: AuthCardProps): React.JSX.Element {
  return (
    <div
      className="relative h-[calc(100vh-64px)] max-h-[860px] w-full max-w-[510px] overflow-hidden rounded-[28px] border border-[var(--border-tonal)] shadow-[0_35px_90px_-25px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:w-[500px]"
      style={{
        background: 'var(--auth-card-bg)'
      }}
    >
      <DecorLines variant="card" />

      <div className="auth-scroll relative z-10 flex h-full flex-col justify-between overflow-y-auto px-10 py-[clamp(20px,3.5vh,38px)] sm:px-12">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver al inicio de sesión"
            className="tactile-btn vol-pill-dark mb-1 flex w-fit cursor-pointer items-center gap-1 rounded-full py-1 pl-2 pr-3 text-xs font-medium text-white/80 hover:text-white"
          >
            <ChevronLeft size={15} strokeWidth={2.5} />
            Volver
          </button>
        )}

        <div className="flex shrink-0 justify-center pt-[clamp(2px,1vh,12px)]">
          <img
            src={logoVertical}
            alt="GM Ingenieros y Consultores"
            draggable={false}
            className="h-auto w-[clamp(195px,27vh,285px)] object-contain transition-all duration-200"
          />
        </div>

        <div className="my-auto pt-[clamp(8px,1.8vh,20px)]">{children}</div>
      </div>
    </div>
  )
}
