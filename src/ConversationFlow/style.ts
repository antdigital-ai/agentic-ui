import { ConfigProvider, theme } from '../Primitives';
import { useContext } from 'react';
import { genStyleHooks, type GenStyleFn } from '../Hooks/useStyle';

const genStyle: GenStyleFn<'ConversationFlow'> = (t) => {
  const row = {
    display: 'flex',
    alignItems: 'center',
    gap: t.marginXS,
    minWidth: 0,
  };
  const stack = {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: t.marginXS,
    minWidth: 0,
  };
  const card = {
    ...stack,
    boxSizing: 'border-box' as const,
    maxWidth: '100%',
    padding: t.paddingSM,
    border: '1px solid ' + t.colorBorderSecondary,
    borderRadius: t.borderRadiusLG,
    background: t.colorBgContainer,
  };
  const reduced = {
    animation: 'none !important',
    transition: 'none !important',
  };
  return {
    '@keyframes agenticFlowPulse': {
      '0%, 100%': { opacity: 0.22 },
      '45%': { opacity: 1 },
    },
    '@keyframes agenticFlowSpin': {
      to: { transform: 'rotate(360deg)' },
    },
    '@keyframes agenticFlowIn': {
      from: { opacity: 0, transform: 'translateY(4px)' },
      to: { opacity: 1, transform: 'none' },
    },
    '@keyframes agenticFlowFade': {
      from: { opacity: 0 },
      to: { opacity: 1 },
    },
    '@keyframes agenticFlowBreathe': {
      '0%, 100%': { opacity: 1 },
      '50%': { opacity: 0.72 },
    },
    [t.componentCls]: {
      color: t.colorText,
      fontSize: t.fontSize,
      lineHeight: '24px',
      minWidth: 0,
      maxWidth: '100%',
      overflowWrap: 'anywhere',
      '&[data-flow="turn"], &[data-flow="stack"], & [data-flow="stack"]': stack,
      '& [data-flow="process-body"]': { paddingBlockStart: t.paddingXS },
      '& [data-flow="loop-receipt"]': {
        ...row,
        justifyContent: 'center',
        textAlign: 'center',
        color: t.colorTextSecondary,
        paddingBlock: t.paddingXS,
        '&::before, &::after': {
          content: '""',
          flex: 1,
          borderBlockStart: '1px solid ' + t.colorBorderSecondary,
        },
      },
      '& [data-flow="fold"]': {
        display: 'flow-root',
        minWidth: 0,
        overflowAnchor: 'none',
        '&[hidden]': { display: 'none' },
      },
      '& [data-flow="fold"][aria-hidden=true]': { pointerEvents: 'none' },
      '&:not([data-history=true]) [data-flow="process-group"] ~ *, &:not([data-history=true]) [data-flow="detail"] > [data-flow="card"], &[data-flow=stack]:not([data-history=true]) > [data-flow=card]':
        {
          animation: 'agenticFlowFade 220ms ease-out',
        },
      '& details::details-content': {
        interpolateSize: 'allow-keywords',
        height: 0,
        overflow: 'hidden',
        transition:
          'height 240ms cubic-bezier(.22,.75,.25,1), content-visibility 240ms allow-discrete',
      },
      '& details[open]::details-content': { height: 'auto' },
      '& [data-flow-glyph=loading] > svg': {
        animation: 'agenticFlowSpin 1s linear infinite',
      },
      '& summary[data-flow=summary]': {
        listStyle: 'none',
        borderRadius: t.borderRadius,
        '&:focus-visible': {
          outline: '2px solid ' + t.colorPrimary,
          outlineOffset: -2,
        },
        '&::-webkit-details-marker': { display: 'none' },
        '& > [data-flow-glyph=right]': {
          marginInlineEnd: t.marginXS,
          transition: 'transform 210ms ease',
        },
      },
      '& details[data-flow=details], & details[data-flow=sources]': {
        borderRadius: t.borderRadiusLG,
        minWidth: 0,
        '& > summary': {
          display: 'block',
          position: 'relative',
          lineHeight: '24px',
          paddingBlock: t.paddingXS,
          paddingInline: t.paddingSM,
          paddingInlineStart: t.paddingSM + 24,
          borderRadius: 'inherit',
          transition: 'background-color 160ms ease, color 160ms ease',
          '& > [data-flow-glyph=right]': {
            position: 'absolute',
            insetInlineStart: t.paddingSM,
            insetBlockStart: t.paddingXS + 4,
            color: t.colorTextSecondary,
          },
          '&:hover': {
            backgroundColor: t.colorFillQuaternary,
            color: t.colorText,
          },
        },
      },
      '& details[data-flow=details]': {
        backgroundColor: t.colorFillQuaternary,
        '& > :not(summary)': { marginInline: t.paddingSM },
        '& > summary + [data-be=list]': { marginBlockStart: 0 },
        '& > :last-child:not(summary)': { marginBlockEnd: t.marginXS },
        '& [data-be=list] > ul': { marginBlock: 0 },
      },
      '& details[data-flow=sources]': {
        color: t.colorTextSecondary,
        fontSize: 13,
        '& [data-flow=cards]': {
          paddingBlockStart: t.paddingXXS,
          '& > div': { gap: t.marginXXS, lineHeight: '20px' },
          '& a, & button[data-flow=file]': {
            color: 'inherit',
            textDecoration: 'underline',
            textUnderlineOffset: '2px',
            '&:hover': { color: t.colorText },
          },
        },
      },
      '& [data-flow=badge], & [data-flow=note]::before': {
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 16,
        height: 16,
        paddingInline: t.paddingXXS,
        color: t.colorTextSecondary,
        backgroundColor: t.colorFillTertiary,
        borderRadius: 10,
        fontSize: 11,
        lineHeight: '16px',
        fontWeight: 500,
        fontVariantNumeric: 'tabular-nums',
        textDecoration: 'none',
        verticalAlign: 'middle',
      },
      '& a[data-flow=badge]:hover, & [data-flow=note]:hover::before': {
        color: t.colorText,
        backgroundColor: t.colorFillSecondary,
      },
      '& details[open] > summary > [data-flow-glyph=right], &[open] > summary > [data-flow-glyph=right]':
        {
          transform: 'rotate(90deg)',
        },
      '&-rtl details:not([open]) > summary > [data-flow-glyph=right], &-rtl:not([open]) > summary > [data-flow-glyph=right]':
        {
          transform: 'rotate(180deg)',
        },
      '& [data-flow="row"], & [data-flow="actions"], & [data-flow="object"]':
        row,
      '& [data-flow="row"], & [data-flow="process"]': {
        color: t.colorTextSecondary,
        fontSize: t.fontSize,
        minHeight: 24,
      },
      '& [data-flow="process"]': {
        ...row,
        alignSelf: 'flex-start',
        maxWidth: '100%',
        border: 0,
        padding: 0,
        background: 'none',
        fontFamily: 'inherit',
        lineHeight: 'inherit',
        fontVariantNumeric: 'tabular-nums',
        '&:hover:not(:disabled)': { color: t.colorText },
      },
      '& [data-flow="row"][role=button], & summary, & button:not([disabled])': {
        cursor: 'pointer',
      },
      '& [data-flow="row"][role=button]:hover, & [data-flow="row"][aria-pressed=true]':
        { color: t.colorText },
      '& [data-flow="icon"]': {
        position: 'relative',
        width: 16,
        height: 16,
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 16,
        lineHeight: 1,
        '& img, & svg': {
          width: 16,
          height: 16,
          maxWidth: 16,
          maxHeight: 16,
          objectFit: 'contain',
          flexShrink: 0,
        },
        '& > span': {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          transition:
            'opacity 140ms ease, transform 210ms ease, visibility 140ms',
        },
        '& > :last-child:not(:first-child)': {
          position: 'absolute',
          inset: 0,
          opacity: 0,
          visibility: 'hidden',
        },
      },
      '& [aria-expanded=true] > [data-flow="icon"], & [aria-expanded=false]:hover > [data-flow="icon"], & [aria-expanded=false]:focus > [data-flow="icon"]':
        {
          '& > :first-child:not(:only-child)': {
            opacity: 0,
            visibility: 'hidden',
          },
          '& > :last-child': { opacity: 1, visibility: 'visible' },
        },
      '& [aria-expanded=true] > [data-flow="icon"] > :last-child': {
        transform: 'rotate(90deg)',
      },
      '&-rtl': { direction: 'rtl' },
      '&-rtl [aria-expanded=false] > [data-flow="icon"] > [data-flow-glyph=right]':
        {
          transform: 'rotate(180deg)',
        },
      '& [data-flow="title"]': {
        minWidth: 0,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
      '& [data-flow="detail"]': {
        ...stack,
        marginInlineStart: 24,
        marginBlockStart: t.marginXS,
      },
      '&[data-flow=stack]:not([data-history=true]) > [data-flow="step"]': {
        animation: 'agenticFlowIn 240ms cubic-bezier(.22,.75,.25,1)',
      },
      '& [data-flow="step"] > small': {
        display: 'block',
        marginInlineStart: 24,
      },
      '& [data-flow="latest"]': {
        overflow: 'hidden',
        display: 'grid',
        animation: 'agenticFlowIn 180ms ease-out',
        marginInlineStart: 24,
        height: 24,
        '& > div': {
          gridArea: '1 / 1',
          '&[aria-hidden=true]': {
            opacity: 0,
            visibility: 'hidden',
            transform: 'translateY(-3px)',
            pointerEvents: 'none',
            '& [data-flow-glyph=loading] > svg': {
              animationPlayState: 'paused',
            },
          },
          transition:
            'opacity 220ms ease, transform 240ms ease, visibility 220ms',
          whiteSpace: 'nowrap',
        },
      },
      '& [data-running=true] > [data-flow="title"]': {
        // Keep real text color in forced colors and avoid repainting a gradient.
        color: t.colorText,
        animation: 'agenticFlowBreathe 2s ease-in-out infinite',
      },
      '& [data-failed=true], & [role=alert], &[data-severity=error]': {
        color: t.colorErrorText,
      },
      '&[data-severity=warning]': { color: t.colorWarningText },
      '& [data-flow="counts"]': {
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
        '& ins': { textDecoration: 'none', color: t.colorSuccessText },
        '& del': { textDecoration: 'none', color: t.colorErrorText },
      },
      '& [data-flow="declined"]': { flexShrink: 0 },
      '& [data-flow="sites"]': {
        ...row,
        flexShrink: 0,
        gap: t.marginXXS,
        marginInlineStart: -4,
      },
      '& [data-flow="output"]': {
        background: t.colorFillQuaternary,
        borderRadius: t.borderRadius,
        padding: t.paddingXS,
        '& > button': { float: 'inline-end' },
        '& small:first-child': { flex: 1 },
        '& pre': {
          overflow: 'auto',
          maxHeight: 320,
          margin: 0,
          fontFamily: t.fontFamilyCode,
          fontSize: t.fontSizeSM,
          lineHeight: 1.65,
          whiteSpace: 'pre',
        },
        '& [data-line]': {
          display: 'block',
          width: 'max-content',
          minWidth: '100%',
        },
        '& [data-line="+"]': { background: t.colorSuccessBg },
        '& [data-line="-"]': { background: t.colorErrorBg },
      },
      '&[data-flow="card"], & [data-flow="card"], & [data-flow="cards"] > div':
        card,
      '&details[data-flow="card"], & details[data-flow="card"]': {
        display: 'block',
      },
      '&[data-side=true]': {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        '& > [data-flow="object"]': { flex: '1 1 180px' },
      },
      '& [data-flow="source"], & [data-flow="object"]': {
        ...row,
        alignItems: 'flex-start',
        '& > [data-flow="icon"]': { marginBlockStart: 4 },
        '& strong': { display: 'block' },
        '& > div': { minWidth: 0 },
      },
      '& [data-flow="cards"]': {
        display: 'grid',
        gap: t.marginXS,
        gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,220px),1fr))',
      },
      '& [data-flow="actions"]': {
        justifyContent: 'flex-end',
        flexWrap: 'wrap',
        gap: t.marginXXS,
        marginInlineStart: 'auto',
        maxWidth: '100%',
        '& > button': {
          minHeight: 28,
          maxWidth: '100%',
          height: 'auto',
          whiteSpace: 'normal',
        },
        '& > button[data-flow=decision-action]': {
          display: 'inline-flex',
          alignItems: 'center',
          gap: t.marginXS,
          lineHeight: '20px',
          '& > kbd': {
            display: 'inline-flex',
            alignItems: 'center',
            flexShrink: 0,
            fontFamily: 'inherit',
            fontSize: 13,
            lineHeight: 'inherit',
            marginInlineStart: 0,
            // Compensate for the lower visual center of the Latin glyphs.
            '&[data-key=Escape]': { paddingBlockEnd: 1 },
            '@media (max-width: 480px)': { display: 'none' },
          },
        },
      },
      '& [data-flow="toolbar"]': {
        ...row,
        gap: t.marginXXS,
        flexWrap: 'wrap',
        color: t.colorTextSecondary,
        '& > button[aria-label]': {
          padding: 0,
          width: 24,
          height: 24,
          flexShrink: 0,
        },
        [`& ${t.antCls}-btn-icon`]: {
          display: 'inline-flex',
          alignItems: 'center',
        },
        '& > button[aria-label]:not([aria-pressed=true]):not(:hover)': {
          color: 'inherit',
        },
      },
      '& [data-flow="plan"]': {
        ...card,
        paddingBlock: t.paddingXS,
        gap: 0,
        borderRadius: 12,
        boxShadow: t.boxShadowTertiary,
        '& [data-flow=tasks]': {
          '& [role=alert]': { color: t.colorTextSecondary },
          ...stack,
          gap: t.marginXXS,
          marginBlockStart: t.marginXXS,
          color: t.colorTextSecondary,
          '& [data-flow=row]': { alignItems: 'flex-start', color: t.colorText },
          '& [data-flow=icon]': { marginTop: 4, color: t.colorTextSecondary },
        },
        '& button[aria-expanded]': {
          ...row,
          flex: 1,
          border: 0,
          padding: 0,
          background: 'none',
          color: 'inherit',
          font: 'inherit',
          fontVariantNumeric: 'tabular-nums',
          '& [data-flow=title]': { marginInlineEnd: 'auto' },
          '& [data-flow-glyph=right]': {
            marginInlineStart: -4,
            transition: 'transform 200ms ease',
          },
          '&[aria-expanded=true] [data-flow-glyph=right]': {
            transform: 'rotate(90deg)',
          },
        },
      },
      '& [data-flow="generating"]': {
        display: 'grid',
        position: 'relative',
        placeContent: 'center',
        gridTemplateColumns: 'repeat(3, 6px)',
        gap: 6,
        marginInlineStart: 24,
        marginBlockStart: t.marginXS,
        width: 'min(360px, calc(100% - 24px))',
        aspectRatio: '16 / 9',
        background: t.colorFillQuaternary,
        borderRadius: t.borderRadiusLG,
        '& > span': {
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: t.colorPrimary,
          animation: 'agenticFlowPulse 1.6s ease-in-out infinite',
        },
        '& small': {
          position: 'absolute',
          insetInlineEnd: 12,
          insetBlockEnd: 6,
        },
      },
      '& [data-flow="media"]': {
        ...row,
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        '& > div': { maxWidth: '100%', minWidth: 0, flexShrink: 0 },
        '& [data-flow="video"]': {
          width: 360,
          maxWidth: '100%',
          display: 'grid',
          placeItems: 'center',
          padding: 0,
          border: 0,
          borderRadius: t.borderRadiusLG,
          overflow: 'hidden',
          background: t.colorFillSecondary,
          aspectRatio: '16 / 9',
          '& > *': { gridArea: '1 / 1' },
          '& > img, & > video': {
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          },
          '& > [data-flow-glyph]': {
            borderRadius: '50%',
            color: t.colorWhite,
            background: t.colorBgMask,
            padding: 12,
            boxSizing: 'content-box',
            transition: 'background 180ms ease',
          },
          '&:hover > [data-flow-glyph]': { background: t.colorPrimary },
        },
        '& img, & video': {
          width: '100%',
          borderRadius: t.borderRadius,
          objectFit: 'contain',
          background: t.colorFillQuaternary,
        },
        '& video': { maxHeight: 320, display: 'block' },
      },
      '& small, & time': {
        fontSize: t.fontSizeSM,
        color: t.colorTextSecondary,
        fontVariantNumeric: 'tabular-nums',
      },
      '& time[data-hover], &[data-user=true] [data-flow="toolbar"]': {
        opacity: 0,
        transition: 'opacity .15s',
      },
      '&:hover time[data-hover], &:focus-within time[data-hover], &[data-user=true]:hover [data-flow="toolbar"], &[data-user=true]:focus-within [data-flow="toolbar"]':
        { opacity: 1 },
      '@media (hover:none)': {
        '& time[data-hover], &[data-user=true] [data-flow="toolbar"]': {
          opacity: 1,
        },
      },
      '&[data-user=true]': { position: 'relative' },
      '&[data-user=true] [data-flow="toolbar"]': {
        position: 'absolute',
        insetBlockStart: '100%',
        insetInlineEnd: 0,
        width: 'max-content',
        paddingBlockStart: t.paddingXS,
        zIndex: 1,
      },
      '& [data-flow=answers]': {
        minWidth: 0,
        marginInline: -t.marginXXS,
        '& [role=radiogroup]': { ...stack, gap: 0 },
        '& label': {
          ...row,
          boxSizing: 'border-box',
          position: 'relative',
          width: '100%',
          alignItems: 'flex-start',
          margin: 0,
          padding: t.paddingXS,
          borderRadius: t.borderRadiusLG,
          cursor: 'pointer',
          lineHeight: '24px',
          transition: 'background-color 160ms ease',
          '&:hover, &:focus-within, &[data-selected=true]': {
            backgroundColor: t.colorFillQuaternary,
          },
          '&[data-selected=true] [data-flow=letter], &[data-flow=custom-answer]:focus-within [data-flow=letter]':
            {
              backgroundColor: t.colorText,
              color: t.colorBgContainer,
              borderColor: 'transparent',
            },
        },
        // The label handles pointer input. Keep native radio keyboard navigation.
        '& input[type=radio]': {
          position: 'absolute',
          appearance: 'none',
          width: 1,
          height: 1,
          margin: 0,
          opacity: 0,
          pointerEvents: 'none',
        },
        '& input:focus-visible + [data-flow=letter]': {
          outline: '2px solid ' + t.colorPrimary,
          outlineOffset: 1,
        },
        '& small': { flexShrink: 0, lineHeight: '24px' },
        '& [data-flow=answer-text]': {
          flex: 1,
          minWidth: 0,
          overflowWrap: 'anywhere',
        },
        '& [data-flow=letter]': {
          display: 'inline-flex',
          width: 24,
          minWidth: 24,
          flex: '0 0 24px',
          boxSizing: 'border-box',
          height: 24,
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid ' + t.colorBorderSecondary,
          borderRadius: t.borderRadiusLG,
          backgroundColor: t.colorFillQuaternary,
          color: t.colorText,
          fontSize: t.fontSize,
          userSelect: 'none',
        },
        '& [data-flow=custom-answer]': {
          cursor: 'text',
          '& textarea': {
            flex: 1,
            minWidth: 0,
            padding: '3px 4px',
            // Keep the text aligned with the options when the focus ring appears.
            margin: '-3px -4px',
            border: 0,
            borderRadius: t.borderRadius,
            background: 'transparent',
            boxShadow: 'none',
            lineHeight: '24px',
            fontSize: t.fontSize,
            '@media (max-width: 480px)': { fontSize: 13 },
            '&::placeholder': { color: t.colorTextSecondary },
            '&:focus': {
              boxShadow: '0 0 0 1px ' + t.colorPrimaryBorder,
              backgroundColor: t.colorBgContainer,
            },
          },
        },
      },
      '& kbd': {
        marginInlineStart: t.marginXXS,
        fontSize: t.fontSizeSM,
        opacity: 0.7,
      },
      '& [data-flow="file"], & [data-flow="inline-file"]': {
        font: 'inherit',
        textAlign: 'start',
        maxWidth: '100%',
        color: t.colorLink,
        border: 0,
        padding: 0,
        background: 'none',
        '&:disabled': { color: t.colorTextDisabled },
      },
      '& [data-flow="inline-file"]': {
        display: 'inline-flex',
        verticalAlign: 'baseline',
        alignItems: 'baseline',
        gap: '0.25em',
        letterSpacing: 'inherit',
        overflowWrap: 'anywhere',
        // The filename supplies the baseline. Keep the icon centered on its first line.
        '& > [data-flow-glyph=file]': {
          alignSelf: 'flex-start',
          alignItems: 'center',
          height: 24,
        },
      },
      '&[data-notice]': {
        ...row,
        flexWrap: 'wrap',
        fontSize: 13,
        marginBlock: t.marginXS,
        '& > div:first-of-type': { flex: '1 1 160px' },
        '& > [data-flow-glyph]': {
          alignSelf: 'flex-start',
          marginBlockStart: 4,
        },
      },
      '&[data-notice=card], &[data-notice=toast]': {
        padding: t.paddingSM,
        borderRadius: t.borderRadiusLG,
        background: t.colorFillQuaternary,
      },
      '&[data-notice=toast]': {
        boxShadow: t.boxShadowSecondary,
        background: t.colorBgElevated,
      },
      '&[data-flow=turn]': {
        [`& ${t.antCls}-agentic-md-editor-container`]: { padding: 0 },
        '& [data-testid=markdown-renderer], & [data-testid=markdown-renderer] > div > div':
          { color: 'inherit' },
        '& [id=footnote-label]': { display: 'none' },
        '& mark': {
          color: 'inherit',
          backgroundColor: t.colorWarningBgHover,
          paddingInline: 2,
          borderRadius: t.borderRadiusXS,
        },
        '& sup[data-flow=reference]': {
          display: 'inline-flex',
          verticalAlign: 'middle',
          position: 'relative',
          top: '-0.24em',
          marginInline: '3px 1px',
          '& a::before': {
            content: '""',
            position: 'absolute',
            inset: '-4px -3px',
          },
        },
        '& [data-flow=footnotes]': {
          marginBlockStart: t.margin,
          color: t.colorTextSecondary,
          fontSize: 13,
          '&::before': {
            content: '""',
            display: 'block',
            width: 40,
            height: 1,
            backgroundColor: t.colorBorder,
            marginBlockEnd: t.marginXS,
          },
          '& > [data-be=list]': { margin: 0 },
          '& > [data-be=list] > ol': {
            listStyle: 'none',
            paddingInlineStart: 0,
            margin: 0,
          },
          '& [data-be=paragraph]': { color: 'inherit', lineHeight: '20px' },
          '& a[data-flow=backlink]': {
            color: 'inherit',
            display: 'inline-flex',
            verticalAlign: 'middle',
          },
          '& [data-flow=note]': {
            position: 'relative',
            lineHeight: '20px',
            cursor: 'pointer',
            paddingBlock: 2,
            paddingInlineStart: 24,
            borderRadius: t.borderRadiusSM,
            '&::before': {
              content: 'attr(data-number)',
              position: 'absolute',
              insetInlineStart: 0,
              insetBlockStart: 5,
            },
            '&:hover': { color: t.colorText },
          },
        },
        '& p, & [data-be=paragraph]': {
          lineHeight: '24px',
          marginBlock: '0 8px',
        },
        '& [data-be=paragraph]:last-child': { marginBlockEnd: 0 },
        '& hr, & .katex-display': { marginBlock: 12, overflowX: 'auto' },
        // Reserve one 13px marker column and an 8px gap at every level.
        '& [data-be=list] > ul, & [data-be=list] > ol, & [data-be=list] li > ul, & [data-be=list] li > ol':
          {
            paddingInline: '21px 0 !important',
          },
        '& [data-flow=footnotes] > [data-be=list] > ol': {
          paddingInline: '0 !important',
        },
        '& [data-be=list] li[data-be=list-item]': {
          lineHeight: '24px',
          '&[data-testid=markdown-task-item]': {
            display: 'block',
            listStyle: 'none',
            paddingInline: 0,
            '& > [data-check-item]': {
              insetInlineStart: -21,
              insetInlineEnd: 'auto',
              width: 13,
              height: 24,
              justifyContent: 'center',
              '& > label': { margin: 0, transform: 'scale(0.8125)' },
            },
          },
        },
      },
      '&[data-motion=false] *, & [data-motion=false] *': reduced,
      '&[data-motion=false] details::details-content': reduced,
      '@media (prefers-reduced-motion: reduce)': {
        '& *': reduced,
        '& details::details-content': reduced,
      },
    },
  };
};
const useStyle = genStyleHooks('ConversationFlow', genStyle);
export function useFlowStyle() {
  const { getPrefixCls, direction } = useContext(ConfigProvider.ConfigContext);
  const prefixCls = getPrefixCls('agentic-conversation-flow');
  // The shared style hook omits antd's hash. Scope light and dark tokens
  // separately when providers share a document.
  const { token } = theme.useToken();
  const scope =
    prefixCls + '-' + token.colorBgContainer.replace(/[^a-z0-9]/gi, '');
  useStyle(scope);
  return (
    prefixCls + ' ' + scope + (direction === 'rtl' ? ' ' + scope + '-rtl' : '')
  );
}
