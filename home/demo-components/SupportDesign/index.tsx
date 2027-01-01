import React, { useEffect, useRef } from 'react';
import { useSiteI18n } from '../../i18n';
import VectorIcon from '../../icons/vector.svg';
import DeferredSection from '../HomePage/DeferredSection';
import LocaleBridge from '../HomePage/LocaleBridge';
import { SuggestionCard, WelcomeCard } from './components';
import {
  CardDescription,
  CardTitle,
  Container,
  DesignCard,
  DesignGrid,
  HorizontalDivider,
  ScrollableContent,
  ScrollableInner,
  ScrollableWrapper,
  SectionHeader,
  SectionSubtitle,
  SectionTitle,
  SectionWrapper,
  TopLeftContainer,
  TopVectorIcon,
  VerticalDivider,
} from './style';

const loadAIChatbot = () => import('../AIChatbot');
const loadInput = () => import('./components/SuperInputCard');
const loadDialog = () => import('./components/DialogFlowCard');
const loadWorkspace = () => import('./components/WorkspaceCard');
const demos = [
  { name: 'superInput', minHeight: 202, load: loadInput },
  { name: 'dialogFlow', minHeight: 442, load: loadDialog },
  { name: 'workspace', minHeight: 444, load: loadWorkspace },
] as const;

const SupportDesign: React.FC = () => {
  const { locale, messages } = useSiteI18n();
  const scrollableContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scrollableContentRef.current;
    if (!element) return;

    // 初始化宽度
    const updateWidth = () => {
      const width = element.offsetWidth;
      // 设置 CSS 变量到最近的 SectionWithBorders 父元素
      const sectionWithBorders = element.closest('[data-section-with-borders]');
      if (sectionWithBorders) {
        (sectionWithBorders as HTMLElement).style.setProperty(
          '--scrollable-content-width',
          `${width}px`,
        );
      }
    };

    updateWidth();

    // 使用 ResizeObserver 监听宽度变化
    const resizeObserver = new ResizeObserver(() => {
      updateWidth();
    });

    resizeObserver.observe(element);

    return () => {
      resizeObserver.disconnect();
    };
  }, [locale]);

  return (
    <LocaleBridge>
      <SectionWrapper>
        <TopVectorIcon>
          <img
            src={VectorIcon}
            alt="Vector"
            style={{ width: '25px', height: '25px' }}
          />
          <VerticalDivider />
        </TopVectorIcon>
        <Container>
          <SectionHeader>
            <SectionTitle>{messages.support.sectionTitle}</SectionTitle>
            <SectionSubtitle>
              <span style={{ color: '#000' }}>
                {messages.support.subtitlePrefix}
              </span>
              <span
                style={{
                  fontFamily: 'PingFang SC',
                  fontStyle: 'normal',
                  fontWeight: 600,
                  marginLeft: '12px',
                  background:
                    'linear-gradient(94deg, #000 4%, #3066FD 66%, #5666EE 100%)',
                  WebkitBackgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                {messages.support.subtitleSuffix}
              </span>
            </SectionSubtitle>
          </SectionHeader>
          <HorizontalDivider />
          <ScrollableWrapper>
            <ScrollableInner>
              <ScrollableContent ref={scrollableContentRef}>
                <DesignGrid>
                  {/* 左上角：拆分成两个小格子 */}
                  <TopLeftContainer>
                    <WelcomeCard />
                    <SuggestionCard />
                  </TopLeftContainer>

                  {demos.map(({ name, minHeight, load }) => (
                    <DesignCard key={name}>
                      <CardTitle>{messages.support[name].title}</CardTitle>
                      <CardDescription>
                        {messages.support[name].description}
                      </CardDescription>
                      <DeferredSection
                        name={name}
                        minHeight={minHeight}
                        load={load}
                        deferWhileScrolling
                      />
                    </DesignCard>
                  ))}
                </DesignGrid>
              </ScrollableContent>
            </ScrollableInner>
          </ScrollableWrapper>
          <HorizontalDivider />
          <div style={{ height: '32px' }}></div>
          <HorizontalDivider />
          <DeferredSection
            load={loadAIChatbot}
            minHeight={430}
            name="chatbot"
          />
        </Container>
      </SectionWrapper>
    </LocaleBridge>
  );
};

export default SupportDesign;
