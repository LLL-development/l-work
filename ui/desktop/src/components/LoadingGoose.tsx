import GooseLogo from './GooseLogo';
import { ChatState } from '../types/chatState';
import { defineMessages, useIntl } from '../i18n';

interface LoadingGooseProps {
  message?: string;
  chatState?: ChatState;
}

const i18n = defineMessages({
  loadingConversation: {
    id: 'loadingGoose.loadingConversation',
    defaultMessage: 'loading conversation...',
  },
  thinking: {
    id: 'loadingGoose.thinking',
    defaultMessage: 'L-Work is thinking…',
  },
  streaming: {
    id: 'loadingGoose.streaming',
    defaultMessage: 'L-Work is working on it…',
  },
  waiting: {
    id: 'loadingGoose.waiting',
    defaultMessage: 'L-Work is waiting…',
  },
  compacting: {
    id: 'loadingGoose.compacting',
    defaultMessage: 'L-Work is compacting the conversation...',
  },
  idle: {
    id: 'loadingGoose.idle',
    defaultMessage: 'L-Work is working on it…',
  },
  restartingAgent: {
    id: 'loadingGoose.restartingAgent',
    defaultMessage: 'restarting session...',
  },
});

const ACTIVE_LOGO = (
  <span className="inline-flex flex-shrink-0 animate-pulse">
    <GooseLogo size="small" hover={false} />
  </span>
);

const STATE_ICONS: Record<ChatState, React.ReactNode> = {
  [ChatState.LoadingConversation]: ACTIVE_LOGO,
  [ChatState.Thinking]: ACTIVE_LOGO,
  [ChatState.Streaming]: ACTIVE_LOGO,
  [ChatState.WaitingForUserInput]: ACTIVE_LOGO,
  [ChatState.Compacting]: ACTIVE_LOGO,
  [ChatState.Idle]: <GooseLogo size="small" hover={false} />,
  [ChatState.RestartingAgent]: ACTIVE_LOGO,
};

const STATE_MESSAGE_KEYS: Record<ChatState, keyof typeof i18n> = {
  [ChatState.LoadingConversation]: 'loadingConversation',
  [ChatState.Thinking]: 'thinking',
  [ChatState.Streaming]: 'streaming',
  [ChatState.WaitingForUserInput]: 'waiting',
  [ChatState.Compacting]: 'compacting',
  [ChatState.Idle]: 'idle',
  [ChatState.RestartingAgent]: 'restartingAgent',
};

const LoadingGoose = ({ message, chatState = ChatState.Idle }: LoadingGooseProps) => {
  const intl = useIntl();
  const displayMessage = message || intl.formatMessage(i18n[STATE_MESSAGE_KEYS[chatState]]);
  const icon = STATE_ICONS[chatState];

  return (
    <div className="w-full animate-fade-slide-up">
      <div
        data-testid="loading-indicator"
        className="flex items-center gap-2 text-xs text-text-primary py-2"
      >
        {icon}
        {displayMessage}
      </div>
    </div>
  );
};

export default LoadingGoose;
