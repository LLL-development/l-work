import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { IntlTestWrapper } from '../../i18n/test-utils';
import { DirSwitcher } from './DirSwitcher';

// Radix Tooltip positioning (floating-ui) needs ResizeObserver, which jsdom lacks.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const WORKING_DIR = '/home/goose/projects/a-long-project-name/packages/desktop-app';
const PLAIN_CHAT_DIR = '/home/goose/Library/Application Support/lll-desk-plain-chat';

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

beforeEach(() => {
  Object.assign(window.electron, {
    listRecentDirs: vi.fn().mockResolvedValue([]),
    listGitWorktreeDirs: vi.fn().mockResolvedValue([]),
    addRecentDir: vi.fn().mockResolvedValue(true),
    openDirectoryInExplorer: vi.fn().mockResolvedValue(true),
  });
  Object.assign(window, {
    appConfig: {
      get: vi.fn((key: string) => (key === 'LLL_PLAIN_CHAT_DIR' ? PLAIN_CHAT_DIR : undefined)),
    },
  });
});

function renderDirSwitcher(
  workingDir: string = WORKING_DIR,
  onWorkingDirChange = vi.fn()
) {
  render(
    <IntlTestWrapper>
      <DirSwitcher
        className=""
        sessionId="session-1"
        workingDir={workingDir}
        onWorkingDirChange={onWorkingDirChange}
      />
    </IntlTestWrapper>
  );
  return onWorkingDirChange;
}

describe('DirSwitcher', () => {
  it('opens the path hint below the toolbar, away from the prompt', async () => {
    const user = userEvent.setup();
    renderDirSwitcher();

    await user.hover(screen.getByRole('button', { name: 'desktop-app' }));

    const hint = (await screen.findByRole('tooltip')).closest('[data-side]');
    expect(hint).toHaveAttribute('data-side', 'bottom');
  });

  it('shows the full path of the current directory in the picker', async () => {
    const user = userEvent.setup();
    renderDirSwitcher();

    await user.click(screen.getByRole('button', { name: 'desktop-app' }));

    expect(await screen.findByRole('menu')).toHaveTextContent(WORKING_DIR);
  });

  it('shows the plain-chat label when working in the plain-chat dir', async () => {
    renderDirSwitcher(PLAIN_CHAT_DIR);

    expect(await screen.findByText('プレーン壁打ち（フォルダなし）')).toBeInTheDocument();
  });

  it('switches to the plain-chat dir from the menu without recording it as recent', async () => {
    const user = userEvent.setup();
    const onWorkingDirChange = renderDirSwitcher();

    await user.click(screen.getByRole('button', { name: 'desktop-app' }));
    await user.click(await screen.findByText('プレーン壁打ち（フォルダなし）'));

    expect(onWorkingDirChange).toHaveBeenCalledWith(PLAIN_CHAT_DIR);
    expect(window.electron.addRecentDir).not.toHaveBeenCalled();
  });

  it('hides the internal plain-chat path when opening the menu during plain chat', async () => {
    const user = userEvent.setup();
    renderDirSwitcher(PLAIN_CHAT_DIR);

    await user.click(
      screen.getByRole('button', { name: 'プレーン壁打ち（フォルダなし）' })
    );

    const menu = await screen.findByRole('menu');
    // Regression: the "Current directory" block used to expose the internal
    // scratch path (.../lll-desk-plain-chat) and let users open Finder there.
    expect(menu.textContent).not.toContain('lll-desk-plain-chat');
    expect(menu).not.toHaveTextContent('Current directory');
  });
});
