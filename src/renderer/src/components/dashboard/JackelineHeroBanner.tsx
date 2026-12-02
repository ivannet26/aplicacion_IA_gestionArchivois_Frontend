import { ArrowUp, Loader2, Mic, MicOff, Sparkles, Volume2, VolumeX } from 'lucide-react'
import orbLottieMeta from '@renderer/assets/animations/ai-orb.lottie.json'
import { useCapriVoiceSession } from '@renderer/hooks/useCapriVoiceSession'
import type { AIModelSettings, ThemeMode } from '@renderer/types/dashboard.types'
import MarkdownReply from './MarkdownReply'

interface JackelineHeroBannerProps {
  theme: ThemeMode
  aiSettings: AIModelSettings
  embedded?: boolean
}

export default function JackelineHeroBanner({
  theme,
  aiSettings,
  embedded = false
}: JackelineHeroBannerProps): React.JSX.Element {
  const {
    prompt,
    setPrompt,
    isListening,
    isSpeaking,
    isSending,
    isTranscribing,
    isPlayingAudio,
    assistantReply,
    replySource,
    replyError,
    listenSeconds,
    handleToggleListen,
    handleSubmitPrompt,
    handleToggleReplyAudio
  } = useCapriVoiceSession({ aiSettings })

  const isLight = theme === 'light'
  const formattedTime = `00:${listenSeconds.toString().padStart(2, '0')}`
  const lottieFrameRate = orbLottieMeta.fr || 60

  return (
    <section
      aria-label={`Asistente ${orbLottieMeta.nm}`}
      data-fps={lottieFrameRate}
      className={`relative overflow-hidden transition-all duration-300 ${
        embedded
          ? isLight
            ? 'bg-[var(--surface-l1)] text-white'
            : 'bg-transparent text-white'
          : `rounded-2xl text-white ${isLight ? 'vol-card-dark shadow-lg' : 'vol-card-dark'}`
      }`}
    >
      {/* Blur atmosférico sutil integrado con el aura de Capri */}
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-64 w-96 -translate-x-1/2 rounded-full bg-emerald-500/14 blur-[95px]" />
      <div
        className={`pointer-events-none absolute top-1/2 right-[16%] h-60 w-60 -translate-y-1/2 rounded-full blur-[95px] transition-all duration-700 ${
          isListening
            ? 'scale-125 bg-pink-500/30'
            : isSpeaking
              ? 'scale-125 bg-sky-400/30'
              : 'bg-indigo-500/16'
        }`}
      />

      {/* Grilla limpia de 12 columnas: 7 cols Comando + 5 cols Orbe Centrado */}
      <div className="relative z-10 grid grid-cols-1 items-center gap-6 px-6 py-6 sm:px-8 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <div>
            <h2 className="font-display text-xl font-bold tracking-[-0.03em] text-white sm:text-2xl lg:text-[27px] lg:leading-[1.15]">
              Menos tareas repetitivas.
              <span className="mt-0.5 block bg-gradient-to-r from-emerald-300 via-pink-300 to-sky-300 bg-clip-text text-transparent">
                Más tiempo para crear.
              </span>
            </h2>
            <p className="mt-1.5 max-w-lg text-[12.5px] leading-relaxed font-normal text-slate-300/90">
              Encuentra documentos, revisa anexos y avanza en tus proyectos junto a Capri.
            </p>
          </div>

          {/* Barra de Comando Táctil */}
          <form onSubmit={handleSubmitPrompt} className="w-full max-w-xl">
            <div
              className={`vol-well-dark flex items-center gap-2.5 rounded-[22px] px-4 py-2 transition-all duration-200 ${
                isListening
                  ? '!border-pink-400/70 ring-2 ring-pink-500/20'
                  : isSpeaking
                    ? '!border-sky-400/70 ring-2 ring-sky-400/20'
                    : ''
              }`}
            >
              <Sparkles
                size={15}
                className={`shrink-0 transition-transform duration-300 ${
                  isListening
                    ? 'scale-110 text-pink-400'
                    : isSpeaking || isTranscribing
                      ? 'animate-spin text-sky-400'
                      : 'text-emerald-400'
                }`}
              />

              {isListening ? (
                <div className="flex flex-1 items-center justify-between gap-3 py-0.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 animate-ping rounded-full bg-pink-400" />
                    <span className="tabular-data font-mono text-xs font-semibold text-pink-200">
                      {formattedTime}
                    </span>
                    <span className="text-[11px] font-medium text-pink-200/80">
                      Escuchando... (pulsa para enviar)
                    </span>
                  </div>

                  <div className="flex h-5 items-center gap-1 px-2">
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((bar) => (
                      <span
                        key={bar}
                        className="w-0.5 rounded-full bg-gradient-to-t from-emerald-400 via-pink-400 to-sky-300"
                        style={{
                          height: `${28 + ((bar * 19) % 72)}%`,
                          animation: `capriWave 0.65s var(--ease-in-out) ${bar * 0.05}s infinite alternate`
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <input
                  type="text"
                  value={prompt}
                  disabled={isTranscribing}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                    isTranscribing
                      ? 'Transcribiendo tu voz con glosario GM...'
                      : '¿Qué hacemos hoy? Prueba hablar o escribir: "Proyecto Huancasancos"'
                  }
                  className="w-full bg-transparent text-xs font-medium text-white placeholder-slate-400 focus:outline-none sm:text-[13px]"
                />
              )}

              <button
                type="button"
                disabled={isSending || isTranscribing}
                onClick={handleToggleListen}
                title={isListening ? 'Detener y transcribir voz' : 'Hablar con Capri'}
                className={`tactile-btn flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-xs font-semibold disabled:opacity-60 ${
                  isListening
                    ? 'border border-pink-400/50 bg-pink-500 text-white hover:bg-pink-400'
                    : 'vol-pill-dark text-slate-200 hover:text-white'
                }`}
              >
                {isListening ? <MicOff size={13.5} /> : <Mic size={14} />}
              </button>

              <button
                type="submit"
                disabled={isSending || isTranscribing || isListening}
                title="Enviar instrucción a Capri"
                className="tactile-btn vol-accent-dark flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:opacity-60"
              >
                {isSending || isTranscribing ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <ArrowUp size={14} strokeWidth={2.5} />
                )}
              </button>
            </div>
          </form>

          {(assistantReply || replyError) && (
            <div className="surface-enter vol-well-dark flex items-start gap-2.5 rounded-2xl px-4 py-2.5 text-xs text-slate-100">
              <button
                type="button"
                onClick={handleToggleReplyAudio}
                disabled={Boolean(replyError)}
                title={isPlayingAudio ? 'Detener voz de Capri' : 'Escuchar respuesta con voz Capri'}
                className="tactile-btn mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/[0.12] disabled:cursor-default"
              >
                {isPlayingAudio ? (
                  <VolumeX size={13.5} className="text-sky-300" />
                ) : (
                  <Volume2
                    size={13.5}
                    className={replyError ? 'text-rose-400' : 'text-emerald-400'}
                  />
                )}
              </button>
              <div className="min-w-0 flex-1">
                {replySource && !replyError && (
                  <p className="select-text break-words font-mono mb-1 text-[10.5px] text-emerald-300/80">
                    {replySource}
                  </p>
                )}
                {replyError ? (
                  <p className="font-medium whitespace-pre-wrap text-rose-200">{replyError}</p>
                ) : (
                  assistantReply && (
                    <div className="max-h-72 overflow-y-auto pr-1">
                      <MarkdownReply content={assistantReply} />
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* Columna Derecha Centrada (5 cols): Orbe de Voz */}
        <div className="flex flex-col items-center justify-center lg:col-span-5">
          <button
            type="button"
            disabled={isSending || isTranscribing}
            onClick={handleToggleListen}
            title={isListening ? 'Detener y procesar voz' : 'Hablar con Capri'}
            className="tactile-btn group relative flex h-[150px] w-[150px] cursor-pointer items-center justify-center focus:outline-none disabled:opacity-75 sm:h-[158px] sm:w-[158px]"
          >
            <svg
              viewBox="0 0 200 200"
              className={`pointer-events-none absolute inset-0 h-full w-full transition-transform duration-700 ${
                isListening || isSpeaking ? 'scale-108' : 'scale-100 group-hover:scale-104'
              }`}
            >
              <defs>
                <linearGradient id="capriOrbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#34d399" stopOpacity="0.7" />
                  <stop offset="50%" stopColor="#f472b6" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.7" />
                </linearGradient>
              </defs>

              <ellipse
                cx="100"
                cy="100"
                rx="88"
                ry="54"
                fill="none"
                stroke="url(#capriOrbitGrad)"
                strokeWidth="1.2"
                strokeDasharray="6 4"
                style={{
                  transformOrigin: '100px 100px',
                  animation: `capriSpin ${isListening || isSpeaking ? '5s' : '16s'} linear infinite`
                }}
              />
              <ellipse
                cx="100"
                cy="100"
                rx="82"
                ry="62"
                fill="none"
                stroke="url(#capriOrbitGrad)"
                strokeWidth="1"
                style={{
                  transformOrigin: '100px 100px',
                  animation: `capriSpinReverse ${isListening || isSpeaking ? '6s' : '20s'} linear infinite`
                }}
              />
              <circle
                cx="22"
                cy="78"
                r="2.8"
                fill="#34d399"
                className={isListening ? 'animate-ping' : ''}
              />
              <circle
                cx="178"
                cy="122"
                r="2.5"
                fill="#f472b6"
                className={isSpeaking ? 'animate-ping' : ''}
              />
            </svg>

            <div
              className={`absolute h-24 w-24 rounded-full blur-xl transition-all duration-500 ${
                isListening
                  ? 'scale-125 bg-pink-500/50'
                  : isSpeaking
                    ? 'scale-125 bg-sky-400/50'
                    : 'bg-violet-500/35 group-hover:bg-emerald-500/45'
              }`}
            />

            <div
              className={`relative flex h-[84px] w-[84px] items-center justify-center rounded-full border shadow-2xl transition-all duration-300 sm:h-[92px] sm:w-[92px] ${
                isListening
                  ? 'scale-108 border-pink-300/60 bg-gradient-to-br from-pink-500 via-fuchsia-600 to-indigo-700 shadow-[0_0_35px_rgba(236,72,153,0.65)]'
                  : isSpeaking
                    ? 'scale-108 border-sky-300/60 bg-gradient-to-br from-sky-400 via-indigo-500 to-pink-600 shadow-[0_0_35px_rgba(56,189,248,0.65)]'
                    : 'border-white/25 bg-gradient-to-br from-pink-500/90 via-violet-600 to-indigo-800 shadow-[0_0_28px_rgba(168,85,247,0.45)] group-hover:scale-105'
              }`}
            >
              <div className="flex h-9 items-center gap-1">
                {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                  const baseHeights = [28, 52, 82, 100, 82, 52, 28]
                  return (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-white/95"
                      style={{
                        height: `${baseHeights[idx]}%`,
                        animation:
                          isListening || isSpeaking
                            ? `capriWave 0.45s var(--ease-in-out) ${idx * 0.06}s infinite alternate`
                            : `capriIdleWave 1.8s var(--ease-in-out) ${idx * 0.14}s infinite alternate`
                      }}
                    />
                  )
                })}
              </div>
            </div>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes capriWave {
          0% { transform: scaleY(0.32); opacity: 0.75; }
          100% { transform: scaleY(1.18); opacity: 1; }
        }
        @keyframes capriIdleWave {
          0% { transform: scaleY(0.65); opacity: 0.8; }
          100% { transform: scaleY(1.0); opacity: 1; }
        }
        @keyframes capriSpin {
          0% { transform: rotate(-18deg) rotateZ(0deg); }
          100% { transform: rotate(-18deg) rotateZ(360deg); }
        }
        @keyframes capriSpinReverse {
          0% { transform: rotate(24deg) rotateZ(360deg); }
          100% { transform: rotate(24deg) rotateZ(0deg); }
        }
      `}</style>
    </section>
  )
}
