import { FileSearch, Play } from '@sofa-design/icons';
import classNames from 'clsx';
import React, { useContext, useMemo, useState } from 'react';
import { ConfigProvider, Image, Modal } from '../../Primitives';
import { FileMetaPlaceholder } from '../AttachmentButton/AttachmentFileList/AttachmentFileIcon';
import { AttachmentFile } from '../AttachmentButton/types';
import {
  isFileMetaPlaceholderState,
  isImageFile,
  isVideoFile,
} from '../AttachmentButton/utils';
import { FileMapViewItem } from './FileMapViewItem';
import { useStyle } from './style';

const IMAGE_THUMBNAIL_SIZE = 124;
const SINGLE_VIDEO_THUMBNAIL_SIZE = { width: 330, height: 188 } as const;

const getMediaPlaceholderStyle = (size: { width: number; height: number }) => ({
  width: size.width,
  height: size.height,
  maxWidth: '100%',
  minWidth: `min(100%, ${size.width}px)`,
});

const getFilePreviewUrl = (file: AttachmentFile): string | undefined =>
  file.previewUrl || file.url;

const isPreviewableImageFile = (file: AttachmentFile): boolean =>
  Boolean(getFilePreviewUrl(file)) && isImageFile(file);

const isPreviewableVideoFile = (file: AttachmentFile): boolean =>
  Boolean(getFilePreviewUrl(file)) && isVideoFile(file);

export type FileMapViewProps = {
  /** 是否显示"查看更多"按钮 */
  showMoreButton?: boolean;
  /** 文件映射表 */
  fileMap?: Map<string, AttachmentFile>;
  /**
   * 预览文件回调。
   * - 对于非图片/视频文件：点击预览按钮时触发，传入时阻止默认的 window.open 行为。
   * - 对于图片文件：点击缩略图时触发，传入时阻止 antd Image 内置灯箱预览。
   * - 对于视频文件：点击缩略图时触发，传入时阻止内置弹窗播放。
   */
  onPreview?: (file: AttachmentFile) => void;
  /** 自定义普通文件卡片点击回调，传入后优先于默认预览行为 */
  onFileClick?: (file: AttachmentFile) => void;
  /** 禁用普通文件卡片点击触发的默认预览行为 */
  disableDefaultFileClick?: boolean;
  /** 下载文件回调 */
  onDownload?: (file: AttachmentFile) => void;
  /** 点击"查看所有文件"回调，携带当前所有文件列表。返回 true 时组件内部展开所有文件，返回 false 时由外部处理 */
  onViewAll?: (
    files: AttachmentFile[],
  ) => boolean | void | Promise<boolean | void>;
  /** 自定义更多操作 DOM（优先于 onMore，传入则展示该 DOM，不传则不展示更多按钮） */
  renderMoreAction?: (file: AttachmentFile) => React.ReactNode;
  /** 自定义悬浮动作区 slot（传入则覆盖默认『预览/下载/更多』动作区） */
  customSlot?: React.ReactNode | ((file: AttachmentFile) => React.ReactNode);
  /** 自定义根容器样式（可覆盖布局，如 flexDirection、gap、wrap 等） */
  style?: React.CSSProperties;
  /** 自定义根容器类名 */
  className?: string;
  /** 最多展示的非图片文件数量，传入则开启溢出控制并在超出时显示"查看所有文件"按钮，不传则展示所有文件且不显示按钮 */
  maxDisplayCount?: number;
  placement?: 'left' | 'right';
  /**
   * 自定义每个媒体（图片/视频）条目的渲染。
   * 接收文件对象和默认渲染节点，返回自定义节点即可替换默认展示，常用于回显场景。
   * @param file - 当前文件
   * @param defaultDom - 默认渲染的 React 节点
   */
  itemRender?: (
    file: AttachmentFile,
    defaultDom: React.ReactNode,
  ) => React.ReactNode;
};

/**
 * FileMapView 组件 - 文件映射视图组件
 *
 * 该组件用于显示文件列表，支持图片预览、文件下载、文件预览等功能。
 * 根据文件类型提供不同的显示方式，图片文件以网格形式显示，其他文件以列表形式显示。
 *
 * @component
 * @description 文件映射视图组件，显示文件列表和预览功能
 * @param {FileMapViewProps} props - 组件属性
 * @param {Map<string, AttachmentFile>} props.fileMap - 文件映射表
 * @param {string} [props.className] - 自定义CSS类名
 * @param {React.CSSProperties} [props.style] - 自定义样式
 * @param {(file: AttachmentFile) => void} [props.onFileClick] - 文件点击回调
 * @param {(file: AttachmentFile) => void} [props.onPreview] - 文件预览回调
 * @param {(file: AttachmentFile) => void} [props.onDownload] - 文件下载回调
 * @param {boolean} [props.collapsible] - 是否可折叠
 * @param {number} [props.maxDisplayCount] - 最大显示数量
 *
 * @example
 * ```tsx
 * <FileMapView
 *   fileMap={fileMap}
 *   onFileClick={(file) => console.log('点击文件', file)}
 *   onPreview={(file) => console.log('预览文件', file)}
 *   onDownload={(file) => console.log('下载文件', file)}
 * />
 * ```
 *
 * @returns {React.ReactElement} 渲染的文件映射视图组件
 *
 * @remarks
 * - 支持图片文件的网格预览
 * - 支持其他文件类型的列表显示
 * - 提供文件预览和下载功能
 * - 支持文件列表折叠
 * - 提供动画效果
 * - 自动识别文件类型
 * - 支持自定义样式和交互
 */
export const FileMapView: React.FC<FileMapViewProps> = (props) => {
  const { placement = 'left' } = props;
  const context = useContext(ConfigProvider.ConfigContext);
  const prefix = context?.getPrefixCls('agentic-md-editor-file-view-list');
  const { hashId } = useStyle(prefix);
  const [showAllFiles, setShowAllFiles] = useState(false);

  const fileList = useMemo(() => {
    if (!props.fileMap) {
      return [];
    }
    return Array.from(props.fileMap.values());
  }, [props.fileMap]);

  const isImageListEntry = (file: AttachmentFile) =>
    isImageFile(file) &&
    (isPreviewableImageFile(file) || isFileMetaPlaceholderState(file));

  const isVideoListEntry = (file: AttachmentFile) =>
    isVideoFile(file) &&
    (isPreviewableVideoFile(file) || isFileMetaPlaceholderState(file));

  // 图片列表不受 maxDisplayCount 限制，显示所有图片（含无 url 的占位态）
  const imgList = useMemo(() => {
    return fileList.filter(isImageListEntry);
  }, [fileList]);

  // 视频列表，与图片一样以缩略图形式展示（含无 url 的占位态）
  const videoList = useMemo(() => {
    return fileList.filter(isVideoListEntry);
  }, [fileList]);

  // 所有非图片、非视频文件列表
  const allNoMediaFiles = useMemo(() => {
    return fileList.filter(
      (file) => !isImageListEntry(file) && !isVideoListEntry(file),
    );
  }, [fileList]);

  // 根据 maxDisplayCount 限制显示的非媒体文件列表
  const noMediaFileList = useMemo(() => {
    if (showAllFiles || props.maxDisplayCount === undefined) {
      return allNoMediaFiles;
    }
    return allNoMediaFiles.slice(0, Math.max(0, props.maxDisplayCount));
  }, [allNoMediaFiles, props.maxDisplayCount, showAllFiles]);

  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [previewingVideo, setPreviewingVideo] = useState<AttachmentFile | null>(
    null,
  );

  const handleVideoClick = (file: AttachmentFile) => {
    if (file.status === 'error') return;
    if (props.onPreview) {
      props.onPreview(file);
    } else {
      setPreviewingVideo(file);
      setVideoModalOpen(true);
    }
  };

  const handleVideoModalClose = () => {
    setVideoModalOpen(false);
    setPreviewingVideo(null);
  };

  const handleViewAllClick = async () => {
    if (props.onViewAll) {
      const shouldExpand = await props.onViewAll(fileList);
      if (shouldExpand === false) {
        return;
      }
    }
    // 默认展开所有文件；仅当 onViewAll 明确返回 false 时交给外部处理。
    setShowAllFiles(true);
  };

  const imagePlaceholderStyle = getMediaPlaceholderStyle({
    width: IMAGE_THUMBNAIL_SIZE,
    height: IMAGE_THUMBNAIL_SIZE,
  });

  return (
    <div
      data-testid="file-view-list"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        maxWidth: '100%',
        minWidth: 0,
        alignItems: placement === 'left' ? 'flex-start' : 'flex-end',
        width: 'max-content',
      }}
    >
      {imgList.length > 0 && (
        // 入场 fade-in 由 CSS 控制（参见 style.ts 的 -motion-fade-in）
        <div
          style={props.style}
          data-testid="file-view-image-list"
          className={classNames(
            prefix,
            hashId,
            props.className,
            `${prefix}-${placement}`,
            `${prefix}-motion-fade-in`,
            {
              [`${prefix}-image-list-view`]: imgList.length > 1,
              [`${prefix}-image-list-view-${placement}`]: imgList.length > 1,
            },
          )}
        >
          <Image.PreviewGroup>
            {imgList.map((file, index) => {
              const key = file.uuid || file.name || index;

              if (isFileMetaPlaceholderState(file)) {
                const placeholderDom = (
                  <FileMetaPlaceholder
                    file={file}
                    key={key}
                    className={classNames(`${prefix}-image`, hashId)}
                    style={imagePlaceholderStyle}
                  />
                );
                return props.itemRender
                  ? props.itemRender(file, placeholderDom)
                  : placeholderDom;
              }

              const defaultImageDom = (
                <Image
                  rootClassName={classNames(`${prefix}-image`, hashId)}
                  width={124}
                  height={124}
                  src={file.previewUrl || file.url}
                  key={key}
                  preview={
                    props.onPreview
                      ? {
                          visible: false,
                          onVisibleChange: () => props.onPreview?.(file),
                          mask: (
                            <div
                              className={classNames(
                                `${prefix}-image-mask`,
                                hashId,
                              )}
                            />
                          ),
                        }
                      : undefined
                  }
                />
              );

              return props.itemRender
                ? props.itemRender(file, defaultImageDom)
                : defaultImageDom;
            })}
          </Image.PreviewGroup>
        </div>
      )}
      {videoList.length > 0 && (
        <div
          data-testid="file-view-video-list"
          className={classNames(
            `${prefix}-video-row`,
            `${prefix}-video-row-${placement}`,
            `${prefix}-motion-fade-in`,
            hashId,
          )}
          style={props.style}
        >
          {videoList.map((file, index) => {
            const videoUrl = file.previewUrl || file.url || '';
            const isSingleVideo = videoList.length === 1;
            const thumbSize = isSingleVideo
              ? SINGLE_VIDEO_THUMBNAIL_SIZE
              : { width: IMAGE_THUMBNAIL_SIZE, height: IMAGE_THUMBNAIL_SIZE };
            const key = file.uuid || file.name || index;

            if (isFileMetaPlaceholderState(file)) {
              const placeholderDom = (
                <FileMetaPlaceholder
                  file={file}
                  key={key}
                  className={classNames(
                    `${prefix}-image`,
                    `${prefix}-video-thumb`,
                    hashId,
                  )}
                  style={getMediaPlaceholderStyle(thumbSize)}
                />
              );
              return props.itemRender
                ? props.itemRender(file, placeholderDom)
                : placeholderDom;
            }

            const defaultVideoDom = (
              <div
                role="button"
                tabIndex={0}
                className={classNames(
                  `${prefix}-image`,
                  `${prefix}-video-thumb`,
                  hashId,
                )}
                key={key}
                onClick={() => handleVideoClick(file)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleVideoClick(file);
                  }
                }}
                aria-label={`播放视频：${file.name}`}
                data-testid="file-view-video-thumb"
                style={thumbSize}
              >
                <video
                  src={videoUrl}
                  preload="metadata"
                  muted
                  playsInline
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
                <div
                  className={classNames(`${prefix}-video-play-overlay`, hashId)}
                  aria-hidden
                >
                  <Play />
                </div>
              </div>
            );

            return props.itemRender
              ? props.itemRender(file, defaultVideoDom)
              : defaultVideoDom;
          })}
        </div>
      )}
      <Modal
        open={videoModalOpen}
        onCancel={handleVideoModalClose}
        footer={null}
        width="auto"
        centered
        destroyOnHidden
        styles={{ body: { padding: 0 } }}
      >
        {previewingVideo && (
          <video
            src={previewingVideo.previewUrl || previewingVideo.url}
            controls
            autoPlay
            style={{ maxWidth: '80vw', maxHeight: '80vh' }}
          />
        )}
      </Modal>
      {allNoMediaFiles.length > 0 && (
        <div
          data-testid="file-view-file-list"
          className={classNames(
            prefix,
            hashId,
            props.className,
            `${prefix}-${placement}`,
            `${prefix}-vertical`,
            `${prefix}-motion-fade-in`,
          )}
          style={props.style}
        >
          {noMediaFileList.map((file, index) => {
            const defaultFileItemDom = (
              <FileMapViewItem
                style={{ width: props.style?.width }}
                onPreview={
                  props.onPreview
                    ? () => {
                        props.onPreview?.(file);
                      }
                    : undefined
                }
                onDownload={
                  props.onDownload
                    ? () => {
                        props.onDownload?.(file);
                      }
                    : undefined
                }
                renderMoreAction={props.renderMoreAction}
                customSlot={props.customSlot}
                onFileClick={props.onFileClick}
                disableDefaultFileClick={props.disableDefaultFileClick}
                key={file?.uuid || file?.name || index}
                prefixCls={`${prefix}-item`}
                hashId={hashId}
                className={classNames(hashId, `${prefix}-item`)}
                file={file}
              />
            );

            return props.itemRender && (isImageFile(file) || isVideoFile(file))
              ? props.itemRender(file, defaultFileItemDom)
              : defaultFileItemDom;
          })}
          {props.maxDisplayCount !== undefined &&
          allNoMediaFiles.length > props.maxDisplayCount &&
          !showAllFiles ? (
            <div
              role="button"
              tabIndex={0}
              data-testid="file-view-view-all"
              style={{ width: props.style?.width }}
              className={classNames(hashId, `${prefix}-more-file-container`)}
              onClick={handleViewAllClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  void handleViewAllClick();
                }
              }}
            >
              <FileSearch color="var(--color-gray-text-secondary)" />
              <div className={classNames(hashId, `${prefix}-more-file-name`)}>
                <span style={{ whiteSpace: 'nowrap' }}>
                  查看此任务中的所有文件
                </span>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
