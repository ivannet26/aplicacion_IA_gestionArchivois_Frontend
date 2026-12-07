import type {
  AIModelSettings,
  AIProviderMode,
  CloudAiProvider,
  CloudModelCatalogItem,
  CloudProviderStatusItem,
  DiscoveredCloudModelItem,
  LocalModelCatalogItem,
  LocalModelInstallStatus,
  LocalModelTierId,
  ModelCapability,
  ProviderVerificationStatus,
  SettingsCategoryId,
  VoicePipelineMode
} from './aiSettings.types'

export type {
  AIModelSettings,
  AIProviderMode,
  CloudAiProvider,
  CloudModelCatalogItem,
  CloudProviderStatusItem,
  DiscoveredCloudModelItem,
  LocalModelCatalogItem,
  LocalModelInstallStatus,
  LocalModelTierId,
  ModelCapability,
  ProviderVerificationStatus,
  SettingsCategoryId,
  VoicePipelineMode
}

export type DashboardSectionId =
  | 'inicio'
  | 'proyectos'
  | 'documentos'
  | 'workspace'
  | 'solicitudes'
  | 'asistente'
  | 'herramientas'
  | 'historial'
  | 'configuracion'
  | 'perfil'

export type ThemeMode = 'dark' | 'light'

export type AccentPaletteId = 'emerald' | 'violet' | 'sky'

export type WorkspaceFontId = 'outfit-jakarta' | 'manrope' | 'system-compact' | 'perandory'

export interface AppearanceSettings {
  theme: ThemeMode
  accentColor: AccentPaletteId
  fontFamily: WorkspaceFontId
  atmosphericBlur: boolean
}

export interface GeneralClientSettings {
  autoStartLocalModel: boolean
  confirmBeforeToolExec: boolean
  modelsStoragePath: string
}

export type AssistantVoiceState = 'idle' | 'listening' | 'speaking'

export type CustomToolExecutionMode = 'local' | 'api'

export type CustomToolRuntime = 'autolisp-ps1' | 'powershell' | 'python-cli' | 'executable'

export type CustomToolHttpMethod = 'POST' | 'GET' | 'PUT' | 'PATCH'

export type CustomToolAuthType = 'bearer' | 'api-key' | 'none'

export interface CustomToolWorkflowStep {
  id: string
  stepNumber: number
  title: string
  description: string
  // En modo API: método + ruta relativa o endpoint de esa etapa (ej: POST /caratulas/generar)
  // En modo Local: script/comando o flag de esa etapa (ej: orchestrator.ps1 -Stage ScanDWG)
  actionTarget: string
  httpMethod?: CustomToolHttpMethod
  inputArtifact: string
  outputArtifact: string
}

export interface CustomToolDefinition {
  id: string
  name: string
  toolKey: string
  category: 'AutoCAD / LISP' | 'Compilación Documental Web' | 'Automatización Híbrida'
  executionMode: CustomToolExecutionMode
  // Configuración base para herramientas locales (.lsp, .ps1, .py, .exe)
  runtime: CustomToolRuntime
  entryPointPath: string
  companionPath: string
  workingDirectory: string
  // Configuración base para herramientas web / no locales (API Calls)
  apiBaseUrl: string
  authType: CustomToolAuthType
  apiSecretKey: string
  timeoutSeconds: number
  // Reglas operativas específicas (ej. plantilla de carátula, límite de peso/folios por tomo)
  templateName: string
  splitThresholdLabel: string
  // Pipeline multi-etapa de la herramienta
  workflowSteps: CustomToolWorkflowStep[]
  // Contrato común con Capri IA
  descriptionForAi: string
  parametersSchema: string
  requiresConfirmation: boolean
  enabled: boolean
}

export interface UserProfileData {
  fullName: string
  email: string
  roleTitle: string
  department: string
  dept?: string
  phone: string
  location: string
  avatarUrl: string | null
}

export interface RecentProjectItem {
  id: string
  name: string
  category: string
  foldersCount: number
  lastAccessPath: string
  roleBadge: 'Editor' | 'Lector'
  updatedAgo: string
}

export interface RecentDocumentItem {
  id: string
  fileName: string
  projectPath: string
  sizeLabel: string
  updatedAgo: string
  fileType: 'pdf' | 'xlsx' | 'docx'
}

export interface ActivityRecord {
  id: string
  actividad: string
  hora: string
  tipo: 'Acceso' | 'Documento' | 'IA Capri' | 'Seguridad'
  descripcion: string
  status: 'completed' | 'info' | 'warning'
}

export type ActivityTableRow = ActivityRecord
