export interface SettingsToneClasses {
  isLight: boolean
  dividerColor: string
  subLabel: string
  primaryText: string
  optionClass: string
  inputSurface: string
  quietBtn: string
  trackBg: string
  wellSurface: string
  thumbSurface: string
  accentBtn: string
  softAccentBtn: string
  segmentBtnClass: (active: boolean) => string
}

export function getSettingsToneClasses(isLight: boolean): SettingsToneClasses {
  return {
    isLight,
    dividerColor: isLight ? 'divide-slate-200/90' : 'divide-white/[0.05]',
    subLabel: isLight ? 'text-slate-500' : 'text-slate-400',
    primaryText: isLight ? 'text-slate-900' : 'text-slate-100',
    optionClass: isLight ? 'bg-white text-slate-900' : 'bg-[var(--auth-input-bg)] text-slate-100',
    inputSurface: isLight
      ? 'vol-well-light text-slate-900 placeholder:text-slate-400'
      : 'vol-well-dark text-slate-100 placeholder:text-slate-500',
    quietBtn: isLight
      ? 'vol-pill-light text-slate-700 hover:text-slate-950'
      : 'vol-pill-dark text-slate-200 hover:text-white',
    trackBg: isLight ? 'vol-track-light' : 'vol-track-dark',
    wellSurface: isLight ? 'vol-well-light' : 'vol-well-dark',
    thumbSurface: isLight ? 'vol-pill-light' : 'vol-pill-dark',
    accentBtn: isLight ? 'vol-accent-light' : 'vol-accent-dark',
    softAccentBtn: isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark',
    segmentBtnClass: (active: boolean) =>
      `relative z-10 flex cursor-pointer items-center justify-center rounded-full font-medium transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] ${
        active
          ? isLight
            ? 'text-slate-950'
            : 'text-white'
          : isLight
            ? 'text-slate-600 hover:text-slate-900'
            : 'text-slate-400 hover:text-slate-200'
      }`
  }
}
