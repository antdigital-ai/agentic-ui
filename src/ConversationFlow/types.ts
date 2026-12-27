import type React from 'react';
import type { ToolUseBarProps } from '../ToolUseBar';
import type { MessageBubbleData } from '../Types';

export type ToolDensity = 'detailed' | 'balanced' | 'compact';

export interface FlowAction {
  key: string;
  label: string;
  icon?: React.ReactNode;
  primary?: boolean;
  receipt?: React.ReactNode;
  onClick: () => void | Promise<void>;
}

export interface FlowNoticeProps {
  title?: React.ReactNode;
  description: React.ReactNode;
  variant?: 'card' | 'inline' | 'toast' | 'section' | 'field';
  severity?: 'warning' | 'error' | 'info';
  actions?: FlowAction[];
  history?: boolean;
  /** Unix timestamp in milliseconds */
  until?: number;
  duration?: number;
}

export interface FlowSource {
  title: string;
  url?: string;
  icon?: React.ReactNode;
  summary?: React.ReactNode;
  onClick?: () => void;
}

export interface FlowDecision {
  type:
    | 'tool'
    | 'command'
    | 'video'
    | 'website'
    | 'app'
    | 'plan'
    | 'question'
    | 'connection'
    | 'recommendation'
    | 'system';
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  extra?: React.ReactNode;
  options?: string[];
  /** Zero-based index of the suggested answer. */
  recommendedIndex?: number;
  /** A persisted choice or a custom receipt from the host */
  result?: { action: string; answer?: string; receipt?: React.ReactNode };
  actions?: FlowAction[];
  onDecision?: (action: string, answer?: string) => void | Promise<void>;
}

export interface FlowChange {
  name: string;
  added: number;
  removed: number;
  diff?: string;
  onClick?: () => void;
}

export interface FlowMedia {
  type: 'image' | 'video';
  url: string;
  name: string;
  poster?: string;
}

export interface FlowStep {
  kind:
    | 'command'
    | 'read'
    | 'edit'
    | 'glob'
    | 'grep'
    | 'browser'
    | 'app'
    | 'fetch'
    | 'search'
    | 'mind'
    | 'skill'
    | 'agent'
    | 'member'
    | 'tool'
    | 'goal'
    | 'receipt'
    | 'loop'
    | 'plan'
    | 'thinking'
    | 'message'
    | 'background'
    | 'compact'
    | 'model'
    | 'branch'
    | 'retry'
    | 'notice'
    | 'view-images'
    | 'generate-image'
    | 'generate-video'
    | 'presentation';
  purpose?: string;
  /** Separate groups sharing the same title, site or app. */
  groupKey?: string;
  scope?: string;
  command?: string;
  output?: string;
  change?: FlowChange;
  sources?: FlowSource[];
  media?: FlowMedia[];
  progress?: number;
  /** Retry a failed plan or generation. Video retries require fresh confirmation. */
  onRetry?: () => void | Promise<void>;
  /** Video parameters and estimated cost shown before retrying. */
  retryDescription?: React.ReactNode;
  tasks?: { title: string; status: 'pending' | 'running' | 'done' | 'error' }[];
  decision?: FlowDecision;
  actions?: FlowAction[];
  transient?: boolean;
}

export interface FlowDestination {
  id: string;
  name: string;
}

export interface ConversationFlowConfig extends Omit<
  ToolUseBarProps,
  'style' | 'className' | 'testId'
> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  progress?: 'avatar' | 'tokens' | 'icon';
  tokens?: number;
  tips?: string[];
  background?: boolean;
  notice?: FlowNoticeProps;
  sources?: FlowSource[];
  changes?: FlowChange[];
  actions?: FlowAction[];
  onEdit?: (
    message: MessageBubbleData,
    content: string,
  ) => void | Promise<void>;
  knowledge?: {
    destinations: FlowDestination[];
    onSave: (id: string, name: string) => void | Promise<void>;
  };
  worktree?: {
    destinations: FlowDestination[];
    current: string;
    onSwitch: (id: string) => void | Promise<void>;
    onCreate?: () => void | Promise<void>;
  };
  files?: Record<
    string,
    { status: 'available' | 'checking' | 'missing'; onOpen?: () => void }
  >;
}
