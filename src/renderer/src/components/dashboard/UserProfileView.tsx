import { useRef, useState } from 'react'
import {
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User
} from 'lucide-react'
import type { ThemeMode, UserProfileData } from '@renderer/types/dashboard.types'

interface UserProfileViewProps {
  theme: ThemeMode
  profileData: UserProfileData
  onUpdateProfile: (next: UserProfileData) => Promise<void>
}

export default function UserProfileView({
  theme,
  profileData,
  onUpdateProfile
}: UserProfileViewProps): React.JSX.Element {
  const [form, setForm] = useState<UserProfileData>(profileData)
  const [savedBanner, setSavedBanner] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const isLight = theme === 'light'

  const glassSurface = isLight ? 'vol-card-light' : 'vol-card-dark'

  const inputSurface = isLight
    ? 'vol-well-light text-slate-900'
    : 'vol-well-dark text-white'

  const initials =
    form.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'AD'

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setSaveError('Usa una imagen PNG, JPEG, WEBP o GIF.')
      e.target.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setSaveError('La imagen debe pesar como máximo 2 MB.')
      e.target.value = ''
      return
    }
    setSaveError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatarUrl: reader.result as string }))
      }
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      await onUpdateProfile(form)
      setSavedBanner(true)
      window.setTimeout(() => setSavedBanner(false), 3500)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudo guardar la imagen.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="surface-enter mx-auto flex w-full max-w-[980px] flex-col gap-5 pb-10"
    >
      {/* Cabecera Limpia */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1
          className={`text-xl font-extrabold tracking-tight sm:text-2xl ${
            isLight ? 'text-slate-950' : 'text-white'
          }`}
        >
          Perfil de usuario
        </h1>

        <button
          type="submit"
          disabled={saving}
          className={`tactile-btn flex cursor-pointer items-center gap-2 rounded-full px-4.5 py-2 text-xs font-bold disabled:opacity-60 ${
            isLight ? 'vol-accent-light' : 'vol-accent-dark'
          }`}
        >
          <Save size={15} />
          <span>{saving ? 'Guardando…' : 'Guardar perfil'}</span>
        </button>
      </div>

      {savedBanner && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold backdrop-blur-xl ${
            isLight
              ? 'border-emerald-300 bg-emerald-50/90 text-emerald-800'
              : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span>Imagen de perfil guardada correctamente.</span>
        </div>
      )}

      {saveError && (
        <p
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
        >
          {saveError}
        </p>
      )}

      {/* Superficie Continua Tonal */}
      <div
        className={`divide-y overflow-hidden rounded-2xl ${glassSurface} ${
          isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
        }`}
      >
        <div className="p-5 sm:p-6">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative">
              {form.avatarUrl ? (
                <img
                  src={form.avatarUrl}
                  alt={form.fullName}
                  className="h-20 w-20 rounded-full object-cover ring-2 ring-emerald-500/50"
                />
              ) : (
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-full text-xl font-extrabold ${
                    isLight ? 'vol-pill-light text-slate-900' : 'vol-pill-dark text-white'
                  }`}
                >
                  {initials}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Cambiar imagen de perfil"
                className={`tactile-btn absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${
                  isLight ? 'vol-accent-light' : 'vol-accent-dark'
                }`}
              >
                <Camera size={14} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2
                  className={`text-lg font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}
                >
                  {form.fullName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
                  }`}
                >
                  <ShieldCheck size={13} />
                  Verificado
                </span>
              </div>
              <p
                className={`mt-0.5 text-xs font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}
              >
                {form.roleTitle} · {form.department}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2.5 sm:justify-start">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`tactile-btn cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    isLight
                      ? 'vol-pill-light text-slate-800'
                      : 'vol-pill-dark text-slate-200 hover:text-white'
                  }`}
                >
                  Subir fotografía
                </button>
                {form.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, avatarUrl: null })}
                    className={`tactile-btn cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      isLight ? 'vol-danger-light' : 'vol-danger-dark'
                    }`}
                  >
                    Restaurar iniciales
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                className={`mb-1.5 flex items-center gap-1.5 text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}
              >
                <User size={14} className={isLight ? 'text-emerald-600' : 'text-emerald-400'} />
                <span>Nombre completo</span>
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={`w-full rounded-full px-4 py-2 text-xs font-medium transition focus:outline-none ${inputSurface}`}
              />
            </div>

            <div>
              <label
                className={`mb-1.5 flex items-center justify-between text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}
              >
                <span className="flex items-center gap-1.5">
                  <Mail size={14} className={isLight ? 'text-slate-600' : 'text-slate-400'} />
                  <span>Correo corporativo</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isLight ? 'vol-pill-light text-slate-600' : 'vol-pill-dark text-slate-300'
                  }`}
                >
                  <Lock size={10} /> Bloqueado
                </span>
              </label>
              <input
                type="email"
                value={form.email}
                disabled
                readOnly
                className={`w-full cursor-not-allowed rounded-full px-4 py-2 text-xs font-medium opacity-75 ${
                  isLight ? 'vol-track-light text-slate-500' : 'vol-track-dark text-slate-400'
                }`}
              />
            </div>

            <div>
              <label
                className={`mb-1.5 flex items-center gap-1.5 text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}
              >
                <Briefcase size={14} className={isLight ? 'text-slate-700' : 'text-slate-400'} />
                <span>Cargo</span>
              </label>
              <input
                type="text"
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                className={`w-full rounded-full px-4 py-2 text-xs font-medium transition focus:outline-none ${inputSurface}`}
              />
            </div>

            <div>
              <label
                className={`mb-1.5 flex items-center gap-1.5 text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}
              >
                <Building2 size={14} className={isLight ? 'text-slate-700' : 'text-slate-400'} />
                <span>Área</span>
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={`w-full rounded-full px-4 py-2 text-xs font-medium transition focus:outline-none ${inputSurface}`}
              />
            </div>

            <div>
              <label
                className={`mb-1.5 flex items-center gap-1.5 text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}
              >
                <Phone size={14} className={isLight ? 'text-slate-700' : 'text-slate-400'} />
                <span>Teléfono</span>
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={`w-full rounded-full px-4 py-2 text-xs font-medium transition focus:outline-none ${inputSurface}`}
              />
            </div>

            <div>
              <label
                className={`mb-1.5 flex items-center gap-1.5 text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}
              >
                <MapPin size={14} className={isLight ? 'text-slate-700' : 'text-slate-400'} />
                <span>Ubicación</span>
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={`w-full rounded-full px-4 py-2 text-xs font-medium transition focus:outline-none ${inputSurface}`}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
