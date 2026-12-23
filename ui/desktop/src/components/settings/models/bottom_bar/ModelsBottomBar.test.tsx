import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, type RenderOptions, screen, waitFor } from '@testing-library/react';
import ModelsBottomBar from './ModelsBottomBar';
import { IntlTestWrapper } from '../../../../i18n/test-utils';
import { LLL_BRAND } from '../../../../branding/lllConfig';

const renderWithIntl = (ui: React.ReactElement, options?: RenderOptions) =>
  render(ui, { wrapper: IntlTestWrapper, ...options });

const createDropdownRef = (): React.RefObject<HTMLDivElement> =>
  ({ current: document.createElement('div') }) as React.RefObject<HTMLDivElement>;

let mockCurrentModel: string | null = 'config-model';
let mockCurrentProvider: string | null = 'config-provider';
const mockOnModelChanged = vi.fn();
const mockChangeModel = vi.fn().mockResolvedValue(true);

vi.mock('../../../ModelAndProviderContext', () => ({
  useModelAndProvider: () => ({
    currentModel: mockCurrentModel,
    currentProvider: mockCurrentProvider,
    changeModel: mockChangeModel,
  }),
}));

vi.mock('../modelInterface', () => ({
  getProviderMetadata: vi.fn().mockResolvedValue({ display_name: 'Config Provider' }),
}));

vi.mock('../predefinedModelsUtils', () => ({
  getModelDisplayName: (model: string) => `Display ${model}`,
}));

vi.mock('../../../ui/dropdown-menu', () => ({
  DropdownMenu: ({
    children,
    open,
    onOpenChange,
  }: {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => (
    <div data-testid="model-menu" data-open={open}>
      <button onClick={() => onOpenChange(true)}>Open model menu</button>
      {children}
    </div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({
    children,
    onSelect,
    ...props
  }: {
    children: React.ReactNode;
    onSelect?: () => void;
    'data-testid'?: string;
  }) => (
    <button data-testid={props['data-testid']} onClick={onSelect}>
      {children}
    </button>
  ),
}));

describe('ModelsBottomBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockChangeModel.mockResolvedValue(true);
    mockCurrentModel = 'config-model';
    mockCurrentProvider = 'config-provider';
  });

  it('shows a loading placeholder while the active session model is still loading', async () => {
    renderWithIntl(
      <ModelsBottomBar
        sessionId="session-123"
        dropdownRef={createDropdownRef()}
        setView={vi.fn()}
        onModelChanged={mockOnModelChanged}
        sessionLoaded={false}
        disabled={false}
      />
    );

    expect(screen.getByTestId('model-loading-state')).toHaveTextContent('Loading model...');
  });

  it('shows the LLL mode label instead of internal provider names for known models', async () => {
    renderWithIntl(
      <ModelsBottomBar
        sessionId="session-123"
        dropdownRef={createDropdownRef()}
        setView={vi.fn()}
        sessionModel="lll-think"
        sessionProvider={LLL_BRAND.defaultProvider}
        onModelChanged={mockOnModelChanged}
        sessionLoaded={true}
        disabled={false}
      />
    );

    expect(screen.getAllByText('じっくり思考').length).toBeGreaterThan(0);
    expect(screen.queryByText(/openai\//)).not.toBeInTheDocument();
    expect(screen.queryByTestId('model-loading-state')).not.toBeInTheDocument();
  });

  it('does not leak the internal provider id in the trigger title attribute', async () => {
    renderWithIntl(
      <ModelsBottomBar
        sessionId="session-123"
        dropdownRef={createDropdownRef()}
        setView={vi.fn()}
        sessionModel="lll-think"
        sessionProvider={LLL_BRAND.defaultProvider}
        onModelChanged={mockOnModelChanged}
        sessionLoaded={true}
        disabled={false}
      />
    );

    const trigger = screen.getByTestId('model-trigger-label');
    // Regression: the hover tooltip used to expose "openai/lll-think".
    expect(trigger.getAttribute('title')).not.toContain('openai/');
    expect(trigger.getAttribute('title')).toContain('じっくり思考');
    expect(trigger.getAttribute('title')).toContain('壁打ち・構成整理・通常資料向け（思考オン）');
  });

  it('shows the fast mode label for the lll-fast model', async () => {
    renderWithIntl(
      <ModelsBottomBar
        sessionId="session-123"
        dropdownRef={createDropdownRef()}
        setView={vi.fn()}
        sessionModel="lll-fast"
        sessionProvider={LLL_BRAND.defaultProvider}
        onModelChanged={mockOnModelChanged}
        sessionLoaded={true}
        disabled={false}
      />
    );

    expect(screen.getAllByText('標準・高速').length).toBeGreaterThan(0);
    expect(screen.queryByText(/openai\//)).not.toBeInTheDocument();
  });

  it('falls back to the raw model name for unknown models', async () => {
    renderWithIntl(
      <ModelsBottomBar
        sessionId="session-123"
        dropdownRef={createDropdownRef()}
        setView={vi.fn()}
        sessionModel="session-model"
        sessionProvider="session-provider"
        onModelChanged={mockOnModelChanged}
        sessionLoaded={true}
        disabled={false}
      />
    );

    expect(screen.getByText('session-model')).toBeInTheDocument();
    expect(screen.queryByTestId('model-loading-state')).not.toBeInTheDocument();
  });

  it('lists all LLL modes in the menu and switches model on click', async () => {
    renderWithIntl(
      <ModelsBottomBar
        sessionId="session-123"
        dropdownRef={createDropdownRef()}
        setView={vi.fn()}
        sessionModel="lll-think"
        sessionProvider={LLL_BRAND.defaultProvider}
        onModelChanged={mockOnModelChanged}
        sessionLoaded={true}
        disabled={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open model menu' }));
    expect(screen.getByTestId('model-menu')).toHaveAttribute('data-open', 'true');

    expect(screen.getByText('モード・思考量の切替')).toBeInTheDocument();
    expect(screen.getAllByText('徹底思考・自己検証').length).toBeGreaterThan(0);
    expect(screen.getAllByText('じっくり思考').length).toBeGreaterThan(0);
    expect(screen.getAllByText('標準・高速').length).toBeGreaterThan(0);
    expect(
      screen.getByText('重要提案書・HTMLモック・深い設計向け（思考オン＋自己レビュー）')
    ).toBeInTheDocument();
    expect(screen.getByText('壁打ち・構成整理・通常資料向け（思考オン）')).toBeInTheDocument();
    expect(
      screen.getByText('軽快なチャット・文章修正・素早い確認向け（思考オフ）')
    ).toBeInTheDocument();

    // No provider-switching modal entry anymore.
    expect(screen.queryByText('Change Model')).not.toBeInTheDocument();
    expect(screen.queryByText('Local Model Settings')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('lll-model-option-lll-fast'));

    await waitFor(() =>
      expect(mockChangeModel).toHaveBeenCalledWith('session-123', {
        name: 'lll-fast',
        provider: LLL_BRAND.defaultProvider,
      })
    );
    await waitFor(() =>
      expect(mockOnModelChanged).toHaveBeenCalledWith({
        model: 'lll-fast',
        provider: LLL_BRAND.defaultProvider,
      })
    );
    expect(screen.getByTestId('model-menu')).toHaveAttribute('data-open', 'false');
  });

  it('keeps the loading state while the session model is loading', async () => {
    renderWithIntl(
      <ModelsBottomBar
        sessionId="session-123"
        dropdownRef={createDropdownRef()}
        setView={vi.fn()}
        sessionModel="lll-think"
        sessionProvider={LLL_BRAND.defaultProvider}
        onModelChanged={mockOnModelChanged}
        sessionLoaded={false}
        disabled={false}
      />
    );

    expect(screen.getByTestId('model-loading-state')).toBeInTheDocument();
    // The trigger itself must not show the mode label while loading.
    expect(screen.getByTestId('model-loading-state')).toHaveTextContent('Loading model...');
    // The mode list is only rendered inside the opened menu.
    fireEvent.click(screen.getByRole('button', { name: 'Open model menu' }));
    expect(screen.getByTestId('lll-model-option-lll-think')).toBeInTheDocument();
  });
});
