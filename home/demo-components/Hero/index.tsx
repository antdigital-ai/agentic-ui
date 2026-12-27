import React from 'react';
import { useSiteI18n } from '../../i18n';
import HeroButtons from './components/HeroButtons';
import { HeroWrapper } from './style';

const entries = [
  ['bubble', 'Bubble', '#3566ee'],
  ['tool-use-bar', 'ToolUseBar', '#7754dc'],
  ['line-chart', 'LineChart', '#008c86'],
] as const;

function StreamLines() {
  return (
    <svg
      className="hero-lines"
      viewBox="0 0 1440 420"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="stream-ink">
          <stop stopColor="#7752ff" />
          <stop offset=".34" stopColor="#428bff" stopOpacity=".04" />
          <stop offset=".66" stopColor="#5187ff" stopOpacity=".04" />
          <stop offset="1" stopColor="#06b8ae" />
        </linearGradient>
      </defs>
      <g stroke="url(#stream-ink)" strokeWidth="1.25">
        {Array.from({ length: 32 }, (_, i) => (
          <path
            key={i}
            d={`M-20 ${118 + i * 7} C 135 ${65 + i * 13},215 ${409 - i * 8},415 ${278 - i * 4} S 820 214,1030 ${186 + i * 4} S 1300 ${14 + i * 12},1460 ${175 + i * 5}`}
          />
        ))}
      </g>
    </svg>
  );
}

function Preview({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 216 66"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      {index === 0 ? (
        <>
          <rect
            x="75"
            y="3"
            width="139"
            height="25"
            rx="10"
            fill="currentColor"
            stroke="none"
          />
          <path d="M88 15h78m7 0h25" stroke="white" strokeOpacity=".92" />
          <rect
            x="25"
            y="35"
            width="139"
            height="28"
            rx="10"
            fill="currentColor"
            fillOpacity=".1"
            stroke="none"
          />
          <path d="M38 45h105M38 53h63M6 49h10m-5-5v10" />
        </>
      ) : index === 1 ? (
        <>
          <path
            d="M14 14v34q0 7 7 7h34M14 33h41"
            strokeDasharray="3 4"
            opacity=".65"
          />
          {[14, 34, 54].map((y, i) => (
            <g key={y} transform={`translate(${i ? 64 : 14},${y})`}>
              <circle
                r="8"
                fill="currentColor"
                fillOpacity=".12"
                strokeWidth="1.25"
              />
              {i === 2 ? (
                <circle r="3" fill="currentColor" stroke="none" />
              ) : (
                <path d="M-3 0l2 2 4-4" />
              )}
              <path
                d={`M18 0h${[148, 86, 55][i]}`}
                strokeWidth="5"
                opacity=".52"
              />
            </g>
          ))}
        </>
      ) : (
        <>
          <path d="M3 20H213M3 40H213M3 60H213" opacity=".13" strokeWidth="1" />
          <path
            d="M3 54L42 33L78 42L117 16L157 26L212 5V60H3Z"
            fill="currentColor"
            fillOpacity=".1"
            stroke="none"
          />
          <path d="M3 54L42 33L78 42L117 16L157 26L212 5" strokeWidth="2.5" />
          <path d="M117 16V60" strokeDasharray="2 4" />
          <circle cx="117" cy="16" r="5" fill="currentColor" stroke="white" />
        </>
      )}
    </svg>
  );
}

export default function Hero() {
  const {
    messages: { hero },
  } = useSiteI18n();
  return (
    <HeroWrapper>
      <StreamLines />
      <div className="hero-heading">
        <p>{hero.subtitle}</p>
        <h1>
          Agentic <span>UI</span>
        </h1>
        <p>{hero.description}</p>
        <HeroButtons />
      </div>
      <nav aria-label={hero.explore}>
        {entries.map(([path, name, ink], index) => (
          <a
            href={'/components/' + path + '/'}
            key={path}
            style={{ '--ink': ink } as React.CSSProperties}
          >
            <div>
              <small>{name}</small>
              <h2>{hero.entries[index][0]}</h2>
              <p>{hero.entries[index][1]}</p>
            </div>
            <Preview index={index} />
            <span aria-hidden>↗</span>
          </a>
        ))}
      </nav>
    </HeroWrapper>
  );
}
