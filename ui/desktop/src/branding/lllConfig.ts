export interface LllModelPreset {
  id: string;
  label: string;
  subtitle: string;
  thinkingLevel: 'off' | 'high';
}

export const LLL_BRAND = {
  appName: 'LLL Desk',
  bundleName: 'LLLDesk',
  apiHost: 'https://api.live-laugh-love.tech',
  apiBasePath: 'v1/chat/completions',
  defaultProvider: 'openai',
  defaultModel: 'lll-think',
  updaterOwner: 'LLL-development',
  updaterRepo: 'lll-desk',
} as const;

export const LLL_MODELS: readonly LllModelPreset[] = [
  {
    id: 'lll-think',
    label: 'じっくり思考',
    subtitle: '提案書・壁打ち・設計向け（思考オン）',
    thinkingLevel: 'high',
  },
  {
    id: 'lll-fast',
    label: '標準・高速',
    subtitle: 'HTMLモック・修正・軽作業向け（思考オフ）',
    thinkingLevel: 'off',
  },
];

export const PLAIN_CHAT_DIR_NAME = 'lll-desk-plain-chat';

export function isPlainChatWorkingDir(dir: string | null | undefined): boolean {
  if (!dir) return true;
  const normalized = dir.replace(/[\\/]+$/, '');
  return (
    normalized.endsWith('/' + PLAIN_CHAT_DIR_NAME) ||
    normalized.endsWith('\\' + PLAIN_CHAT_DIR_NAME) ||
    normalized === PLAIN_CHAT_DIR_NAME
  );
}

export function getLllModelById(id: string | null | undefined): LllModelPreset | undefined {
  if (!id) return undefined;
  return LLL_MODELS.find((m) => m.id === id);
}

export function getUpdaterRepoConfig(
  env: Record<string, string | undefined> = process.env
): { owner: string; repo: string; bundleName: string } {
  return {
    owner: env.GITHUB_OWNER || LLL_BRAND.updaterOwner,
    repo: env.GITHUB_REPO || LLL_BRAND.updaterRepo,
    bundleName: env.GOOSE_BUNDLE_NAME || LLL_BRAND.bundleName,
  };
}
