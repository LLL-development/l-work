import { describe, expect, it } from 'vitest';
import {
  LLL_BRAND,
  LLL_MODELS,
  PLAIN_CHAT_DIR_NAME,
  getLllModelById,
  getUpdaterRepoConfig,
  isPlainChatWorkingDir,
} from '../lllConfig';

describe('LLL_BRAND', () => {
  it('holds the LLL Desk branding constants', () => {
    expect(LLL_BRAND.appName).toBe('LLL Desk');
    expect(LLL_BRAND.bundleName).toBe('LLLDesk');
    expect(LLL_BRAND.apiHost).toBe('https://api.live-laugh-love.tech');
    expect(LLL_BRAND.apiBasePath).toBe('v1/chat/completions');
    expect(LLL_BRAND.defaultProvider).toBe('openai');
    expect(LLL_BRAND.defaultModel).toBe('lll-think');
    expect(LLL_BRAND.updaterOwner).toBe('LLL-development');
    expect(LLL_BRAND.updaterRepo).toBe('lll-desk');
  });
});

describe('LLL_MODELS', () => {
  it('defines the two model presets', () => {
    expect(LLL_MODELS.map((m) => m.id)).toEqual(['lll-think', 'lll-fast']);
    expect(LLL_MODELS[0].thinkingLevel).toBe('high');
    expect(LLL_MODELS[1].thinkingLevel).toBe('off');
    expect(LLL_MODELS[0].label).toBe('じっくり思考');
    expect(LLL_MODELS[1].label).toBe('標準・高速');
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
      repo: 'lll-desk',
      bundleName: 'LLLDesk',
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
