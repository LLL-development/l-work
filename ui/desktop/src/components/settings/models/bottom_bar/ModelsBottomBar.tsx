import { Bot, Check, LoaderCircle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useModelAndProvider } from '../../../ModelAndProviderContext';
import { View } from '../../../../utils/navigationUtils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../ui/dropdown-menu';
import { getProviderMetadata } from '../modelInterface';
import { getModelDisplayName } from '../predefinedModelsUtils';

import { defineMessages, useIntl } from '../../../../i18n';
import type { Message } from '../../../../types/message';
import { LLL_BRAND, LLL_MODELS, getLllModelById } from '../../../../branding/lllConfig';

const i18n = defineMessages({
  selectModel: {
    id: 'modelsBottomBar.selectModel',
    defaultMessage: 'Select Model',
  },
  switchMode: {
    id: 'modelsBottomBar.switchMode',
    defaultMessage: 'モード・思考量の切替',
  },
  loadingModel: {
    id: 'modelsBottomBar.loadingModel',
    defaultMessage: 'Loading model...',
  },
});

interface ModelsBottomBarProps {
  sessionId: string | null;
  dropdownRef: React.RefObject<HTMLDivElement>;
  setView: (view: View) => void;
  sessionModel?: string | null;
  sessionProvider?: string | null;
  latestInference?: Message['metadata']['inference'] | null;
  onModelChanged: (override: { model: string; provider: string }) => void;
  sessionLoaded?: boolean;
  disabled: boolean;
}

export default function ModelsBottomBar({
  sessionId,
  dropdownRef,
  // setView / latestInference are kept in the props for call-site compatibility;
  // the LLL one-click mode switcher no longer opens provider modals.
  sessionModel,
  sessionProvider,
  onModelChanged,
  sessionLoaded,
  disabled,
}: ModelsBottomBarProps) {
  // ChatInput owns the override state and passes effective model/provider as sessionModel/sessionProvider.
  // Fall back to config defaults when no session-specific model is available.
  const {
    currentModel: configModel,
    currentProvider: configProvider,
    changeModel,
  } = useModelAndProvider();
  const currentModel = sessionModel ?? configModel;
  const currentProvider = sessionProvider ?? configProvider;

  const intl = useIntl();
  const [displayModelName, setDisplayModelName] = useState<string>(
    intl.formatMessage(i18n.selectModel)
  );
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [providerDefaultModel, setProviderDefaultModel] = useState<string | null>(null);

  // Show a visible loading placeholder while session metadata is still being fetched,
  // rather than flashing the config default or leaving the footer blank.
  const isModelLoading = Boolean(sessionId && !sessionLoaded);
  const displayModel = currentModel || providerDefaultModel || displayModelName;
  const loadingModelLabel = intl.formatMessage(i18n.loadingModel);

  // LLL Desk: show the friendly mode label (e.g. じっくり思考) instead of internal
  // provider/model names. Unknown models fall back to the raw display model.
  const activePreset = getLllModelById(currentModel);
  const triggerLabel = isModelLoading
    ? loadingModelLabel
    : activePreset
      ? activePreset.label
      : displayModel;
  // The hover tooltip must not leak the internal provider/model id
  // (e.g. "openai/lll-think") — show the friendly mode label/subtitle instead.
  const triggerTitle = activePreset
    ? `${activePreset.label} — ${activePreset.subtitle}`
    : triggerLabel;

  // Fetch provider default model when provider changes and no current model
  useEffect(() => {
    if (currentProvider && !currentModel) {
      (async () => {
        try {
          const metadata = await getProviderMetadata(currentProvider);
          setProviderDefaultModel(metadata.default_model);
        } catch (error) {
          console.error('Failed to get provider default model:', error);
          setProviderDefaultModel(null);
        }
      })();
    } else if (currentModel) {
      setProviderDefaultModel(null);
    }
  }, [currentProvider, currentModel]);

  useEffect(() => {
    if (!currentModel) return;
    setDisplayModelName(getModelDisplayName(currentModel));
  }, [currentModel]);

  const handlePresetSelect = async (presetId: string) => {
    const success = await changeModel(sessionId, {
      name: presetId,
      provider: LLL_BRAND.defaultProvider,
    });
    if (success) {
      onModelChanged({ model: presetId, provider: LLL_BRAND.defaultProvider });
    }
    setIsModelMenuOpen(false);
  };

  return (
    <div className="relative flex items-center" ref={dropdownRef}>
      <DropdownMenu open={isModelMenuOpen} onOpenChange={setIsModelMenuOpen}>
        <DropdownMenuTrigger
          disabled={disabled}
          className="flex items-center hover:cursor-pointer max-w-[180px] md:max-w-[200px] lg:max-w-[380px] min-w-0 text-text-primary/70 hover:text-text-primary transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex items-center truncate max-w-[130px] md:max-w-[200px] lg:max-w-[360px] min-w-0">
            <Bot className="mr-1 h-4 w-4 flex-shrink-0" />
            {isModelLoading ? (
              <span
                data-testid="model-loading-state"
                className="inline-flex items-center gap-1 truncate text-xs"
              >
                <LoaderCircle className="h-3 w-3 animate-spin flex-shrink-0" />
                <span className="truncate">{triggerLabel}</span>
              </span>
            ) : (
              <span
                className="truncate text-xs"
                data-testid="model-trigger-label"
                title={triggerTitle}
              >
                {triggerLabel}
              </span>
            )}
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="center" className="w-72 text-sm">
          <h6 className="text-xs text-text-primary mt-2 ml-2">
            {intl.formatMessage(i18n.switchMode)}
          </h6>
          {LLL_MODELS.map((preset) => (
            <DropdownMenuItem
              key={preset.id}
              data-testid={`lll-model-option-${preset.id}`}
              onSelect={() => void handlePresetSelect(preset.id)}
            >
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{preset.label}</span>
                <span className="truncate text-xs text-text-secondary">{preset.subtitle}</span>
              </div>
              {currentModel === preset.id && <Check className="ml-auto h-4 w-4 flex-shrink-0" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
