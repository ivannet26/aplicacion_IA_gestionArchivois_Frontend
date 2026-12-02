interface AuthHeaderProps {
  title: string
  subtitle: string
}

export default function AuthHeader({ title, subtitle }: AuthHeaderProps): React.JSX.Element {
  return (
    <header>
      <div className="h-1 w-14 rounded-full bg-emerald-500" />
      <h1 className="mt-[clamp(12px,2vh,22px)] text-[clamp(26px,3.2vh,34px)] font-bold leading-tight tracking-tight text-white">
        {title}
      </h1>
      <p className="mt-1.5 text-[clamp(13.5px,1.6vh,15.5px)] text-muted">{subtitle}</p>
    </header>
  )
}
