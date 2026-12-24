import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  LLL_BRAND,
  LLL_MODELS,
  PLAIN_CHAT_DIR_NAME,
  getLllModelById,
  getUpdaterRepoConfig,
  isPlainChatWorkingDir,
} from '../lllConfig';
import { L_WORK_MANAGED_VERSION, LLL_BUILTIN_RECIPES, ensureLllPresets } from '../lllPresets';

describe('LLL_BRAND', () => {
  it('holds the L-Work branding constants', () => {
    expect(LLL_BRAND.appName).toBe('L-Work');
    expect(LLL_BRAND.bundleName).toBe('L-Work');
    expect(LLL_BRAND.apiHost).toBe('https://api.live-laugh-love.tech');
    expect(LLL_BRAND.apiBasePath).toBe('v1/chat/completions');
    expect(LLL_BRAND.defaultProvider).toBe('openai');
    expect(LLL_BRAND.defaultModel).toBe('lll-think');
    expect(LLL_BRAND.updaterOwner).toBe('LLL-development');
    expect(LLL_BRAND.updaterRepo).toBe('l-work');
  });
});

describe('LLL_MODELS', () => {
  it('defines the three model presets', () => {
    expect(LLL_MODELS.map((m) => m.id)).toEqual(['lll-deep', 'lll-think', 'lll-fast']);
    expect(LLL_MODELS[0].thinkingLevel).toBe('deep');
    expect(LLL_MODELS[1].thinkingLevel).toBe('high');
    expect(LLL_MODELS[2].thinkingLevel).toBe('off');
    expect(LLL_MODELS[0].label).toBe('徹底思考・自己検証');
    expect(LLL_MODELS[1].label).toBe('じっくり思考');
    expect(LLL_MODELS[2].label).toBe('標準・高速');
  });
});

describe('ensureLllPresets', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const dir = tmpDirs.pop();
      if (dir) fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  function makeTmpDir(): string {
    const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'lll-presets-'));
    tmpDirs.push(dir);
    return dir;
  }

  it('creates .goosehints and the three builtin recipes', () => {
    const home = makeTmpDir();
    const result = ensureLllPresets(home);

    const gooseDir = path.join(home, '.config', 'goose');
    const recipesDir = path.join(gooseDir, 'recipes');

    const hintsFile = path.join(gooseDir, '.goosehints');
    expect(fs.existsSync(hintsFile)).toBe(true);
    expect(fs.readFileSync(hintsFile, 'utf8').split('\n')[0]).toBe(
      `<!-- l-work-managed-version: ${L_WORK_MANAGED_VERSION} -->`,
    );
    expect(LLL_BUILTIN_RECIPES.map((r) => r.filename)).toEqual([
      'lll-proposal.yaml',
      'lll-html-mock.yaml',
      'lll-brainstorm.yaml',
    ]);
    for (const recipe of LLL_BUILTIN_RECIPES) {
      const file = path.join(recipesDir, recipe.filename);
      expect(fs.existsSync(file)).toBe(true);
      expect(fs.readFileSync(file, 'utf8').split('\n')[0]).toBe(
        `# l-work-managed-version: ${L_WORK_MANAGED_VERSION}`,
      );
    }
    expect(result.created).toHaveLength(4);
    expect(result.updated).toHaveLength(0);
    expect(result.skipped).toHaveLength(0);
  });

  it('skips everything on a second call without touching the files', () => {
    const home = makeTmpDir();
    ensureLllPresets(home);

    const hintsFile = path.join(home, '.config', 'goose', '.goosehints');
    const hintsBefore = fs.readFileSync(hintsFile, 'utf8');

    const second = ensureLllPresets(home);
    expect(second.created).toHaveLength(0);
    expect(second.updated).toHaveLength(0);
    expect(second.skipped).toHaveLength(4);
    expect(fs.readFileSync(hintsFile, 'utf8')).toBe(hintsBefore);
  });

  it('auto-upgrades managed files carrying an older managed-version marker', () => {
    const home = makeTmpDir();
    const gooseDir = path.join(home, '.config', 'goose');
    const recipesDir = path.join(gooseDir, 'recipes');
    fs.mkdirSync(recipesDir, { recursive: true });

    const hintsFile = path.join(gooseDir, '.goosehints');
    const proposalFile = path.join(recipesDir, 'lll-proposal.yaml');
    fs.writeFileSync(hintsFile, '<!-- l-work-managed-version: 1 -->\n古いヒント\n', 'utf8');
    fs.writeFileSync(
      proposalFile,
      '# l-work-managed-version: 1\nversion: "1.0.0"\ntitle: "旧レシピ"\n',
      'utf8',
    );

    const result = ensureLllPresets(home);

    expect(result.updated).toContain(hintsFile);
    expect(result.updated).toContain(proposalFile);
    expect(result.created).toHaveLength(2); // 残りの2レシピは新規作成
    expect(result.skipped).toHaveLength(0); // 自動アップグレードしたファイルは skipped に登録されない

    const hints = fs.readFileSync(hintsFile, 'utf8');
    expect(hints.split('\n')[0]).toBe(`<!-- l-work-managed-version: ${L_WORK_MANAGED_VERSION} -->`);
    expect(hints).toContain('A4レイアウトHTML提案書');

    const proposal = fs.readFileSync(proposalFile, 'utf8');
    expect(proposal.split('\n')[0]).toBe(`# l-work-managed-version: ${L_WORK_MANAGED_VERSION}`);
    expect(proposal).toContain('ROI試算表');
    expect(proposal).toContain('CFO');
  });

  it('never overwrites user files without a managed-version marker', () => {
    const home = makeTmpDir();
    const gooseDir = path.join(home, '.config', 'goose');
    const recipesDir = path.join(gooseDir, 'recipes');
    fs.mkdirSync(recipesDir, { recursive: true });

    const hintsFile = path.join(gooseDir, '.goosehints');
    const proposalFile = path.join(recipesDir, 'lll-proposal.yaml');
    fs.writeFileSync(hintsFile, 'ユーザーがマーカーを消して独自編集したヒント', 'utf8');
    fs.writeFileSync(proposalFile, 'version: "9.9.9"\ntitle: "ユーザー独自レシピ"\n', 'utf8');

    const result = ensureLllPresets(home);

    expect(result.updated).toHaveLength(0);
    expect(result.skipped).toContain(hintsFile);
    expect(result.skipped).toContain(proposalFile);
    expect(fs.readFileSync(hintsFile, 'utf8')).toBe('ユーザーがマーカーを消して独自編集したヒント');
    expect(fs.readFileSync(proposalFile, 'utf8')).toBe('version: "9.9.9"\ntitle: "ユーザー独自レシピ"\n');
  });
});

describe('isPlainChatWorkingDir', () => {
  it('treats empty, null and undefined as plain chat', () => {
    expect(isPlainChatWorkingDir('')).toBe(true);
    expect(isPlainChatWorkingDir(null)).toBe(true);
    expect(isPlainChatWorkingDir(undefined)).toBe(true);
  });

  it('matches the plain chat dir at the end of a path', () => {
    expect(isPlainChatWorkingDir(`/home/user/${PLAIN_CHAT_DIR_NAME}`)).toBe(true);
    expect(isPlainChatWorkingDir(`/home/user/${PLAIN_CHAT_DIR_NAME}/`)).toBe(true);
    expect(isPlainChatWorkingDir(`C:\\Users\\me\\${PLAIN_CHAT_DIR_NAME}`)).toBe(true);
    expect(isPlainChatWorkingDir(`C:\\Users\\me\\${PLAIN_CHAT_DIR_NAME}\\`)).toBe(true);
    expect(isPlainChatWorkingDir(PLAIN_CHAT_DIR_NAME)).toBe(true);
  });

  it('still matches the legacy lll-desk plain chat dir', () => {
    expect(isPlainChatWorkingDir('/home/user/lll-desk-plain-chat')).toBe(true);
    expect(isPlainChatWorkingDir('/home/user/lll-desk-plain-chat/')).toBe(true);
    expect(isPlainChatWorkingDir('C:\\Users\\me\\lll-desk-plain-chat')).toBe(true);
    expect(isPlainChatWorkingDir('lll-desk-plain-chat')).toBe(true);
  });

  it('returns false for regular folders', () => {
    expect(isPlainChatWorkingDir('/home/user/projects')).toBe(false);
    expect(isPlainChatWorkingDir(`/home/user/${PLAIN_CHAT_DIR_NAME}-extra`)).toBe(false);
    expect(isPlainChatWorkingDir('/home/user/not-lll-desk-plain-chat')).toBe(false);
  });
});

describe('getLllModelById', () => {
  it('finds presets by id', () => {
    expect(getLllModelById('lll-think')?.thinkingLevel).toBe('high');
    expect(getLllModelById('lll-fast')?.thinkingLevel).toBe('off');
  });

  it('returns undefined for unknown or empty ids', () => {
    expect(getLllModelById('nope')).toBeUndefined();
    expect(getLllModelById('')).toBeUndefined();
    expect(getLllModelById(null)).toBeUndefined();
    expect(getLllModelById(undefined)).toBeUndefined();
  });
});

describe('getUpdaterRepoConfig', () => {
  it('falls back to the LLL defaults', () => {
    expect(getUpdaterRepoConfig({})).toEqual({
      owner: 'LLL-development',
      repo: 'l-work',
      bundleName: 'L-Work',
    });
  });

  it('lets environment variables override the defaults', () => {
    expect(
      getUpdaterRepoConfig({
        GITHUB_OWNER: 'acme',
        GITHUB_REPO: 'widget',
        GOOSE_BUNDLE_NAME: 'Widget',
      })
    ).toEqual({ owner: 'acme', repo: 'widget', bundleName: 'Widget' });
  });
});
