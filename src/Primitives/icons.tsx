import classNames from 'clsx';
import React from 'react';
function glyph(name: string, path: string, solid = false) {
  return React.forwardRef<
    HTMLSpanElement,
    React.HTMLAttributes<HTMLSpanElement> & { spin?: boolean; rotate?: number }
  >(({ className, style, spin, rotate, ...props }, ref) => (
    <span
      role="img"
      aria-label={name}
      {...props}
      ref={ref}
      className={classNames('anticon', 'anticon-' + name, className)}
      style={{ display: 'inline-flex', verticalAlign: '-.125em', ...style }}
    >
      <svg
        width="1em"
        height="1em"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={
          solid || ['holder', 'more', 'ellipsis'].includes(name) ? 3 : 1.8
        }
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ transform: rotate ? 'rotate(' + rotate + 'deg)' : undefined }}
      >
        <path d={path}>
          {(spin || name === 'loading') && (
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 12 12"
              to="360 12 12"
              dur="0.8s"
              repeatCount="indefinite"
            />
          )}
        </path>
      </svg>
    </span>
  ));
}
export const AimOutlined = /*#__PURE__*/ glyph(
  'aim',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 1V7M1 12H7M17 12H23M12 17V23',
);
export const AlignCenterOutlined = /*#__PURE__*/ glyph(
  'align-center',
  'M3 5H21M6 10H18M3 15H21M6 20H18',
);
export const AlignLeftOutlined = /*#__PURE__*/ glyph(
  'align-left',
  'M3 5H21M3 10H15M3 15H21M3 20H15',
);
export const AlignRightOutlined = /*#__PURE__*/ glyph(
  'align-right',
  'M3 5H21M9 10H21M3 15H21M9 20H21',
);
export const ApartmentOutlined = /*#__PURE__*/ glyph(
  'apartment',
  'M9 2H15V8H9ZM12 8V12M5 16V12H19V16M2 16H8V22H2ZM16 16H22V22H16Z',
);
export const ArrowLeftOutlined = /*#__PURE__*/ glyph(
  'arrow-left',
  'M21 12H3L11 4M3 12L11 20',
);
export const AudioOutlined = /*#__PURE__*/ glyph(
  'audio',
  'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0M12 17V22M8 22H16',
);
export const BarsOutlined = /*#__PURE__*/ glyph(
  'bars',
  'M3 5H21M3 12H21M3 19H21',
);
export const BlockOutlined = /*#__PURE__*/ glyph(
  'block',
  'M2 2H15V15H2ZM9 15V22H22V9H15',
);
export const BoldOutlined = /*#__PURE__*/ glyph(
  'bold',
  'M6 3H14a4 4 0 0 1 0 8H6ZM6 11H15a5 5 0 0 1 0 10H6Z',
);
export const BookOutlined = /*#__PURE__*/ glyph(
  'book',
  'M12 6Q6 2 2 4V19Q6 17 12 21Q18 17 22 19V4Q18 2 12 6V21',
);
export const CheckCircleOutlined = /*#__PURE__*/ glyph(
  'check-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M7 12L11 16L17 9',
);
export const CheckCircleFilled = /*#__PURE__*/ glyph(
  'check-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M7 12L11 16L17 9',
  true,
);
export const CheckOutlined = /*#__PURE__*/ glyph('check', 'M4 12L10 18L20 6');
export const CheckSquareOutlined = /*#__PURE__*/ glyph(
  'check-square',
  'M3 3H21V21H3ZM7 12L11 16L17 9',
);
export const ClearOutlined = /*#__PURE__*/ glyph(
  'clear',
  'M2 15L14 3L22 11L12 21H8ZM7 10L16 19M12 21H22',
);
export const ClockCircleOutlined = /*#__PURE__*/ glyph(
  'clock-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 6V12L16 15',
);
export const CloseCircleOutlined = /*#__PURE__*/ glyph(
  'close-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M8 8L16 16M8 16L16 8',
);
export const CloseCircleFilled = /*#__PURE__*/ glyph(
  'close-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M8 8L16 16M8 16L16 8',
  true,
);
export const CloseOutlined = /*#__PURE__*/ glyph(
  'close',
  'M5 5L19 19M19 5L5 19',
);
export const CloudUploadOutlined = /*#__PURE__*/ glyph(
  'cloud-upload',
  'M7 18H5A5 5 0 0 1 5 8A7 7 0 0 1 19 9A5 5 0 0 1 18 18H17M12 22V10M8 14L12 10L16 14',
);
export const CodeOutlined = /*#__PURE__*/ glyph(
  'code',
  'M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21',
);
export const CodeFilled = /*#__PURE__*/ glyph(
  'code',
  'M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21',
  true,
);
export const CommentOutlined = /*#__PURE__*/ glyph(
  'comment',
  'M2 3H22V18H9L3 22ZM7 9H17M7 13H13',
);
export const CopyOutlined = /*#__PURE__*/ glyph(
  'copy',
  'M8 8H21V21H8ZM4 16H2V2H16V4',
);
export const CopyFilled = /*#__PURE__*/ glyph(
  'copy',
  'M8 8H21V21H8ZM4 16H2V2H16V4',
  true,
);
export const CrownOutlined = /*#__PURE__*/ glyph(
  'crown',
  'M2 6L7 11L12 3L17 11L22 6L19 18H5ZM5 21H19',
);
export const DeleteOutlined = /*#__PURE__*/ glyph(
  'delete',
  'M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17',
);
export const DeleteFilled = /*#__PURE__*/ glyph(
  'delete',
  'M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17',
  true,
);
export const DislikeFilled = /*#__PURE__*/ glyph(
  'dislike',
  'M7 3H18L21 6L18 14H13L14 20L11 22L7 14ZM3 3V14',
  true,
);
export const DownOutlined = /*#__PURE__*/ glyph('down', 'M4 8L12 16L20 8');
export const DownloadOutlined = /*#__PURE__*/ glyph(
  'download',
  'M12 2V16M6 10L12 16L18 10M3 16V21H21V16',
);
export const EditOutlined = /*#__PURE__*/ glyph(
  'edit',
  'M3 16L17 2L22 7L8 21L2 22ZM14 5L19 10',
);
export const EllipsisOutlined = /*#__PURE__*/ glyph(
  'ellipsis',
  'M4 12h.5M12 12h.5M20 12h.5',
);
export const ExclamationCircleOutlined = /*#__PURE__*/ glyph(
  'exclamation-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 6V13M12 17V17.2',
);
export const ExperimentOutlined = /*#__PURE__*/ glyph(
  'experiment',
  'M8 2H16M10 2V10L3 21H21L14 10V2M8 14H16',
);
export const ExportOutlined = /*#__PURE__*/ glyph(
  'export',
  'M10 4H3V21H20V14M11 13L21 3M13 3H21V11',
);
export const EyeOutlined = /*#__PURE__*/ glyph(
  'eye',
  'M1 12Q12-4 23 12Q12 28 1 12ZM16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
);
export const FieldTimeOutlined = /*#__PURE__*/ glyph(
  'field-time',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 6V12L16 14',
);
export const FileExcelOutlined = /*#__PURE__*/ glyph(
  'file-excel',
  'M5 2H15L20 7V22H5ZM15 2V7H20M9 10L16 18M16 10L9 18',
);
export const FileImageOutlined = /*#__PURE__*/ glyph(
  'file-image',
  'M5 2H15L20 7V22H5ZM15 2V7H20M6 18L10 13L13 16L16 12L20 17M10 8V9',
);
export const FilePptOutlined = /*#__PURE__*/ glyph(
  'file-ppt',
  'M5 2H15L20 7V22H5ZM15 2V7H20M10 18V10H14a2 2 0 0 1 0 4H10',
);
export const FileTextFilled = /*#__PURE__*/ glyph(
  'file-text',
  'M5 2H15L20 7V22H5ZM15 2V7H20M9 12H16M9 16H14',
  true,
);
export const FileWordOutlined = /*#__PURE__*/ glyph(
  'file-word',
  'M5 2H15L20 7V22H5ZM15 2V7H20M8 11L10 18L12 13L14 18L17 11',
);
export const FontSizeOutlined = /*#__PURE__*/ glyph(
  'font-size',
  'M2 5H15M8 5V20M15 11H22M18 11V20',
);
export const FormatPainterOutlined = /*#__PURE__*/ glyph(
  'format-painter',
  'M3 3H18V9H3ZM18 6H22V13H12V21',
);
export const FullscreenOutlined = /*#__PURE__*/ glyph(
  'fullscreen',
  'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
);
export const GlobalOutlined = /*#__PURE__*/ glyph(
  'global',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
);
export const HeartOutlined = /*#__PURE__*/ glyph(
  'heart',
  'M12 21L3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z',
);
export const HighlightOutlined = /*#__PURE__*/ glyph(
  'highlight',
  'M4 15L16 3L21 8L9 20ZM5 17L2 21H7M14 21H22',
);
export const HighlightFilled = /*#__PURE__*/ glyph(
  'highlight',
  'M4 15L16 3L21 8L9 20ZM5 17L2 21H7M14 21H22',
  true,
);
export const HistoryOutlined = /*#__PURE__*/ glyph(
  'history',
  'M3 10a9 9 0 1 1 2 8M3 3V10H10M12 7V12L15 14',
);
export const HolderOutlined = /*#__PURE__*/ glyph(
  'holder',
  'M9 5v.5M15 5v.5M9 12v.5M15 12v.5M9 19v.5M15 19v.5',
);
export const InfoCircleOutlined = /*#__PURE__*/ glyph(
  'info-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 7V7.1M10 11H12V17M10 17H14',
);
export const InfoCircleFilled = /*#__PURE__*/ glyph(
  'info-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 7V7.1M10 11H12V17M10 17H14',
  true,
);
export const InsertRowAboveOutlined = /*#__PURE__*/ glyph(
  'insert-row-above',
  'M3 10H21V21H3ZM8 10V21M16 10V21M12 2V7M9 4H15',
);
export const InsertRowBelowOutlined = /*#__PURE__*/ glyph(
  'insert-row-below',
  'M3 3H21V14H3ZM8 3V14M16 3V14M12 17V22M9 20H15',
);
export const InsertRowLeftOutlined = /*#__PURE__*/ glyph(
  'insert-row-left',
  'M10 3H21V21H10ZM10 12H21M2 12H7M4 9V15',
);
export const InsertRowRightOutlined = /*#__PURE__*/ glyph(
  'insert-row-right',
  'M3 3H14V21H3ZM3 12H14M17 12H22M20 9V15',
);
export const ItalicOutlined = /*#__PURE__*/ glyph(
  'italic',
  'M10 4H20M14 4L9 20M4 20H14',
);
export const LeftOutlined = /*#__PURE__*/ glyph('left', 'M16 4L8 12L16 20');
export const LikeFilled = /*#__PURE__*/ glyph(
  'like',
  'M7 21H18L21 18L18 10H13L14 4L11 2L7 10ZM3 21V10',
  true,
);
export const LinkOutlined = /*#__PURE__*/ glyph(
  'link',
  'M9 8L13 4a5 5 0 0 1 7 7L16 15M8 9L4 13a5 5 0 0 0 7 7L15 16M8 16L16 8',
);
export const LoadingOutlined = /*#__PURE__*/ glyph(
  'loading',
  'M12 2a10 10 0 0 1 10 10',
);
export const MinusCircleOutlined = /*#__PURE__*/ glyph(
  'minus-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M7 12H17',
);
export const MoreOutlined = /*#__PURE__*/ glyph(
  'more',
  'M12 4v.5M12 12v.5M12 20v.5',
);
export const OrderedListOutlined = /*#__PURE__*/ glyph(
  'ordered-list',
  'M8 6H22M8 12H22M8 18H22M2 5L3 4V8M2 14Q4 12 4 15L2 18H5',
);
export const PaperClipOutlined = /*#__PURE__*/ glyph(
  'paper-clip',
  'M20 12L11 21A6 6 0 0 1 3 13L14 2A4 4 0 0 1 20 8L9 19A2 2 0 0 1 6 16L16 6',
);
export const PauseCircleOutlined = /*#__PURE__*/ glyph(
  'pause-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 8V16M15 8V16',
);
export const PlayCircleOutlined = /*#__PURE__*/ glyph(
  'play-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M10 7L17 12L10 17Z',
);
export const PlusOutlined = /*#__PURE__*/ glyph('plus', 'M12 4V20M4 12H20');
export const QuestionCircleOutlined = /*#__PURE__*/ glyph(
  'question-circle',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2L12 13V14M12 17V17.2',
);
export const RedoOutlined = /*#__PURE__*/ glyph(
  'redo',
  'M3 19Q3 9 13 9H21L15 3M21 9L15 15',
);
export const ReloadOutlined = /*#__PURE__*/ glyph(
  'reload',
  'M21 10a9 9 0 1 0-2 8M21 3V10H14',
);
export const RightOutlined = /*#__PURE__*/ glyph('right', 'M8 4L16 12L8 20');
export const RobotOutlined = /*#__PURE__*/ glyph(
  'robot',
  'M3 7H21V20H3ZM12 2V7M8 12V13M16 12V13M9 16H15',
);
export const SaveOutlined = /*#__PURE__*/ glyph(
  'save',
  'M3 3H17L21 7V21H3ZM8 3V9H16V3M8 21V14H16V21',
);
export const SearchOutlined = /*#__PURE__*/ glyph(
  'search',
  'M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0M16 16L22 22',
);
export const SendOutlined = /*#__PURE__*/ glyph(
  'send',
  'M2 3L22 12L2 21L6 12ZM6 12H22',
);
export const SettingOutlined = /*#__PURE__*/ glyph(
  'setting',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0M12 1V4M12 20V23M1 12H4M20 12H23',
);
export const ShareAltOutlined = /*#__PURE__*/ glyph(
  'share-alt',
  'M8 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0a3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0a3 3 0 1 1 6 0M8 11L16 6M8 13L16 18',
);
export const SmileOutlined = /*#__PURE__*/ glyph(
  'smile',
  'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M8 9V10M16 9V10M8 15Q12 19 16 15',
);
export const StarOutlined = /*#__PURE__*/ glyph(
  'star',
  'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
);
export const StrikethroughOutlined = /*#__PURE__*/ glyph(
  'strikethrough',
  'M18 7C15 1 4 3 7 9M17 14C20 21 9 23 6 17M3 12H21',
);
export const TableOutlined = /*#__PURE__*/ glyph(
  'table',
  'M3 3H21V21H3ZM9 3V21M3 9H21M3 15H21',
);
export const ThunderboltOutlined = /*#__PURE__*/ glyph(
  'thunderbolt',
  'M14 2L4 14H11L10 22L20 10H13Z',
);
export const UndoOutlined = /*#__PURE__*/ glyph(
  'undo',
  'M21 19Q21 9 11 9H3L9 3M3 9L9 15',
);
export const UnorderedListOutlined = /*#__PURE__*/ glyph(
  'unordered-list',
  'M8 6H22M8 12H22M8 18H22M2 6H3M2 12H3M2 18H3',
);
export const UploadOutlined = /*#__PURE__*/ glyph(
  'upload',
  'M12 16V2M6 8L12 2L18 8M3 16V21H21V16',
);
export const UserOutlined = /*#__PURE__*/ glyph(
  'user',
  'M17 7a5 5 0 1 1-10 0a5 5 0 1 1 10 0M3 22a9 8 0 0 1 18 0',
);
export const VideoCameraOutlined = /*#__PURE__*/ glyph(
  'video-camera',
  'M2 5H16V19H2ZM16 10L22 6V18L16 14',
);
export const ZoomInOutlined = /*#__PURE__*/ glyph(
  'zoom-in',
  'M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0M16 16L22 22M6 10H14M10 6V14',
);
