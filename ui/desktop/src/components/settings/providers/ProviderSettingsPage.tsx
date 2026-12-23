import { useState } from 'react';
import { ScrollArea } from '../../ui/scroll-area';
import BackButton from '../../ui/BackButton';
import { Button } from '../../ui/button';
import { acpSaveDefaults } from '../../../acp/providers';
import { useConfig } from '../../ConfigContext';
import { LLL_BRAND } from '../../../branding/lllConfig';
import { defineMessages, useIntl } from '../../../i18n';

const i18n = defineMessages({
  title: {
    id: 'providerSettings.lllTitle',
    defaultMessage: 'LLL プライベート AI 接続設定',
  },
  description: {
    id: 'providerSettings.lllDescription',
    defaultMessage: 'LLL Desk の API キーを再設定します。キーは暗号化されてローカルに保存されます。',
  },
  apiKeyPlaceholder: {
    id: 'providerSettings.apiKeyPlaceholder',
    defaultMessage: '発行された API キーを入力（例: sk-...）',
  },
  saveButton: {
    id: 'providerSettings.saveButton',
    defaultMessage: 'キーを検証して保存',
  },
  emptyKeyError: {
    id: 'providerSettings.emptyKeyError',
    defaultMessage: 'API キーを入力してください。',
  },
  invalidKeyError: {
    id: 'providerSettings.invalidKeyError',
    defaultMessage: 'APIキーが無効か、接続できませんでした',
  },
  saveSuccess: {
    id: 'providerSettings.saveSuccess',
    defaultMessage: 'API キーを保存しました',
  },
  saving: {
    id: 'providerSettings.saving',
    defaultMessage: '検証中...',
  },
});

interface ProviderSettingsProps {
  onClose: () => void;
  isOnboarding: boolean;
}

export default function ProviderSettings({ onClose }: ProviderSettingsProps) {
  const intl = useIntl();
  const { upsert } = useConfig();
  const [apiKey, setApiKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSave = async () => {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      setStatus({ kind: 'error', message: intl.formatMessage(i18n.emptyKeyError) });
      return;
    }
    setStatus(null);
    setIsSaving(true);
    try {
      const check = await window.electron.verifyLllApiKey(trimmedKey);
      if (!check.ok) {
        setStatus({
          kind: 'error',
          message: `APIキーが無効か、接続できませんでした（${check.error || '接続エラー'}）`,
        });
        return;
      }
      await upsert('OPENAI_API_KEY', trimmedKey, true);
      await acpSaveDefaults(LLL_BRAND.defaultProvider, LLL_BRAND.defaultModel);
      setApiKey('');
      setStatus({ kind: 'success', message: intl.formatMessage(i18n.saveSuccess) });
    } catch (error) {
      console.error('Failed to validate and save API key:', error);
      const msg = error instanceof Error ? error.message : String(error);
      setStatus({
        kind: 'error',
        message: `APIキーが無効か、接続できませんでした（${msg}）`,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="h-screen w-full flex flex-col bg-background-primary text-text-primary">
      <ScrollArea className="flex-1 w-full">
        <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 md:px-8 pt-12 pb-4">
          <div className="flex flex-col pb-8 border-b border-border-primary">
            <div className="flex items-center pt-2 mb-1 no-drag">
              <BackButton onClick={onClose} />
            </div>
            <h1 className="text-4xl font-light mb-4 pt-6" data-testid="provider-selection-heading">
              {intl.formatMessage(i18n.title)}
            </h1>
            <p className="text-sm sm:text-base text-text-secondary max-w-full sm:max-w-2xl">
              {intl.formatMessage(i18n.description)}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSave();
            }}
            className="flex flex-col gap-4 py-8"
          >
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={intl.formatMessage(i18n.apiKeyPlaceholder)}
              className="w-full px-3 py-2 rounded-md border border-border-primary bg-background-primary text-text-primary"
            />
            {status && (
              <p
                role="alert"
                className={`text-sm ${status.kind === 'error' ? 'text-text-error' : 'text-text-secondary'}`}
              >
                {status.message}
              </p>
            )}
            <Button type="submit" disabled={isSaving} className="self-start">
              {isSaving ? intl.formatMessage(i18n.saving) : intl.formatMessage(i18n.saveButton)}
            </Button>
          </form>
        </div>
      </ScrollArea>
    </div>
  );
}
