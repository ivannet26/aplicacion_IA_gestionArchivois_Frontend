interface SettingsSwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  isLight: boolean
  label: string
}

export default function SettingsSwitch({
  checked,
  onChange,
  isLight,
  label
}: SettingsSwitchProps): React.JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`tactile-btn relative inline-flex h-[26px] w-[46px] shrink-0 cursor-pointer items-center rounded-full p-[2px] transition-[background,border-color,box-shadow,transform] duration-200 ease-[var(--ease-drawer)] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
        checked
          ? isLight
            ? 'vol-accent-light'
            : 'vol-accent-dark'
          : isLight
            ? 'vol-track-light'
            : 'vol-track-dark'
      }`}
    >
      <span
        className={`pointer-events-none block h-[20px] w-[20px] rounded-full bg-gradient-to-b from-white to-slate-100 shadow-[inset_0_1px_0_#ffffff,0_2px_4px_rgba(0,0,0,0.45)] transition-transform duration-200 ease-[var(--ease-drawer)] ${
          checked ? 'translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </button>
  )
}
