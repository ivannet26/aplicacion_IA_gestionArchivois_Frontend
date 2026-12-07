import { useCloudAiSettings } from '@renderer/hooks/useCloudAiSettings'
import { useLocalAiModels } from '@renderer/hooks/useLocalAiModels'
import { useVoicePreview } from '@renderer/hooks/useVoicePreview'
import { setActiveAudioVolume } from '@renderer/services/aiVoiceService'
import type { AIModelSettings } from '@renderer/types/aiSettings.types'
import type { ThemeMode } from '@renderer/types/dashboard.types'
import CloudCatalogSection from './CloudCatalogSection'
import CloudDiscoverySection from './CloudDiscoverySection'
import CloudProviderComposer from './CloudProviderComposer'
import EngineModeSection from './EngineModeSection'
import LocalModelsSection from './LocalModelsSection'
import VoiceSettingsSection from './VoiceSettingsSection'
import { getSettingsToneClasses } from './settingsThemeClasses'

interface ModelSettingsPanelProps {
  theme: ThemeMode
  formState: AIModelSettings
  setFormState: React.Dispatch<React.SetStateAction<AIModelSettings>>
  modelsStoragePath: string
  effectiveAdminView: boolean
  onNotify: (message: string) => void
}

export default function ModelSettingsPanel({
  theme,
  formState,
  setFormState,
  modelsStoragePath,
  effectiveAdminView,
  onNotify
}: ModelSettingsPanelProps): React.JSX.Element {
  const isLight = theme === 'light'
  const tones = getSettingsToneClasses(isLight)

  const cloud = useCloudAiSettings({
    isLight,
    formState,
    setFormState,
    effectiveAdminView,
    onNotify
  })

  const local = useLocalAiModels({
    formState,
    setFormState,
    modelsStoragePath,
    onNotify
  })

  const voice = useVoicePreview({ formState, setFormState, modelsStoragePath })

  return (
    <div className={`flex flex-col divide-y ${tones.dividerColor}`}>
      <EngineModeSection
        mode={formState.mode}
        apiModel={formState.apiModel}
        localModelName={formState.localModelName}
        onChangeMode={(mode) => setFormState((prev) => ({ ...prev, mode }))}
        tones={tones}
      />

      {formState.mode === 'api' ? (
        <div className={`flex flex-col divide-y ${tones.dividerColor}`}>
          {effectiveAdminView && (
            <>
              <CloudProviderComposer
                inspectedProvider={cloud.inspectedProvider}
                activeProviderLabel={cloud.activeProviderLabel}
                currentProviderKey={cloud.currentProviderKey}
                showApiKey={cloud.showApiKey}
                discovering={cloud.discovering}
                hasNewDraftKey={cloud.hasNewDraftKey}
                hasSavedMask={cloud.hasSavedMask}
                inspectedStatusMeta={cloud.getProviderStatusMeta(cloud.inspectedProvider)}
                getProviderStatusMeta={cloud.getProviderStatusMeta}
                onSelectProvider={cloud.handleSelectProvider}
                onChangeKey={cloud.handleProviderKeyChange}
                onToggleShowApiKey={() => cloud.setShowApiKey((v) => !v)}
                onDiscoverModels={cloud.handleDiscoverModels}
                tones={tones}
              />

              <CloudDiscoverySection
                inspectedProvider={cloud.inspectedProvider}
                activeProviderLabel={cloud.activeProviderLabel}
                activeCapability={cloud.activeCapability}
                activeCapabilityLabel={cloud.activeCapabilityLabel}
                cloudCatalog={formState.cloudCatalog}
                inspectedDiscovery={cloud.inspectedDiscovery}
                discoveredForCapability={cloud.discoveredForCapability}
                showManualInput={cloud.showManualInput}
                manualModelId={cloud.manualModelId}
                onSelectCapability={cloud.setActiveCapability}
                onToggleManualInput={() => cloud.setShowManualInput((prev) => !prev)}
                onChangeManualModelId={cloud.setManualModelId}
                onAddManualModel={cloud.handleAddManualModel}
                onToggleDiscoveredModel={cloud.handleToggleDiscoveredModel}
                tones={tones}
              />
            </>
          )}

          <CloudCatalogSection
            effectiveAdminView={effectiveAdminView}
            activeCapability={cloud.activeCapability}
            activeCapabilityLabel={cloud.activeCapabilityLabel}
            catalogForCapability={cloud.catalogForCapability}
            apiEndpoint={formState.apiEndpoint}
            testingProxy={cloud.testingProxy}
            isModelActiveInCapability={cloud.isModelActiveInCapability}
            onSelectCapability={cloud.setActiveCapability}
            onToggleAvailability={cloud.handleToggleCloudAvailability}
            onActivateModel={cloud.handleActivateCloudModel}
            onRemoveModel={cloud.handleRemoveCatalogModel}
            onChangeEndpoint={(apiEndpoint) => setFormState((prev) => ({ ...prev, apiEndpoint }))}
            onTestProxy={cloud.handleTestProxy}
            tones={tones}
          />
        </div>
      ) : (
        <LocalModelsSection
          localCatalog={formState.localCatalog}
          selectedLocalModelId={formState.selectedLocalModelId}
          localBaseUrl={formState.localBaseUrl}
          localContextWindow={formState.localContextWindow}
          quantizeKvCache={formState.quantizeKvCache}
          disableThinkingOnToolCalls={formState.disableThinkingOnToolCalls}
          effectiveAdminView={effectiveAdminView}
          startingModelId={local.startingModelId}
          testingLocal={local.testingLocal}
          localHealthLabel={local.localHealthLabel}
          downloadStageByModel={local.downloadStageByModel}
          onInstallModel={local.handleInstallLocalModel}
          onCancelDownload={local.handleCancelDownload}
          onToggleStartModel={local.handleToggleStartLocalModel}
          onUpdateModelUrl={(modelId, downloadUrl) =>
            local.updateLocalModel(modelId, (item) => ({ ...item, downloadUrl }))
          }
          onChangeLocalBaseUrl={(localBaseUrl) =>
            setFormState((prev) => ({ ...prev, localBaseUrl }))
          }
          onChangeLocalContextWindow={(localContextWindow) =>
            setFormState((prev) => ({ ...prev, localContextWindow }))
          }
          onTestLocalConnection={local.handleTestLocalConnection}
          onToggleQuantizeKvCache={(quantizeKvCache) =>
            setFormState((prev) => ({ ...prev, quantizeKvCache }))
          }
          onToggleDisableThinking={(disableThinkingOnToolCalls) =>
            setFormState((prev) => ({ ...prev, disableThinkingOnToolCalls }))
          }
          tones={tones}
        />
      )}

      <VoiceSettingsSection
        autoFallbackToLocalOnQuota={formState.autoFallbackToLocalOnQuota}
        voicePipelineMode={formState.voicePipelineMode}
        voiceProfile={formState.voiceProfile}
        voiceSpeed={formState.voiceSpeed}
        voiceVolume={formState.voiceVolume ?? 0.8}
        testingVoice={voice.testingVoice}
        voiceStatus={voice.voiceStatus}
        localVoiceStatus={voice.localVoiceStatus}
        installingVoice={voice.installingVoice}
        voiceInstallProgress={voice.voiceInstallProgress}
        onToggleFallback={(autoFallbackToLocalOnQuota) =>
          setFormState((prev) => ({ ...prev, autoFallbackToLocalOnQuota }))
        }
        onChangePipeline={voice.handleVoicePipelineChange}
        onChangeVoiceProfile={(voiceProfile) =>
          setFormState((prev) => ({ ...prev, voiceProfile }))
        }
        onChangeVoiceSpeed={(voiceSpeed) => setFormState((prev) => ({ ...prev, voiceSpeed }))}
        onChangeVoiceVolume={(voiceVolume) => {
          setActiveAudioVolume(voiceVolume)
          setFormState((prev) => ({ ...prev, voiceVolume }))
        }}
        onTestVoice={voice.handleTestVoice}
        onInstallLocalVoice={voice.handleInstallLocalVoice}
        onCancelLocalVoiceInstall={voice.handleCancelLocalVoiceInstall}
        tones={tones}
      />
    </div>
  )
}
