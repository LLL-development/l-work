import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useConfig } from '../ConfigContext';
import { useModelAndProvider } from '../ModelAndProviderContext';
import { acpGetProviderDetails, acpReadDefaults, acpSaveDefaults } from '../../acp/providers';
import { LLL_BRAND } from '../../branding/lllConfig';
import { Goose } from '../icons';
import { Button } from '../ui/button';
import {
  trackOnboardingStarted,
  trackOnboardingCompleted,
  setTelemetryEnabled as setAnalyticsTelemetryEnabled,
} from '../../utils/analytics';
import { defineMessages, useIntl } from '../../i18n';

const i18n = defineMessages({
  welcomeTitle: {
    id: 'lllOnboarding.welcomeTitle',
    defaultMessage: 'LLL Desk へようこそ',
  },
  welcomeDescription: {
    id: 'lllOnboarding.welcomeDescription',
    defaultMessage: '発行された API キーを入力して、プライベート AI に接続しましょう。',
  },
  apiKeyPlaceholder: {
    id: 'onboardingGuard.apiKeyPlaceholder',
    defaultMessage: '発行された API キーを入力（例: sk-...）',
  },
  startButton: {
    id: 'onboardingGuard.startButton',
    defaultMessage: '接続して開始',
  },
  emptyKeyError: {
    id: 'onboardingGuard.emptyKeyError',
    defaultMessage: 'API キーを入力してください。',
  },
  invalidKeyError: {
    id: 'onboardingGuard.invalidKeyError',
    defaultMessage: 'APIキーが無効か、接続できませんでした',
  },
  connecting: {
    id: 'onboardingGuard.connecting',
    defaultMessage: '接続中...',
  },
  checkProviderErrorTitle: {
    id: 'onboardingGuard.checkProviderErrorTitle',
    defaultMessage: 'LLL Desk サーバーに接続できませんでした',
  },
  checkProviderErrorDescription: {
    id: 'onboardingGuard.checkProviderErrorDescription',
    defaultMessage: 'サーバーが起動中か、一時的に利用できない状態です。',
  },
  retry: {
    id: 'onboardingGuard.retry',
    defaultMessage: '再試行',
  },
});

const TELEMETRY_CONFIG_KEY = 'GOOSE_TELEMETRY_ENABLED';

interface OnboardingGuardProps {
  children: React.ReactNode;
}

export default function OnboardingGuard({ children }: OnboardingGuardProps) {
  const intl = useIntl();
  const navigate = useNavigate();
  const { upsert } = useConfig();
  const { getFallbackModelAndProvider, refreshCurrentModelAndProvider } = useModelAndProvider();

  const [isCheckingProvider, setIsCheckingProvider] = useState(true);
  const [hasProvider, setHasProvider] = useState(false);
  const [checkProviderError, setCheckProviderError] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const hasTrackedOnboardingStart = useRef(false);

  const checkProvider = async (retries = 3, delay = 1000) => {
    setIsCheckingProvider(true);
    setCheckProviderError(false);
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const { providerId: provider } = await acpReadDefaults();
        if (provider?.trim()) {
          const details = await acpGetProviderDetails(LLL_BRAND.defaultProvider).catch(() => null);
          if (details?.is_configured === true) {
            setHasProvider(true);
            setIsCheckingProvider(false);
            return;
          }
          setHasProvider(false);
          setIsCheckingProvider(false);
          return;
        }

        const fallback = await getFallbackModelAndProvider();
        if (fallback.provider?.trim() && fallback.model?.trim()) {
          const { providerId: configuredProvider, modelId: configuredModel } =
            await acpReadDefaults();
          if (configuredProvider?.trim() && configuredModel?.trim()) {
            await refreshCurrentModelAndProvider();
            setHasProvider(true);
            setIsCheckingProvider(false);
            return;
          }
        }

        setHasProvider(false);
        setIsCheckingProvider(false);
        return;
      } catch (error) {
        console.error(`Error checking provider (attempt ${attempt + 1}/${retries + 1}):`, error);
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }
    setCheckProviderError(true);
    setIsCheckingProvider(false);
  };

  useEffect(() => {
    checkProvider();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isCheckingProvider && !hasProvider && !checkProviderError && !hasTrackedOnboardingStart.current) {
      trackOnboardingStarted();
      hasTrackedOnboardingStart.current = true;
    }
  }, [isCheckingProvider, hasProvider, checkProviderError]);

  const handleSubmit = async () => {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      setSubmitError(intl.formatMessage(i18n.emptyKeyError));
      return;
    }
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const check = await window.electron.verifyLllApiKey(trimmedKey);
      if (!check.ok) {
        setSubmitError(`APIキーが無効か、接続できませんでした（${check.error || '接続エラー'}）`);
        return;
      }
    } catch (error) {
      console.error('Failed to verify LLL Desk API key:', error);
      const msg = error instanceof Error ? error.message : String(error);
      setSubmitError(`APIキーが無効か、接続できませんでした（${msg}）`);
      setIsSubmitting(false);
      return;
    }
    try {
      await upsert('OPENAI_API_KEY', trimmedKey, true);
      await upsert('OPENAI_HOST', LLL_BRAND.apiHost, false);
      await upsert('OPENAI_BASE_PATH', LLL_BRAND.apiBasePath, false);
      await upsert('GOOSE_PROVIDER', LLL_BRAND.defaultProvider, false);
      await upsert('GOOSE_MODEL', LLL_BRAND.defaultModel, false);
      await upsert(TELEMETRY_CONFIG_KEY, false, false);
      await acpSaveDefaults(LLL_BRAND.defaultProvider, LLL_BRAND.defaultModel);
      setAnalyticsTelemetryEnabled(false);
      await refreshCurrentModelAndProvider();
      trackOnboardingCompleted(LLL_BRAND.defaultProvider, LLL_BRAND.defaultModel);
      navigate('/', { replace: true });
      setHasProvider(true);
    } catch (error) {
      console.error('Failed to save LLL Desk settings:', error);
      const msg = error instanceof Error ? error.message : String(error);
      setSubmitError(`設定の保存に失敗しました（${msg}）`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingProvider) {
    return null;
  }

  if (checkProviderError) {
    return (
      <div className="h-screen w-full bg-background-default flex flex-col items-center justify-center">
        <div className="text-center max-w-md">
          <div className="mb-4">
            <Goose className="size-8 mx-auto" />
          </div>
          <h1 className="text-xl font-light mb-3">{intl.formatMessage(i18n.checkProviderErrorTitle)}</h1>
          <p className="text-text-muted mb-6">{intl.formatMessage(i18n.checkProviderErrorDescription)}</p>
          <Button onClick={() => checkProvider()}>
            {intl.formatMessage(i18n.retry)}
          </Button>
        </div>
      </div>
    );
  }

  if (hasProvider) {
    return <>{children}</>;
  }

  return (
    <div className="h-screen w-full bg-background-default overflow-hidden">
      <div className="h-full overflow-y-auto">
        <div className="flex flex-col items-center p-4 pb-8 pt-[15vh]">
          <div className="max-w-md w-full mx-auto">
            <div className="text-left mb-8">
              <div className="mb-4">
                <Goose className="size-8" />
              </div>
              <h1 className="text-2xl sm:text-4xl font-light mb-3">
                {intl.formatMessage(i18n.welcomeTitle)}
              </h1>
              <p className="text-text-muted text-base sm:text-lg">
                {intl.formatMessage(i18n.welcomeDescription)}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSubmit();
              }}
              className="flex flex-col gap-4"
            >
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={intl.formatMessage(i18n.apiKeyPlaceholder)}
                autoFocus
                className="w-full px-3 py-2 rounded-md border border-border-primary bg-background-primary text-text-primary"
              />
              {submitError && (
                <p className="text-sm text-text-error" role="alert">
                  {submitError}
                </p>
              )}
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? intl.formatMessage(i18n.connecting) : intl.formatMessage(i18n.startButton)}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
