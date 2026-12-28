import clsx from 'clsx';
import React, { useContext } from 'react';
import { Loading } from '../../../../Components/Loading';
import { I18nContext } from '../../../../I18n';
import { ConfigProvider, Tooltip } from '../../../../Primitives';
import { CopyOutlined, DownloadOutlined } from '../../../../Primitives/icons';
import TimeIcon from '../icons/TimeIcon';
import { useStyle } from './style';

/**
 * @fileoverview 图表工具栏组件文件
 *
 * 该文件提供了图表工具栏组件的实现，用于显示图表标题、数据时间、下载按钮等。
 *
 * @author md-editor
 * @version 1.0.0
 * @since 2024
 */

/**
 * 图表工具栏属性接口
 *
 * 定义了图表工具栏组件的所有属性。
 *
 * @interface ChartToolBarProps
 * @since 1.0.0
 *
 * @example
 * ```typescript
 * const props: ChartToolBarProps = {
 *   title: '销售数据',
 *   dataTime: '2024-01-01 00:00:00',
 *   theme: 'light',
 *   onDownload: () => console.log('下载图表'),
 *   extra: <Button>自定义按钮</Button>
 * };
 * ```
 */
export interface ChartToolBarProps {
  /** 图表标题 */
  title?: string;
  /** 数据时间 */
  dataTime?: string;
  /** 自定义CSS类名 */
  className?: string;
  /** 自定义CSS类名（支持多个类名） */
  classNames?: string | string[] | Record<string, boolean | undefined>;
  /** 样式对象 */
  style?: React.CSSProperties;
  /** 图表主题 */
  theme?: 'light' | 'dark';
  /** 下载回调函数 */
  onDownload?: () => void;
  /** 复制 Markdown 回调函数 */
  onCopyMarkdown?: () => void;
  /** 额外内容 */
  extra?: React.ReactNode;
  /** 过滤器内容 */
  filter?: React.ReactNode;
  /** 是否显示加载状态（当图表未闭合时显示） */
  loading?: boolean;
  /** 自定义样式对象（支持多个样式对象） */
  styles?: React.CSSProperties | React.CSSProperties[];
}

/**
 * 图表工具栏组件
 *
 * 用于显示图表标题、数据时间、下载按钮等工具栏内容。
 * 支持主题切换、自定义内容、下载功能等。
 *
 * @component
 * @param {ChartToolBarProps} props - 组件属性
 * @returns {React.ReactElement | null} 图表工具栏组件，当没有标题和额外内容时返回 null
 *
 * @example
 * ```tsx
 * <ChartToolBar
 *   title="销售数据"
 *   dataTime="2024-01-01 00:00:00"
 *   theme="light"
 *   onDownload={() => console.log('下载图表')}
 *   extra={<Button>自定义按钮</Button>}
 * />
 * ```
 *
 * @since 1.0.0
 */
const ChartToolBar: React.FC<ChartToolBarProps> = ({
  title,
  dataTime,
  className = '',
  classNames,
  style,
  styles,
  theme = 'light',
  onDownload,
  onCopyMarkdown,
  extra,
  filter,
  loading = false,
}) => {
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const i18n = useContext(I18nContext);
  const prefixCls = getPrefixCls('chart-toolbar');
  const { hashId } = useStyle(prefixCls);

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
    }
  };

  const handleCopyMarkdown = () => {
    if (onCopyMarkdown) {
      onCopyMarkdown();
    }
  };

  if (!title && !extra) {
    return null;
  }

  const mergedClassName = clsx(
    prefixCls,
    `${prefixCls}-${theme}`,
    hashId,
    className,
    classNames,
  );
  const mergedStyle = {
    ...style,
    ...(Array.isArray(styles) ? Object.assign({}, ...styles) : styles || {}),
  };

  return (
    <div className={mergedClassName} style={mergedStyle}>
      {/* 左侧标题 */}
      <div className={clsx(`${prefixCls}-header-title`, hashId)}>
        {title}
        {loading && (
          <Loading
            style={{
              fontSize: '14px',
              marginLeft: '8px',
              flexShrink: 0,
            }}
          />
        )}
      </div>

      {/* 右侧时间+下载按钮 */}
      <div className={clsx(`${prefixCls}-header-actions`, hashId)}>
        {dataTime ? (
          <span className={prefixCls + '-time'}>
            <TimeIcon className={clsx(`${prefixCls}-time-icon`, hashId)} />
            <span className={clsx(`${prefixCls}-data-time`, hashId)}>
              {i18n?.locale?.dataTime || '数据时间'}: {dataTime}
            </span>
          </span>
        ) : null}
        <div className={prefixCls + '-tools'}>
          {filter}
          {extra}
          {onCopyMarkdown ? (
            <Tooltip
              mouseEnterDelay={0.3}
              title={i18n?.locale?.copyMarkdown || '复制表格'}
            >
              <button
                type="button"
                aria-label={i18n?.locale?.copyMarkdown || '复制表格'}
                className={clsx(`${prefixCls}-copy-btn`, hashId)}
                onClick={handleCopyMarkdown}
              >
                <CopyOutlined aria-hidden />
              </button>
            </Tooltip>
          ) : null}
          {onDownload ? (
            <Tooltip
              mouseEnterDelay={0.3}
              title={i18n?.locale?.download || '下载'}
            >
              <button
                type="button"
                aria-label={i18n?.locale?.download || '下载'}
                className={clsx(`${prefixCls}-download-btn`, hashId)}
                onClick={handleDownload}
              >
                <DownloadOutlined aria-hidden />
              </button>
            </Tooltip>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ChartToolBar;
