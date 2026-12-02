import DashboardLayout from '@renderer/layouts/DashboardLayout'
import HomeOverview from './HomeOverview'
import SettingsView from './SettingsView'
import UserProfileView from './UserProfileView'
import CustomToolsView from './CustomToolsView'
import SectionPlaceholderView from './SectionPlaceholderView'
import type {
  AIModelSettings,
  AppearanceSettings,
  CustomToolDefinition,
  DashboardSectionId,
  GeneralClientSettings,
  ThemeMode,
  UserProfileData
} from '@renderer/types/dashboard.types'

interface MainContentProps {
  activeSection: DashboardSectionId
  onSelectSection: (section: DashboardSectionId) => void
  theme: ThemeMode
  onToggleTheme: () => void
  appearance: AppearanceSettings
  onUpdateAppearance: (next: AppearanceSettings) => void
  generalSettings: GeneralClientSettings
  onUpdateGeneralSettings: (next: GeneralClientSettings) => void
  aiSettings: AIModelSettings
  onUpdateAiSettings: (next: AIModelSettings) => void
  customTools: CustomToolDefinition[]
  onUpdateCustomTools: (next: CustomToolDefinition[]) => void
  userProfile: UserProfileData
  onUpdateUserProfile: (next: UserProfileData) => Promise<void>
  searchQuery: string
  onSearchChange: (q: string) => void
  pendingRequestsCount: number
  onPendingRequestsChange: (count: number) => void
  canManageRoles: boolean
}

export default function MainContent({
  activeSection,
  onSelectSection,
  theme,
  onToggleTheme,
  appearance,
  onUpdateAppearance,
  generalSettings,
  onUpdateGeneralSettings,
  aiSettings,
  onUpdateAiSettings,
  customTools,
  onUpdateCustomTools,
  userProfile,
  onUpdateUserProfile,
  searchQuery,
  onSearchChange,
  pendingRequestsCount,
  onPendingRequestsChange,
  canManageRoles
}: MainContentProps): React.JSX.Element {
  return (
    <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-transparent">
      {/* Cabecera Superior con Blur */}
      <DashboardLayout
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        theme={theme}
        onToggleTheme={onToggleTheme}
        userProfile={userProfile}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
      />

      {/* Área de Contenido con Scroll Personalizado */}
      <main className="relative z-10 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
        {activeSection === 'inicio' && (
          <HomeOverview
            theme={theme}
            aiSettings={aiSettings}
            userProfile={userProfile}
            pendingRequestsCount={pendingRequestsCount}
            onNavigate={onSelectSection}
          />
        )}

        {activeSection === 'herramientas' && (
          <CustomToolsView theme={theme} tools={customTools} onUpdateTools={onUpdateCustomTools} />
        )}

        {activeSection === 'configuracion' && (
          <SettingsView
            theme={theme}
            appearance={appearance}
            onUpdateAppearance={onUpdateAppearance}
            generalSettings={generalSettings}
            onUpdateGeneralSettings={onUpdateGeneralSettings}
            settings={aiSettings}
            onUpdateSettings={onUpdateAiSettings}
            canManageModels={canManageRoles}
            onNavigateProfile={() => onSelectSection('perfil')}
          />
        )}

        {activeSection === 'perfil' && (
          <UserProfileView
            theme={theme}
            profileData={userProfile}
            onUpdateProfile={onUpdateUserProfile}
          />
        )}

        {activeSection !== 'inicio' &&
          activeSection !== 'herramientas' &&
          activeSection !== 'configuracion' &&
          activeSection !== 'perfil' && (
            <SectionPlaceholderView
              section={activeSection}
              theme={theme}
              aiSettings={aiSettings}
              onPendingCountChange={onPendingRequestsChange}
              canManageRoles={canManageRoles}
              onBackHome={() => onSelectSection('inicio')}
            />
          )}
      </main>
    </div>
  )
}
