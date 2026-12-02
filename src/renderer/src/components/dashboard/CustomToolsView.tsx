import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Code2,
  Cpu,
  Eye,
  EyeOff,
  FileStack,
  FolderCog,
  Globe,
  KeyRound,
  Layers,
  Play,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Wrench,
  X
} from 'lucide-react'
import type {
  CustomToolDefinition,
  CustomToolExecutionMode,
  CustomToolHttpMethod,
  CustomToolWorkflowStep,
  ThemeMode
} from '@renderer/types/dashboard.types'

interface CustomToolsViewProps {
  theme: ThemeMode
  tools: CustomToolDefinition[]
  onUpdateTools: (next: CustomToolDefinition[]) => void
}

const EMPTY_DRAFT: Omit<CustomToolDefinition, 'id'> = {
  name: '',
  toolKey: '',
  category: 'Compilación Documental Web',
  executionMode: 'api',
  runtime: 'autolisp-ps1',
  entryPointPath: '',
  companionPath: '',
  workingDirectory: 'C:\\GM_Workspace\\Proyectos_Activos',
  apiBaseUrl: 'https://compilador.gmingenieros.com/api/v1',
  authType: 'bearer',
  apiSecretKey: '',
  timeoutSeconds: 240,
  templateName: 'Plantilla_Caratula_GM_Anexos_v2.docx',
  splitThresholdLabel: 'Máx. 150 MB o 500 folios por Tomo',
  workflowSteps: [
    {
      id: 'draft-step-1',
      stepNumber: 1,
      title: 'Selección de subcarpetas de origen',
      description: 'Selecciona las subcarpetas dentro del anexo objetivo (ej. Anexo 11 Código 001).',
      httpMethod: 'POST',
      actionTarget: '/anexos/seleccionar-subcarpetas',
      inputArtifact: 'carpeta_padre_id, subcarpetas[]',
      outputArtifact: 'arbol_subcarpetas_validado'
    }
  ],
  descriptionForAi: '',
  parametersSchema: '',
  requiresConfirmation: true,
  enabled: true
}

export default function CustomToolsView({
  theme,
  tools,
  onUpdateTools
}: CustomToolsViewProps): React.JSX.Element {
  const isLight = theme === 'light'
  const [selectedId, setSelectedId] = useState<string>(tools[0]?.id ?? '')
  const [isCreating, setIsCreating] = useState(false)
  const [draft, setDraft] = useState<Omit<CustomToolDefinition, 'id'>>(EMPTY_DRAFT)
  const [showSecretKey, setShowSecretKey] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [testingToolId, setTestingToolId] = useState<string | null>(null)

  const selectedTool = tools.find((t) => t.id === selectedId) ?? tools[0] ?? null

  const monolithFrame = isLight ? 'vol-card-light' : 'vol-card-dark'
  const dividerLine = isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
  const hairlineBorder = isLight ? 'border-slate-200/80' : 'border-white/[0.05]'
  const rowHover = isLight ? 'hover:bg-slate-50/80' : 'hover:bg-[var(--surface-l2)]/55'
  const pillBtn = isLight
    ? 'vol-pill-light text-slate-700 hover:text-slate-950'
    : 'vol-pill-dark text-slate-200 hover:text-white'
  const accentBtn = isLight ? 'vol-accent-light' : 'vol-accent-dark'
  const softPill = isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
  const dangerBtn = isLight ? 'vol-danger-light' : 'vol-danger-dark'

  const inputSurface = isLight
    ? 'vol-well-light text-slate-900 placeholder:text-slate-400'
    : 'vol-well-dark text-white placeholder:text-slate-500'

  function showNotice(msg: string): void {
    setNotice(msg)
    window.setTimeout(() => setNotice(null), 4200)
  }

  function handleToggleTool(id: string): void {
    const next = tools.map((tool) => (tool.id === id ? { ...tool, enabled: !tool.enabled } : tool))
    onUpdateTools(next)
  }

  function handleUpdateSelectedField<K extends keyof CustomToolDefinition>(
    field: K,
    value: CustomToolDefinition[K]
  ): void {
    if (!selectedTool) return
    const next = tools.map((tool) =>
      tool.id === selectedTool.id ? { ...tool, [field]: value } : tool
    )
    onUpdateTools(next)
  }

  function handleUpdateStep(
    stepId: string,
    field: keyof CustomToolWorkflowStep,
    value: string | number
  ): void {
    if (!selectedTool) return
    const updatedSteps = selectedTool.workflowSteps.map((step) =>
      step.id === stepId ? { ...step, [field]: value } : step
    )
    handleUpdateSelectedField('workflowSteps', updatedSteps)
  }

  function handleAddStepToSelected(): void {
    if (!selectedTool) return
    const nextNumber = selectedTool.workflowSteps.length + 1
    const newStep: CustomToolWorkflowStep = {
      id: `step-${Date.now()}`,
      stepNumber: nextNumber,
      title: `Etapa ${nextNumber} del flujo`,
      description: 'Describe qué procesa esta etapa dentro de la herramienta.',
      httpMethod: 'POST',
      actionTarget:
        selectedTool.executionMode === 'api'
          ? `/etapa-${nextNumber}/procesar`
          : `orchestrator.ps1 -Stage Step${nextNumber}`,
      inputArtifact: 'entrada_etapa',
      outputArtifact: 'salida_etapa'
    }
    handleUpdateSelectedField('workflowSteps', [...selectedTool.workflowSteps, newStep])
  }

  function handleRemoveStepFromSelected(stepId: string): void {
    if (!selectedTool || selectedTool.workflowSteps.length <= 1) return
    const filtered = selectedTool.workflowSteps
      .filter((s) => s.id !== stepId)
      .map((s, idx) => ({ ...s, stepNumber: idx + 1 }))
    handleUpdateSelectedField('workflowSteps', filtered)
  }

  function handleSaveSelected(e: React.FormEvent): void {
    e.preventDefault()
    if (!selectedTool) return
    showNotice(
      `Pipeline "${selectedTool.name}" (${selectedTool.workflowSteps.length} etapas) guardado para Capri.`
    )
  }

  function handleDeleteTool(id: string): void {
    const target = tools.find((t) => t.id === id)
    const next = tools.filter((t) => t.id !== id)
    onUpdateTools(next)
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? '')
    }
    if (target) {
      showNotice(`Herramienta "${target.name}" eliminada.`)
    }
  }

  function handleStartCreate(preset?: 'tomos-api' | 'lisp-local'): void {
    if (preset === 'tomos-api') {
      setDraft({
        ...EMPTY_DRAFT,
        name: 'Pipeline Web: Carátulas, Compilados y Tomos',
        toolKey: 'ejecutar_pipeline_caratulas_tomos',
        category: 'Compilación Documental Web',
        executionMode: 'api',
        apiBaseUrl: 'https://compilador.gmingenieros.com/api/v1',
        authType: 'bearer',
        timeoutSeconds: 240,
        templateName: 'Plantilla_Caratula_GM_Anexos_v2.docx',
        splitThresholdLabel: 'Máx. 150 MB o 500 folios por Tomo',
        workflowSteps: [
          {
            id: 's1',
            stepNumber: 1,
            title: 'Selección de subcarpetas del Anexo',
            description:
              'Selecciona las subcarpetas dentro de la carpeta del anexo (ej. Anexo 11 Código 001).',
            httpMethod: 'POST',
            actionTarget: '/anexos/seleccionar-subcarpetas',
            inputArtifact: 'carpeta_padre_id, subcarpetas_seleccionadas[]',
            outputArtifact: 'arbol_subcarpetas_validado'
          },
          {
            id: 's2',
            stepNumber: 2,
            title: 'Generación de carátulas por subcarpeta',
            description:
              'Genera una carátula personalizada con el nombre de cada subcarpeta siguiendo la plantilla definida.',
            httpMethod: 'POST',
            actionTarget: '/caratulas/generar-por-subcarpeta',
            inputArtifact: 'arbol_subcarpetas_validado, plantilla_caratula',
            outputArtifact: 'caratulas_pdf_por_subcarpeta[]'
          },
          {
            id: 's3',
            stepNumber: 3,
            title: 'Unión de carátula + contenido y compilado único',
            description:
              'Une el contenido de cada subcarpeta con su carátula en un PDF y unifica todas las subcarpetas en un solo PDF maestro.',
            httpMethod: 'POST',
            actionTarget: '/compilados/unificar-subcarpetas',
            inputArtifact: 'caratulas_pdf_por_subcarpeta[], archivos_subcarpeta[]',
            outputArtifact: 'pdf_compilado_maestro'
          },
          {
            id: 's4',
            stepNumber: 4,
            title: 'Separación automática en Tomos',
            description:
              'Si el PDF compilado maestro supera el peso/tamaño límite, lo separa automáticamente en Tomos numerados.',
            httpMethod: 'POST',
            actionTarget: '/tomos/fragmentar-por-peso',
            inputArtifact: 'pdf_compilado_maestro, limite_mb_o_folios',
            outputArtifact: 'tomos_finales_pdf[]'
          }
        ],
        descriptionForAi:
          'Ejecuta el flujo completo sobre una carpeta de anexo: selecciona subcarpetas, genera carátulas personalizadas por subcarpeta según plantilla, une cada subcarpeta con su carátula en PDF, unifica todo y lo separa en Tomos.',
        parametersSchema:
          'anexo_carpeta_raiz, codigo_expediente, subcarpetas_incluidas[], plantilla_id, max_mb_por_tomo'
      })
    } else if (preset === 'lisp-local') {
      setDraft({
        ...EMPTY_DRAFT,
        name: 'Pipeline Local: Automatización AutoLISP (.lsp + .ps1)',
        toolKey: 'ejecutar_pipeline_autolisp',
        category: 'AutoCAD / LISP',
        executionMode: 'local',
        runtime: 'autolisp-ps1',
        entryPointPath: 'C:\\GM_Tools\\AutoLISP\\orchestrator.ps1',
        companionPath: 'C:\\GM_Tools\\AutoLISP\\rutinas_cad.lsp',
        workingDirectory: 'C:\\GM_Workspace\\Proyectos_Activos',
        templateName: 'Rutinas_Estandar_GM.lsp',
        splitThresholdLabel: 'Lotes de hasta 50 planos DWG por corrida',
        workflowSteps: [
          {
            id: 'l1',
            stepNumber: 1,
            title: 'Escaneo de subcarpetas y planos DWG',
            description: 'PowerShell localiza los planos DWG de las subcarpetas seleccionadas.',
            actionTarget: 'orchestrator.ps1 -Stage CollectDWG',
            inputArtifact: 'carpeta_anexo, subcarpetas[]',
            outputArtifact: 'lista_dwg_validada[]'
          },
          {
            id: 'l2',
            stepNumber: 2,
            title: 'Ejecución de código AutoLISP (.lsp)',
            description: 'Corre la rutina .lsp sobre cada plano DWG en AutoCAD Core Console.',
            actionTarget: 'accoreconsole.exe /s rutinas_cad.lsp',
            inputArtifact: 'lista_dwg_validada[], rutina_lisp',
            outputArtifact: 'planos_dwg_procesados[]'
          }
        ],
        descriptionForAi:
          'Ejecuta localmente automatización LISP mediante PowerShell sobre los planos DWG de las subcarpetas del anexo.',
        parametersSchema: 'carpeta_dwg, subcarpetas[], rutina_lisp'
      })
    } else {
      setDraft(EMPTY_DRAFT)
    }
    setIsCreating(true)
  }

  function handleCreateSubmit(e: React.FormEvent): void {
    e.preventDefault()
    if (!draft.name.trim()) return

    const cleanKey =
      draft.toolKey.trim() ||
      draft.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '')

    const newTool: CustomToolDefinition = {
      ...draft,
      id: `tool-${Date.now()}`,
      name: draft.name.trim(),
      toolKey: cleanKey
    }

    const next = [...tools, newTool]
    onUpdateTools(next)
    setSelectedId(newTool.id)
    setIsCreating(false)
    showNotice(`Pipeline "${newTool.name}" registrado con ${newTool.workflowSteps.length} etapas.`)
  }

  function handleTestTool(tool: CustomToolDefinition): void {
    setTestingToolId(tool.id)
    window.setTimeout(() => {
      setTestingToolId(null)
      const stagesSummary = tool.workflowSteps.map((s) => `${s.stepNumber}. ${s.title}`).join(' → ')
      showNotice(`Simulación de flujo lista: ${stagesSummary}`)
    }, 900)
  }

  function renderModeToggle(
    currentMode: CustomToolExecutionMode,
    onChangeMode: (mode: CustomToolExecutionMode) => void
  ): React.JSX.Element {
    const modeIndex = currentMode === 'api' ? 1 : 0
    const trackCls = isLight ? 'vol-track-light' : 'vol-track-dark'
    const thumbCls = isLight ? 'vol-pill-light' : 'vol-pill-dark'
    const activeTxt = isLight ? 'text-slate-950' : 'text-white'
    const idleTxt = isLight
      ? 'text-slate-600 hover:text-slate-900'
      : 'text-slate-400 hover:text-slate-200'

    return (
      <div className={`relative grid grid-cols-2 rounded-full p-1 ${trackCls}`}>
        <span
          aria-hidden="true"
          className={`vol-segment-thumb ${thumbCls}`}
          style={{
            width: 'calc((100% - 8px) / 2)',
            transform: `translate3d(${modeIndex * 100}%, 0, 0)`
          }}
        />
        <button
          type="button"
          onClick={() => onChangeMode('local')}
          className={`relative z-10 flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] ${
            currentMode === 'local' ? activeTxt : idleTxt
          }`}
        >
          <Cpu size={13.5} />
          <span>Local (.lsp / .ps1)</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeMode('api')}
          className={`relative z-10 flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] ${
            currentMode === 'api' ? activeTxt : idleTxt
          }`}
        >
          <Cloud size={13.5} />
          <span>Web Pipeline</span>
        </button>
      </div>
    )
  }

  return (
    <div className="surface-enter mx-auto flex w-full max-w-[1380px] flex-col gap-5 pb-10">
      {/* Cabecera y Plantillas de Flujo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className={`font-display text-xl font-bold tracking-[-0.03em] sm:text-2xl ${
              isLight ? 'text-slate-950' : 'text-white'
            }`}
          >
            Herramientas y Pipelines de Capri
          </h1>
          <p className={`mt-0.5 text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Configura flujos multi-etapa tanto para herramientas Web vía API (Carátulas → Compilado
            → Tomos) como rutinas locales (`.lsp` + `.ps1`).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleStartCreate('tomos-api')}
            className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${pillBtn}`}
          >
            <Layers size={14} />
            <span>+ Flujo Web (Carátulas / Tomos)</span>
          </button>

          <button
            type="button"
            onClick={() => handleStartCreate('lisp-local')}
            className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${softPill}`}
          >
            <Code2 size={14} />
            <span>+ Flujo Local (.LSP / .PS1)</span>
          </button>

          <button
            type="button"
            onClick={() => handleStartCreate()}
            className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${accentBtn}`}
          >
            <Plus size={15} />
            <span>Nueva herramienta</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold backdrop-blur-xl ${
            isLight
              ? 'border-emerald-300 bg-emerald-50/90 text-emerald-900'
              : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* MONOLITO PRINCIPAL: Catálogo (4 cols) + Inspector de Pipeline Multi-Etapa (8 cols) */}
      <div
        className={`relative grid grid-cols-1 divide-y overflow-hidden rounded-2xl lg:grid-cols-12 lg:divide-x lg:divide-y-0 ${monolithFrame} ${dividerLine}`}
      >
        {/* COLUMNA IZQUIERDA (4 cols): Catálogo de Herramientas */}
        <div className={`relative z-10 flex flex-col divide-y lg:col-span-4 ${dividerLine}`}>
          <div className="flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Wrench size={14} className={isLight ? 'text-emerald-700' : 'text-emerald-400'} />
              <h2 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Pipelines registrados ({tools.length})
              </h2>
            </div>
            <span
              className={`font-mono text-[11px] font-semibold ${
                isLight ? 'text-emerald-700' : 'text-emerald-400'
              }`}
            >
              {tools.filter((t) => t.enabled).length} activos
            </span>
          </div>

          <div className={`divide-y ${dividerLine}`}>
            {tools.map((tool) => {
              const isSelected = !isCreating && selectedTool?.id === tool.id
              const isApi = tool.executionMode === 'api'

              return (
                <div
                  key={tool.id}
                  onClick={() => {
                    setIsCreating(false)
                    setSelectedId(tool.id)
                  }}
                  className={`group flex cursor-pointer flex-col gap-2.5 p-5 transition-colors ${
                    isSelected
                      ? isLight
                        ? 'bg-emerald-50/75'
                        : 'bg-[var(--surface-l2)]'
                      : rowHover
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                          isApi ? pillBtn : softPill
                        }`}
                      >
                        {isApi ? <Globe size={17} /> : <Terminal size={17} />}
                      </div>

                      <div>
                        <h3
                          className={`text-sm font-bold tracking-tight ${
                            isLight ? 'text-slate-950' : 'text-white'
                          }`}
                        >
                          {tool.name}
                        </h3>
                        <p
                          className={`font-mono mt-0.5 text-[11px] ${
                            isApi
                              ? isLight
                                ? 'text-sky-700'
                                : 'text-sky-300'
                              : isLight
                                ? 'text-emerald-700'
                                : 'text-emerald-400/90'
                          }`}
                        >
                          fn: {tool.toolKey}()
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleToggleTool(tool.id)
                      }}
                      className={`tactile-btn cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        tool.enabled ? softPill : pillBtn
                      }`}
                    >
                      {tool.enabled ? 'Activa' : 'Pausada'}
                    </button>
                  </div>

                  <p
                    className={`line-clamp-2 text-xs leading-relaxed ${
                      isLight ? 'text-slate-600' : 'text-slate-300'
                    }`}
                  >
                    {tool.descriptionForAi}
                  </p>

                  {/* Mini resumen visual de etapas */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <span
                      className={`font-mono rounded-full px-2.5 py-0.5 text-[10px] font-bold ${pillBtn}`}
                    >
                      {tool.workflowSteps.length} etapas encadenadas
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        isApi ? pillBtn : softPill
                      }`}
                    >
                      {isApi ? 'WEB API PIPELINE' : 'LOCAL · .LSP / .PS1'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* COLUMNA DERECHA (8 cols): Configurador de Pipeline y Etapas */}
        <div className="relative z-10 flex flex-col lg:col-span-8">
          {isCreating ? (
            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles size={16} className="text-emerald-400" />
                  <h2 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Registrar nuevo pipeline para Capri
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {renderModeToggle(draft.executionMode, (mode) =>
                    setDraft({
                      ...draft,
                      executionMode: mode,
                      category:
                        mode === 'api' ? 'Compilación Documental Web' : 'AutoCAD / LISP'
                    })
                  )}
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className={`tactile-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold">Nombre de la herramienta</label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="Ej. Generador de Carátulas, Compilados y Tomos"
                    className={`w-full rounded-full px-4 py-2.5 text-xs font-medium focus:outline-none ${inputSurface}`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    Identificador para Capri (`toolKey`)
                  </label>
                  <input
                    type="text"
                    value={draft.toolKey}
                    onChange={(e) => setDraft({ ...draft, toolKey: e.target.value })}
                    placeholder="ejecutar_pipeline_caratulas_tomos"
                    className={`font-mono w-full rounded-full px-4 py-2.5 text-xs focus:outline-none ${inputSurface}`}
                  />
                </div>

                {draft.executionMode === 'api' ? (
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold">
                      URL Base del Servicio Web (API Base URL)
                    </label>
                    <input
                      type="text"
                      required
                      value={draft.apiBaseUrl}
                      onChange={(e) => setDraft({ ...draft, apiBaseUrl: e.target.value })}
                      placeholder="https://compilador.gmingenieros.com/api/v1"
                      className={`font-mono w-full rounded-full px-4 py-2.5 text-xs focus:outline-none ${inputSurface}`}
                    />
                  </div>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold">
                      Ruta del script orquestador (`.ps1` / `.lsp`)
                    </label>
                    <input
                      type="text"
                      required
                      value={draft.entryPointPath}
                      onChange={(e) => setDraft({ ...draft, entryPointPath: e.target.value })}
                      placeholder="C:\GM_Tools\AutoLISP\orchestrator.ps1"
                      className={`font-mono w-full rounded-full px-4 py-2.5 text-xs focus:outline-none ${inputSurface}`}
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold">
                    Instrucción general para Capri
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={draft.descriptionForAi}
                    onChange={(e) => setDraft({ ...draft, descriptionForAi: e.target.value })}
                    placeholder="Explica el flujo que ejecuta esta herramienta..."
                    className={`w-full resize-none rounded-[22px] p-3.5 text-xs focus:outline-none ${inputSurface}`}
                  />
                </div>
              </div>

              <div className={`flex items-center justify-end gap-2.5 border-t pt-4 ${hairlineBorder}`}>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className={`tactile-btn cursor-pointer rounded-full px-4 py-2 text-xs font-semibold ${pillBtn}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold ${accentBtn}`}
                >
                  <Save size={14} />
                  <span>Crear y configurar etapas</span>
                </button>
              </div>
            </form>
          ) : selectedTool ? (
            <form onSubmit={handleSaveSelected} className={`flex flex-col divide-y ${dividerLine}`}>
              {/* SECCIÓN 1: Cabecera de la Herramienta y Conexión Base */}
              <div className="flex flex-col gap-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span
                      className={`text-[10px] font-bold tracking-[0.14em] uppercase ${
                        selectedTool.executionMode === 'api'
                          ? isLight
                            ? 'text-sky-700'
                            : 'text-sky-400'
                          : isLight
                            ? 'text-emerald-700'
                            : 'text-emerald-400'
                      }`}
                    >
                      {selectedTool.executionMode === 'api'
                        ? 'Pipeline Web Multi-Etapa (API Calls)'
                        : 'Pipeline Local Multi-Etapa (Workstation)'}
                    </span>
                    <h2
                      className={`font-display text-lg font-bold ${
                        isLight ? 'text-slate-950' : 'text-white'
                      }`}
                    >
                      {selectedTool.name}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {renderModeToggle(selectedTool.executionMode, (mode) =>
                      handleUpdateSelectedField('executionMode', mode)
                    )}

                    <button
                      type="button"
                      onClick={() => handleTestTool(selectedTool)}
                      disabled={testingToolId === selectedTool.id}
                      className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold disabled:opacity-60 ${softPill}`}
                    >
                      <Play size={13} />
                      <span>
                        {testingToolId === selectedTool.id
                          ? 'Simulando flujo...'
                          : 'Simular Pipeline'}
                      </span>
                    </button>

                    <button
                      type="submit"
                      className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold ${accentBtn}`}
                    >
                      <Save size={14} />
                      <span>Guardar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteTool(selectedTool.id)}
                      title="Eliminar herramienta"
                      className={`tactile-btn flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full ${dangerBtn}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold">Nombre de la herramienta</label>
                    <input
                      type="text"
                      value={selectedTool.name}
                      onChange={(e) => handleUpdateSelectedField('name', e.target.value)}
                      className={`w-full rounded-full px-4 py-2 text-xs font-semibold focus:outline-none ${inputSurface}`}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Identificador de función para Capri (`toolKey`)
                    </label>
                    <input
                      type="text"
                      value={selectedTool.toolKey}
                      onChange={(e) => handleUpdateSelectedField('toolKey', e.target.value)}
                      className={`font-mono w-full rounded-full px-4 py-2 text-xs focus:outline-none ${inputSurface}`}
                    />
                  </div>

                  {selectedTool.executionMode === 'api' ? (
                    <>
                      <div>
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                          <Globe size={13} className="text-sky-400" />
                          <span>URL Base de la Herramienta Web</span>
                        </label>
                        <input
                          type="text"
                          value={selectedTool.apiBaseUrl}
                          onChange={(e) => handleUpdateSelectedField('apiBaseUrl', e.target.value)}
                          placeholder="https://compilador.gmingenieros.com/api/v1"
                          className={`font-mono w-full rounded-full px-4 py-2 text-xs focus:outline-none ${inputSurface}`}
                        />
                      </div>

                      <div>
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                          <KeyRound size={13} className="text-emerald-400" />
                          <span>Token / API Key de autenticación</span>
                        </label>
                        <div className="relative flex items-center">
                          <input
                            type={showSecretKey ? 'text' : 'password'}
                            value={selectedTool.apiSecretKey}
                            onChange={(e) =>
                              handleUpdateSelectedField('apiSecretKey', e.target.value)
                            }
                            placeholder="Bearer token o API Key..."
                            className={`font-mono w-full rounded-full py-2 pr-10 pl-4 text-xs focus:outline-none ${inputSurface}`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowSecretKey((v) => !v)}
                            className="absolute right-3 cursor-pointer opacity-70 hover:opacity-100"
                          >
                            {showSecretKey ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                          <Terminal size={13} className="text-emerald-400" />
                          <span>Script Orquestador Principal (`.ps1`)</span>
                        </label>
                        <input
                          type="text"
                          value={selectedTool.entryPointPath}
                          onChange={(e) =>
                            handleUpdateSelectedField('entryPointPath', e.target.value)
                          }
                          className={`font-mono w-full rounded-full px-4 py-2 text-xs focus:outline-none ${inputSurface}`}
                        />
                      </div>

                      <div>
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                          <FolderCog size={13} className="text-emerald-400" />
                          <span>Archivo de Rutinas `.lsp`</span>
                        </label>
                        <input
                          type="text"
                          value={selectedTool.companionPath}
                          onChange={(e) =>
                            handleUpdateSelectedField('companionPath', e.target.value)
                          }
                          className={`font-mono w-full rounded-full px-4 py-2 text-xs focus:outline-none ${inputSurface}`}
                        />
                      </div>
                    </>
                  )}

                  {/* Reglas operativas: Plantilla de carátula y Regla de división en Tomos */}
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                      <FileStack size={13} className="text-emerald-400" />
                      <span>Plantilla activa (Carátula / Rutina base)</span>
                    </label>
                    <input
                      type="text"
                      value={selectedTool.templateName}
                      onChange={(e) => handleUpdateSelectedField('templateName', e.target.value)}
                      placeholder="Plantilla_Caratula_GM_Anexos_v2.docx"
                      className={`font-mono w-full rounded-full px-4 py-2 text-xs focus:outline-none ${inputSurface}`}
                    />
                  </div>

                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                      <Layers size={13} className="text-emerald-400" />
                      <span>Criterio de partición en Tomos / Lotes</span>
                    </label>
                    <input
                      type="text"
                      value={selectedTool.splitThresholdLabel}
                      onChange={(e) =>
                        handleUpdateSelectedField('splitThresholdLabel', e.target.value)
                      }
                      placeholder="Máx. 150 MB o 500 folios por Tomo"
                      className={`w-full rounded-full px-4 py-2 text-xs font-medium focus:outline-none ${inputSurface}`}
                    />
                  </div>
                </div>
              </div>

              {/* SECCIÓN 2: Pipeline Multi-Etapa (El flujo real paso a paso) */}
              <div className="flex flex-col gap-3.5 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      Flujo de ejecución por etapas ({selectedTool.workflowSteps.length} pasos)
                    </h3>
                    <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      Secuencia ordenada de llamadas o procesos que Capri coordina de principio a
                      fin.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddStepToSelected}
                    className={`tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${softPill}`}
                  >
                    <Plus size={13.5} />
                    <span>Agregar etapa al flujo</span>
                  </button>
                </div>

                <div className={`flex flex-col divide-y ${dividerLine}`}>
                  {selectedTool.workflowSteps.map((step) => (
                    <div key={step.id} className="py-4 first:pt-1 last:pb-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-1 items-center gap-2.5">
                          <span
                            className={`font-display tabular-data flex h-6 min-w-7 shrink-0 items-center justify-center rounded-full px-2 text-[11px] font-bold ${softPill}`}
                          >
                            0{step.stepNumber}
                          </span>
                          <input
                            type="text"
                            value={step.title}
                            onChange={(e) => handleUpdateStep(step.id, 'title', e.target.value)}
                            className={`w-full bg-transparent text-xs font-bold focus:outline-none sm:text-[13px] ${
                              isLight ? 'text-slate-950' : 'text-white'
                            }`}
                          />
                        </div>

                        {selectedTool.workflowSteps.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveStepFromSelected(step.id)}
                            title="Quitar etapa"
                            className={`tactile-btn flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full ${dangerBtn}`}
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={step.description}
                        onChange={(e) => handleUpdateStep(step.id, 'description', e.target.value)}
                        className={`mt-1.5 w-full bg-transparent pl-9 text-xs focus:outline-none ${
                          isLight ? 'text-slate-600' : 'text-slate-300'
                        }`}
                      />

                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        {/* Endpoint de la etapa o Comando Local */}
                        <div className="flex items-center gap-1.5 sm:col-span-5">
                          {selectedTool.executionMode === 'api' && (
                            <select
                              value={step.httpMethod || 'POST'}
                              onChange={(e) =>
                                handleUpdateStep(
                                  step.id,
                                  'httpMethod',
                                  e.target.value as CustomToolHttpMethod
                                )
                              }
                              className={`font-mono cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold focus:outline-none ${inputSurface}`}
                            >
                              <option
                                value="POST"
                                className={
                                  isLight ? 'bg-white text-slate-900' : 'bg-[var(--surface-l2)] text-white'
                                }
                              >
                                POST
                              </option>
                              <option
                                value="GET"
                                className={
                                  isLight ? 'bg-white text-slate-900' : 'bg-[var(--surface-l2)] text-white'
                                }
                              >
                                GET
                              </option>
                              <option
                                value="PUT"
                                className={
                                  isLight ? 'bg-white text-slate-900' : 'bg-[var(--surface-l2)] text-white'
                                }
                              >
                                PUT
                              </option>
                            </select>
                          )}
                          <input
                            type="text"
                            value={step.actionTarget}
                            onChange={(e) =>
                              handleUpdateStep(step.id, 'actionTarget', e.target.value)
                            }
                            placeholder={
                              selectedTool.executionMode === 'api'
                                ? '/caratulas/generar-por-subcarpeta'
                                : 'orchestrator.ps1 -Stage Run'
                            }
                            className={`font-mono w-full rounded-full px-3.5 py-1.5 text-[11px] focus:outline-none ${inputSurface}`}
                          />
                        </div>

                        {/* Entrada -> Salida encadenada */}
                        <div className="flex items-center gap-1.5 sm:col-span-7">
                          <input
                            type="text"
                            value={step.inputArtifact}
                            onChange={(e) =>
                              handleUpdateStep(step.id, 'inputArtifact', e.target.value)
                            }
                            placeholder="Entrada (ej. subcarpetas[])"
                            className={`font-mono w-full rounded-full px-3.5 py-1.5 text-[11px] focus:outline-none ${inputSurface}`}
                          />
                          <ArrowRight size={13} className="shrink-0 text-emerald-400" />
                          <input
                            type="text"
                            value={step.outputArtifact}
                            onChange={(e) =>
                              handleUpdateStep(step.id, 'outputArtifact', e.target.value)
                            }
                            placeholder="Salida (ej. tomos_pdf[])"
                            className={`font-mono w-full rounded-full px-3.5 py-1.5 text-[11px] focus:outline-none ${inputSurface}`}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECCIÓN 3: Contrato con Capri IA y Supervisión */}
              <div className="flex flex-col gap-3.5 p-6">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Contexto semántico para Capri (cuándo activar este pipeline)
                  </label>
                  <textarea
                    rows={2}
                    value={selectedTool.descriptionForAi}
                    onChange={(e) => handleUpdateSelectedField('descriptionForAi', e.target.value)}
                    className={`w-full resize-none rounded-[22px] p-3.5 text-xs leading-relaxed focus:outline-none ${inputSurface}`}
                  />
                </div>

                <div
                  className={`flex items-center justify-between gap-4 rounded-[22px] px-4 py-3.5 ${
                    isLight ? 'vol-well-light' : 'vol-well-dark'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck size={16} className="shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-xs font-bold">
                        Confirmación humana de subcarpetas antes de compilar
                      </p>
                      <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        Capri te mostrará las subcarpetas seleccionadas (ej. Anexo 11 Código 001) y
                        la plantilla antes de generar carátulas y dividir en tomos.
                      </p>
                    </div>
                  </div>

                  <input
                    type="checkbox"
                    checked={selectedTool.requiresConfirmation}
                    onChange={(e) =>
                      handleUpdateSelectedField('requiresConfirmation', e.target.checked)
                    }
                    className="h-4 w-4 shrink-0 cursor-pointer accent-emerald-500"
                  />
                </div>
              </div>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  )
}
