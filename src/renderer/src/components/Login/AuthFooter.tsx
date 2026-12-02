interface AuthFooterProps {
  question: string
  actionLabel: string
  onAction: () => void
}

export default function AuthFooter({
  question,
  actionLabel,
  onAction
}: AuthFooterProps): React.JSX.Element {
  return (
    <p className="text-center text-[13px] text-white/55">
      {question}{' '}
      <button
        type="button"
        onClick={onAction}
        className="cursor-pointer font-semibold text-emerald-400 transition hover:text-emerald-300"
      >
        {actionLabel}
      </button>
    </p>
  )
}
