import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '@renderer/context/useSession'
import Sidebar from '@renderer/components/dashboard/Sidebar'
import MainContent from '@renderer/components/dashboard/MainContent'
import type {
  AIModelSettings,
  AppearanceSettings,
  CustomToolDefinition,
  DashboardSectionId,
  GeneralClientSettings,
  UserProfileData
} from '@renderer/types/dashboard.types'
import { getAccessRequest } from '@renderer/services/accessService'
import {
  DEFAULT_AI_SETTINGS,
  mergeRemoteCloudSettings
} from '@renderer/services/aiSettingsDefaults'
import { fetchCloudAiSettings } from '@renderer/services/aiSettingsService'
import { setRuntimeAiApiEndpoint } from '@renderer/services/apiClient'
import { updateProfileAvatar } from '@renderer/services/authService'
import {
  applyAppearanceToDocument,
  loadAiSettings,
  loadAppearanceSettings,
  loadGeneralSettings,
  saveAiSettings,
  saveAppearanceSettings,
  saveGeneralSettings
} from '@renderer/services/clientSettingsStorage'

const INITIAL_CUSTOM_TOOLS: CustomToolDefinition[] = [
  {
    id: 'tool-compilador-tomos-web',
    name: 'Generador de Carátulas, Compilados y Tomos',
    toolKey: 'ejecutar_pipeline_caratulas_tomos',
    category: 'Compilación Documental Web',
    executionMode: 'api',
    runtime: 'powershell',
    entryPointPath: '',
    companionPath: '',
    workingDirectory: '',
    apiBaseUrl: 'https://compilador.gmingenieros.com/api/v1',
    authType: 'bearer',
    apiSecretKey: '',
    timeoutSeconds: 240,
    templateName: 'Plantilla_Caratula_GM_Anexos_v2.docx',
    splitThresholdLabel: 'Máx. 150 MB o 500 folios por Tomo',
    workflowSteps: [
      {
        id: 'step-1',
        stepNumber: 1,
        title: 'Selección de subcarpetas del Anexo',
        description:
          'Recibe la carpeta padre (ej. Anexo 11 Código 001) y filtra las subcarpetas seleccionadas para procesar.',
        httpMethod: 'POST',
        actionTarget: '/anexos/seleccionar-subcarpetas',
        inputArtifact: 'carpeta_padre_id, subcarpetas_seleccionadas[]',
        outputArtifact: 'arbol_subcarpetas_validado'
      },
      {
        id: 'step-2',
        stepNumber: 2,
        title: 'Generación de carátulas personalizadas',
        description:
          'Genera una carátula PDF para cada subcarpeta usando su nombre oficial y la plantilla definida.',
        httpMethod: 'POST',
        actionTarget: '/caratulas/generar-por-subcarpeta',
        inputArtifact: 'arbol_subcarpetas_validado, plantilla_caratula',
        outputArtifact: 'caratulas_pdf_por_subcarpeta[]'
      },
      {
        id: 'step-3',
        stepNumber: 3,
        title: 'Unión de carátula + contenido y compilado único',
        description:
          'Une cada carátula con los documentos de su subcarpeta en un solo PDF y luego consolida todas las subcarpetas en un PDF maestro.',
        httpMethod: 'POST',
        actionTarget: '/compilados/unificar-subcarpetas',
        inputArtifact: 'caratulas_pdf_por_subcarpeta[], archivos_subcarpeta[]',
        outputArtifact: 'pdf_compilado_maestro'
      },
      {
        id: 'step-4',
        stepNumber: 4,
        title: 'Separación automática en Tomos',
        description:
          'Evalúa el peso/tamaño del PDF compilado maestro y lo divide automáticamente en Tomos numerados (Tomo I, Tomo II, etc.).',
        httpMethod: 'POST',
        actionTarget: '/tomos/fragmentar-por-peso',
        inputArtifact: 'pdf_compilado_maestro, limite_mb_o_folios',
        outputArtifact: 'tomos_finales_pdf[]'
      }
    ],
    descriptionForAi:
      'Ejecuta el flujo completo sobre una carpeta de anexo (ej. Anexo 11 Código 001): selecciona subcarpetas, genera la carátula personalizada de cada subcarpeta según plantilla, une cada carátula con el contenido de su subcarpeta en PDF, unifica todo el anexo y lo separa en Tomos si supera el peso límite.',
    parametersSchema:
      'anexo_carpeta_raiz, codigo_expediente, subcarpetas_incluidas[], plantilla_id, max_mb_por_tomo',
    requiresConfirmation: true,
    enabled: true
  },
  {
    id: 'tool-autolisp-ps1',
    name: 'Automatización de Rutinas AutoLISP (.lsp + .ps1)',
    toolKey: 'ejecutar_pipeline_autolisp',
    category: 'AutoCAD / LISP',
    executionMode: 'local',
    runtime: 'autolisp-ps1',
    entryPointPath: 'C:\\GM_Tools\\AutoLISP\\orchestrator.ps1',
    companionPath: 'C:\\GM_Tools\\AutoLISP\\rutinas_cad.lsp',
    workingDirectory: 'C:\\GM_Workspace\\Proyectos_Activos',
    apiBaseUrl: '',
    authType: 'none',
    apiSecretKey: '',
    timeoutSeconds: 120,
    templateName: 'Rutinas_Estandar_GM.lsp',
    splitThresholdLabel: 'Lotes de hasta 50 planos DWG por corrida',
    workflowSteps: [
      {
        id: 'lisp-1',
        stepNumber: 1,
        title: 'Escaneo y preparación de planos DWG',
        description:
          'PowerShell (.ps1) localiza los archivos .dwg dentro de las subcarpetas del anexo y prepara el script de lote.',
        actionTarget: 'orchestrator.ps1 -Stage CollectDWG',
        inputArtifact: 'carpeta_anexo, filtro_subcarpetas',
        outputArtifact: 'lista_dwg_validada[]'
      },
      {
        id: 'lisp-2',
        stepNumber: 2,
        title: 'Ejecución de código AutoLISP (.lsp)',
        description:
          'Inyecta y corre las rutinas .lsp sobre cada plano en AutoCAD Core Console para automatizar capas, membretes o metrados.',
        actionTarget: 'accoreconsole.exe /i plano.dwg /s rutinas_cad.lsp',
        inputArtifact: 'lista_dwg_validada[], rutina_lisp',
        outputArtifact: 'planos_dwg_procesados[]'
      },
      {
        id: 'lisp-3',
        stepNumber: 3,
        title: 'Verificación y reporte de salida',
        description:
          'Valida que todos los planos hayan compilado sin errores y devuelve el resumen a Capri.',
        actionTarget: 'orchestrator.ps1 -Stage VerifyOutput',
        inputArtifact: 'planos_dwg_procesados[]',
        outputArtifact: 'reporte_ejecucion_json'
      }
    ],
    descriptionForAi:
      'Orquesta rutinas AutoLISP (.lsp) mediante PowerShell (.ps1) sobre lotes de planos DWG de un anexo o proyecto sin abrir la interfaz pesada de AutoCAD.',
    parametersSchema: 'carpeta_dwg, subcarpetas[], rutina_lisp, parametros_cad',
    requiresConfirmation: true,
    enabled: true
  }
]

export default function PrincipalContent(): React.JSX.Element {
  const { profile, session, refreshProfile } = useSession()

  const [activeSection, setActiveSection] = useState<DashboardSectionId>('inicio')
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => loadAppearanceSettings())
  const [generalSettings, setGeneralSettings] = useState<GeneralClientSettings>(() =>
    loadGeneralSettings()
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [customTools, setCustomTools] = useState<CustomToolDefinition[]>(INITIAL_CUSTOM_TOOLS)
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0)
  const theme = appearance.theme
  const isSuperAdmin = profile?.roles.includes('super_admin') ?? false
  const modulePermissions = useMemo(() => profile?.modules ?? [], [profile?.modules])
  const canNavigateTo = (section: DashboardSectionId): boolean =>
    isSuperAdmin || modulePermissions.includes(section)
  const handleSelectSection = (section: DashboardSectionId): void => {
    if (canNavigateTo(section)) setActiveSection(section)
  }
  const visibleSection = canNavigateTo(activeSection) ? activeSection : 'inicio'

  useEffect(() => {
    applyAppearanceToDocument(appearance)
    saveAppearanceSettings(appearance)
  }, [appearance])

  useEffect(() => {
    let mounted = true
    if (!isSuperAdmin && !modulePermissions.includes('solicitudes'))
      return () => {
        mounted = false
      }

    getAccessRequest()
      .then((requests) => {
        if (mounted) setPendingRequestsCount(requests.length)
      })
      .catch(() => {
        if (mounted) setPendingRequestsCount(0)
      })

    return () => {
      mounted = false
    }
  }, [modulePermissions, isSuperAdmin])

  const visiblePendingRequestsCount = canNavigateTo('solicitudes') ? pendingRequestsCount : 0

  const [aiSettings, setAiSettings] = useState<AIModelSettings>(() => {
    const loaded = loadAiSettings(DEFAULT_AI_SETTINGS)
    setRuntimeAiApiEndpoint(loaded.apiEndpoint)
    return loaded
  })

  useEffect(() => {
    setRuntimeAiApiEndpoint(aiSettings.apiEndpoint)
  }, [aiSettings.apiEndpoint])

  useEffect(() => {
    const token = session?.access_token
    if (!token || profile?.status !== 'active') return

    let active = true
    void fetchCloudAiSettings()
      .then((remote) => {
        if (!active) return
        setAiSettings((prev) => {
          const next = mergeRemoteCloudSettings(prev, remote)
          saveAiSettings(next)
          return next
        })
      })
      .catch(() => {
        // Si el backend no está disponible, se mantienen los valores locales cacheados
      })

    return () => {
      active = false
    }
  }, [session?.access_token, profile?.status])

  const isMountedRef = useRef(true)
  const hasBootstrappedLocalAi = useRef(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (hasBootstrappedLocalAi.current) return
    hasBootstrappedLocalAi.current = true

    const fallbackModelsDir = 'C:\\Users\\Public\\GM_Workspace\\models'
    const bridge = window.localAiBridge
    if (!bridge) {
      if (!generalSettings.modelsStoragePath) {
        queueMicrotask(() => {
          if (!isMountedRef.current) return
          setGeneralSettings((prev) =>
            prev.modelsStoragePath ? prev : { ...prev, modelsStoragePath: fallbackModelsDir }
          )
        })
      }
      return
    }

    const bootstrap = async (): Promise<void> => {
      let resolvedDir = generalSettings.modelsStoragePath

      if (!resolvedDir) {
        try {
          const osDir = await bridge.getDefaultDirectory()
          if (!isMountedRef.current) return
          if (osDir) {
            resolvedDir = osDir
            setGeneralSettings((prev) => {
              if (prev.modelsStoragePath) return prev
              const nextGeneral = { ...prev, modelsStoragePath: osDir }
              saveGeneralSettings(nextGeneral)
              return nextGeneral
            })
          } else {
            resolvedDir = fallbackModelsDir
            setGeneralSettings((prev) =>
              prev.modelsStoragePath ? prev : { ...prev, modelsStoragePath: fallbackModelsDir }
            )
          }
        } catch {
          if (!isMountedRef.current) return
          resolvedDir = fallbackModelsDir
          setGeneralSettings((prev) =>
            prev.modelsStoragePath ? prev : { ...prev, modelsStoragePath: fallbackModelsDir }
          )
        }
      }

      if (generalSettings.autoStartLocalModel && aiSettings.mode === 'local') {
        const selectedModel =
          aiSettings.localCatalog.find((m) => m.id === aiSettings.selectedLocalModelId) ??
          aiSettings.localCatalog[0]
        if (!selectedModel) return

        try {
          const result = await bridge.startServer({
            modelId: selectedModel.id,
            downloadUrl: selectedModel.downloadUrl,
            directory: resolvedDir || undefined,
            quantizeKvCache: aiSettings.quantizeKvCache,
            contextSize: aiSettings.localContextWindow
          })
          if (!isMountedRef.current || !result.ok) return
          setAiSettings((prev) => {
            const nextAi: AIModelSettings = {
              ...prev,
              selectedLocalModelId: selectedModel.id,
              localModelName: selectedModel.name,
              localCatalog: prev.localCatalog.map((m) =>
                m.id === selectedModel.id
                  ? { ...m, installStatus: 'running', downloadProgress: 100 }
                  : m.installStatus === 'running'
                    ? { ...m, installStatus: 'ready' }
                    : m
              )
            }
            saveAiSettings(nextAi)
            return nextAi
          })
        } catch {
          // Si falla el autoarranque o falta binario/archivo, el panel mostrará el estado real al escanear
        }
      }
    }

    void bootstrap()
  }, [generalSettings, aiSettings])

  const handleUpdateGeneralSettings = useCallback((next: GeneralClientSettings): void => {
    setGeneralSettings(next)
    saveGeneralSettings(next)
  }, [])

  const handleUpdateAiSettings = useCallback((next: AIModelSettings): void => {
    setAiSettings(next)
    saveAiSettings(next)
  }, [])

  const [userProfile, setUserProfile] = useState<UserProfileData>({
    fullName: profile?.full_name || 'Administrador',
    email: profile?.email || session?.user.email || 'admin@gmingenieros.com',
    roleTitle: 'Ingeniero de Sistemas',
    department: 'Ingeniería & TI',
    phone: '+51 987 654 321',
    location: 'Trujillo / Lima, Perú',
    avatarUrl: profile?.avatar_url ?? null
  })

  const saveUserProfile = async (next: UserProfileData): Promise<void> => {
    await updateProfileAvatar(next.avatarUrl)
    setUserProfile(next)
    await refreshProfile()
  }

  const isLight = theme === 'light'

  return (
    <div
      className={`relative flex h-screen w-full flex-col overflow-hidden select-none transition-colors duration-200 ${
        isLight ? 'bg-[#ecf3f0] text-slate-900' : 'bg-[var(--color-surface)] text-slate-100'
      }`}
    >
      {/* Capas de Blur Atmosférico integradas en el centro y atmósfera del Dashboard */}
      {appearance.atmosphericBlur && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Núcleo central difuminado (Blur principal) */}
          <div
            className={`absolute top-1/2 left-[56%] h-[540px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[135px] ${
              isLight ? 'bg-emerald-400/25' : 'bg-emerald-500/[0.22]'
            }`}
          />
          {/* Halo secundario que se diluye hacia el Sidebar y parte superior */}
          <div
            className={`absolute top-[38%] left-[36%] h-[420px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[150px] ${
              isLight ? 'bg-teal-400/20' : 'bg-emerald-600/[0.14]'
            }`}
          />
          {/* Brillo sutil inferior para dar profundidad al cristal */}
          <div
            className={`absolute right-[18%] bottom-[8%] h-[340px] w-[420px] rounded-full blur-[140px] ${
              isLight ? 'bg-emerald-300/20' : 'bg-teal-500/[0.10]'
            }`}
          />
        </div>
      )}

      {/* Barra superior de ventana Electron (h-10 = 40px exactos y pr-44 para minimizar, agrandar y cerrar) */}
      <div className="font-display relative z-30 flex h-10 shrink-0 items-center justify-between border-b border-[var(--border-tonal)] bg-[var(--surface-l1)] pr-44 pl-5 text-[10.5px] font-semibold tracking-[0.22em] text-slate-400 uppercase backdrop-blur-xl">
        <span>GM WORKSPACE</span>
      </div>

      {/* Contenedor Principal Single-Page */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
          theme={theme}
          userProfile={userProfile}
          modulePermissions={modulePermissions}
          pendingRequestsCount={visiblePendingRequestsCount}
          customToolsCount={customTools.filter((t) => t.enabled).length}
        />

        <MainContent
          activeSection={visibleSection}
          onSelectSection={handleSelectSection}
          theme={theme}
          onToggleTheme={() =>
            setAppearance((prev) => ({
              ...prev,
              theme: prev.theme === 'dark' ? 'light' : 'dark'
            }))
          }
          appearance={appearance}
          onUpdateAppearance={setAppearance}
          generalSettings={generalSettings}
          onUpdateGeneralSettings={handleUpdateGeneralSettings}
          aiSettings={aiSettings}
          onUpdateAiSettings={handleUpdateAiSettings}
          customTools={customTools}
          onUpdateCustomTools={setCustomTools}
          userProfile={userProfile}
          onUpdateUserProfile={saveUserProfile}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          pendingRequestsCount={visiblePendingRequestsCount}
          onPendingRequestsChange={setPendingRequestsCount}
          canManageRoles={isSuperAdmin}
        />
      </div>
    </div>
  )
}
