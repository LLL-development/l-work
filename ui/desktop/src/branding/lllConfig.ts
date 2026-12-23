export interface LllModelPreset {
  id: string;
  label: string;
  subtitle: string;
  thinkingLevel: 'off' | 'high' | 'deep';
}

export const LLL_BRAND = {
  appName: 'L-Work',
  bundleName: 'L-Work',
  apiHost: 'https://api.live-laugh-love.tech',
  apiBasePath: 'v1/chat/completions',
  defaultProvider: 'openai',
  defaultModel: 'lll-think',
  updaterOwner: 'LLL-development',
  updaterRepo: 'l-work',
} as const;

export const LLL_MODELS: readonly LllModelPreset[] = [
  {
    id: 'lll-deep',
    label: '徹底思考・自己検証',
    subtitle: '重要提案書・HTMLモック・深い設計向け（思考オン＋自己レビュー）',
    thinkingLevel: 'deep',
  },
  {
    id: 'lll-think',
    label: 'じっくり思考',
    subtitle: '壁打ち・構成整理・通常資料向け（思考オン）',
    thinkingLevel: 'high',
  },
  {
    id: 'lll-fast',
    label: '標準・高速',
    subtitle: '軽快なチャット・文章修正・素早い確認向け（思考オフ）',
    thinkingLevel: 'off',
  },
];

export const PLAIN_CHAT_DIR_NAME = 'l-work-plain-chat';

// Directory name used before the L-Work rebrand; kept so existing users' plain-chat
// working directories are still recognized.
const LEGACY_PLAIN_CHAT_DIR_NAME = 'lll-desk-plain-chat';

export function isPlainChatWorkingDir(dir: string | null | undefined): boolean {
  if (!dir) return true;
  const normalized = dir.replace(/[\\/]+$/, '');
  return [PLAIN_CHAT_DIR_NAME, LEGACY_PLAIN_CHAT_DIR_NAME].some(
    (name) =>
      normalized.endsWith('/' + name) || normalized.endsWith('\\' + name) || normalized === name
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
