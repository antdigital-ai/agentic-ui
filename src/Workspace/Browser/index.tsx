import { ArrowLeft, Locate, Search } from '@sofa-design/icons';
import {
  Avatar,
  Button,
  ConfigProvider,
  Empty,
  Image,
  List,
  Spin,
  Tag,
  Tooltip,
} from '../../Primitives';
import classNames from 'clsx';
import React, { useContext, useMemo, useState } from 'react';
import { ActionIconBox } from '../../Components/ActionIconBox';
import { useAdaptiveTooltipProps } from '../../Hooks/useAdaptiveTooltipProps';
import { I18nContext, compileTemplate } from '../../I18n';
import { useBrowserStyle } from './style';

export type BrowserItem = {
  id: string;
  title: string;
  site: string;
  url: string;
  icon?: string;
  description?: string;
  canLocate?: boolean;
};

export type BrowserSuggestion = {
  id: string;
  label: string;
  count: number;
};

export const RESULT_COUNT_TAG_STYLE: React.CSSProperties = {
  height: 20,
  background: 'var(--color-gray-control-fill-active)',
  borderRadius: 200,
  display: 'flex',
  alignItems: 'center',
  font: 'var(--font-text-number-xs)',
  color: 'var(--color-gray-text-secondary)',
  padding: '2px',
};

export const SUGGESTION_ITEM_STYLE: React.CSSProperties = {
  padding: '4px',
  margin: '4px 0',
  cursor: 'pointer',
};

const renderSiteAvatar = (site: string, icon?: string) => {
  if (icon) {
    return (
      <Image
        src={icon}
        width={20}
        height={20}
        preview={false}
        loading="lazy"
        decoding="async"
        style={{ borderRadius: 4 }}
        alt={site}
      />
    );
  }
  const letter = (site?.[0] || 'W').toUpperCase();
  return <Avatar size={20}>{letter}</Avatar>;
};

const useBrowserContext = () => {
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefixCls = getPrefixCls('browser');
  const { hashId } = useBrowserStyle(prefixCls);
  return { prefixCls, hashId };
};

export interface BrowserItemProps {
  item: BrowserItem;
  itemStyle?: React.CSSProperties;
  className?: string;
  onLocate?: (item: BrowserItem) => void;
  onOpen?: (item: BrowserItem) => void;
}

export const BrowserItemComponent = React.memo(function BrowserItemComponent({
  item,
  itemStyle = SUGGESTION_ITEM_STYLE,
  className,
  onLocate,
  onOpen,
}: BrowserItemProps) {
  const { prefixCls, hashId } = useBrowserContext();
  const { locale } = useContext(I18nContext);

  const handleOpen = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onOpen) {
      onOpen(item);
      return;
    }
    window.open(item.url, '_blank', 'noopener,noreferrer');
  };

  const handleLocate = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onLocate?.(item);
  };

  const handleOpenFromSite = (
    e: React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (onOpen) {
      onOpen(item);
      return;
    }
    window.open(item.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <List.Item
      className={className}
      style={itemStyle}
      actions={
        item.canLocate
          ? [
              <ActionIconBox
                key="locate"
                title={locale?.['workspace.file.location'] || '定位'}
                onClick={handleLocate}
                tooltipProps={{ mouseEnterDelay: 0.3 }}
              >
                <Locate />
              </ActionIconBox>,
            ]
          : []
      }
    >
      <div style={{ width: '100%' }}>
        <div
          className={classNames(
            `${prefixCls}-result-item-title-wrapper`,
            hashId,
          )}
        >
          <Tooltip title={item.title} mouseEnterDelay={0.5}>
            <a
              className={classNames(`${prefixCls}-result-item-title`, hashId)}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'inherit' }}
              onClick={handleOpen}
            >
              {item.title}
            </a>
          </Tooltip>
        </div>
        <div
          className={classNames(`${prefixCls}-result-item-site`, hashId)}
          role="link"
          tabIndex={0}
          aria-label={item.site}
          onClick={handleOpenFromSite}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              handleOpenFromSite(event);
            }
          }}
        >
          {renderSiteAvatar(item.site, item.icon)}
          <Tooltip title={item.site} mouseEnterDelay={1}>
            <div
              className={classNames(
                `${prefixCls}-result-item-site-text`,
                hashId,
              )}
            >
              {item.site}
            </div>
          </Tooltip>
        </div>
      </div>
    </List.Item>
  );
});

export interface BrowserHeaderProps {
  activeLabel: string;
  onBack?: () => void;
}

export const BrowserHeader: React.FC<BrowserHeaderProps> = ({
  activeLabel,
  onBack,
}) => {
  const { prefixCls, hashId } = useBrowserContext();
  const { locale } = useContext(I18nContext);
  const headerTooltipProps = useAdaptiveTooltipProps('informational');

  return (
    <div className={classNames(`${prefixCls}-header-left`, hashId)}>
      {onBack && (
        <Button
          type="text"
          aria-label={locale?.['workspace.back'] || '返回'}
          icon={
            <ArrowLeft
              style={{
                color:
                  'var(--color-gray-text-quaternary, var(--color-gray-text-light, #767e8b))',
              }}
            />
          }
          onClick={onBack}
        />
      )}
      <Tooltip
        title={activeLabel}
        mouseEnterDelay={0.5}
        {...headerTooltipProps}
      >
        <div className={classNames(`${prefixCls}-header-title`, hashId)}>
          {activeLabel}
        </div>
      </Tooltip>
    </div>
  );
};

export interface BrowserListProps {
  items: BrowserItem[];
  activeLabel: string;
  onBack?: () => void;
  customHeader?: React.ReactNode;
  showHeader?: boolean;
  countFormatter?: (count: number) => string;
  emptyText?: string;
  loading?: boolean;
  loadingText?: string;
  onLocate?: (item: BrowserItem) => void;
  onOpen?: (item: BrowserItem) => void;
}

export const BrowserList: React.FC<BrowserListProps> = ({
  items,
  activeLabel,
  onBack,
  customHeader,
  showHeader = true,
  countFormatter,
  emptyText,
  loading = false,
  loadingText,
  onLocate,
  onOpen,
}) => {
  const { prefixCls, hashId } = useBrowserContext();
  const { locale } = useContext(I18nContext);
  const safeItems = Array.isArray(items) ? items : [];

  const mergedEmptyText =
    emptyText || locale['browser.noResults'] || 'No results found';
  const mergedLoadingText =
    loadingText || locale['browser.searching'] || 'Searching...';
  const totalResultsTemplate =
    locale['browser.totalResults'] || 'Total ${count} results';

  return (
    <div data-testid="browser-list">
      {showHeader && (
        <header
          className={classNames(`${prefixCls}-header-wrapper`, hashId)}
          style={{
            borderBottom: '1px solid rgba(20, 22, 28, 0.1)',
          }}
        >
          {customHeader || (
            <div className={classNames(`${prefixCls}-header`, hashId)}>
              <BrowserHeader activeLabel={activeLabel} onBack={onBack} />

              <Tag style={RESULT_COUNT_TAG_STYLE}>
                {typeof countFormatter === 'function'
                  ? countFormatter(safeItems.length)
                  : compileTemplate(totalResultsTemplate, {
                      count: String(safeItems.length),
                    })}
              </Tag>
            </div>
          )}
        </header>
      )}
      <List
        dataSource={safeItems}
        rowKey="id"
        split={false}
        loading={false}
        locale={{
          emptyText:
            loading && safeItems.length === 0 ? (
              <div style={{ padding: '48px 0', textAlign: 'center' }}>
                <Spin />
                <div style={{ marginTop: 8 }}>{mergedLoadingText}</div>
              </div>
            ) : (
              <Empty description={mergedEmptyText} />
            ),
        }}
        renderItem={(item: BrowserItem) => (
          <BrowserItemComponent
            key={item.id}
            item={item}
            className={classNames(`${prefixCls}-result-item`, hashId)}
            itemStyle={SUGGESTION_ITEM_STYLE}
            onLocate={onLocate}
            onOpen={onOpen}
          />
        )}
        footer={null}
      />
    </div>
  );
};

export type BrowserProps = {
  /**
   * 搜索建议列表
   */
  suggestions: BrowserSuggestion[];
  /**
   * 根据选中的搜索建议请求对应的结果列表
   */
  request: (suggestion: BrowserSuggestion) => {
    items: BrowserItem[];
    loading?: boolean;
  };
  suggestionIcon?: React.ReactNode;
  countFormatter?: (count: number) => string;
  emptyText?: string;
  loadingText?: string;
  onLocate?: (item: BrowserItem) => void;
  /**
   * 点击链接时的回调，提供后将拦截默认的新标签页打开行为
   */
  onOpen?: (item: BrowserItem) => void;
};

const Browser: React.FC<BrowserProps> = ({
  suggestions,
  request,
  suggestionIcon,
  countFormatter,
  emptyText,
  loadingText,
  onLocate,
  onOpen,
}) => {
  const isSingleSuggestion = suggestions.length === 1;

  const [currentView, setCurrentView] = useState<'suggestions' | 'results'>(
    isSingleSuggestion ? 'results' : 'suggestions',
  );
  const [activeSuggestion, setActiveSuggestion] =
    useState<BrowserSuggestion | null>(
      isSingleSuggestion ? suggestions[0] : null,
    );
  const [activeLabel, setActiveLabel] = useState<string>(
    isSingleSuggestion ? suggestions[0].label : '',
  );
  const { locale } = useContext(I18nContext);

  const { prefixCls, hashId } = useBrowserContext();
  const suggestionLabelTooltipProps = useAdaptiveTooltipProps('informational');

  const { items: results, loading } = useMemo(() => {
    if (currentView !== 'results' || !activeSuggestion) {
      return { items: [], loading: false };
    }
    const result = request(activeSuggestion);
    return {
      items: result.items || [],
      loading: result.loading || false,
    };
  }, [activeSuggestion, currentView, request]);

  const handleExecuteSearch = (suggestion: BrowserSuggestion) => {
    setActiveSuggestion(suggestion);
    setActiveLabel(suggestion.label);
    setCurrentView('results');
  };

  const totalResultsTemplate =
    locale['browser.totalResults'] || 'Total ${count} results';

  return (
    <div>
      {currentView === 'suggestions' && (
        <div>
          <List
            dataSource={suggestions}
            rowKey="id"
            split={false}
            renderItem={(item: BrowserSuggestion) => (
              <List.Item
                style={SUGGESTION_ITEM_STYLE}
                onClick={() => handleExecuteSearch(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    handleExecuteSearch(item);
                  }
                }}
                className={classNames(`${prefixCls}-suggestion`, hashId)}
                actions={[
                  <div key="count">
                    <Tag
                      style={{ ...RESULT_COUNT_TAG_STYLE, marginRight: '-8px' }}
                    >
                      {typeof countFormatter === 'function'
                        ? countFormatter(item.count)
                        : compileTemplate(totalResultsTemplate, {
                            count: String(item.count),
                          })}
                    </Tag>
                  </div>,
                ]}
              >
                <div
                  className={classNames(
                    `${prefixCls}-suggestion-content`,
                    hashId,
                  )}
                >
                  <div
                    className={classNames(
                      `${prefixCls}-suggestion-icon`,
                      hashId,
                    )}
                  >
                    {suggestionIcon || <Search />}
                  </div>
                  <Tooltip
                    title={item.label}
                    mouseEnterDelay={0.5}
                    {...suggestionLabelTooltipProps}
                  >
                    <div
                      className={classNames(
                        `${prefixCls}-suggestion-text`,
                        hashId,
                      )}
                    >
                      {item.label}
                    </div>
                  </Tooltip>
                </div>
              </List.Item>
            )}
          />
        </div>
      )}

      {currentView === 'results' && (
        <BrowserList
          items={results}
          activeLabel={activeLabel}
          onBack={
            isSingleSuggestion ? undefined : () => setCurrentView('suggestions')
          }
          countFormatter={countFormatter}
          emptyText={emptyText}
          loading={loading}
          loadingText={loadingText}
          onLocate={onLocate}
          onOpen={onOpen}
        />
      )}
    </div>
  );
};

export default Browser;
