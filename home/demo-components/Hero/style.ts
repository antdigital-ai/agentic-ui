import { styled } from 'styled-components';

export const ButtonsContainer = styled.div`
  display: flex;
  justify-content: center;
  margin-top: 26px;
`;

export const HeroWrapper = styled.section`
  position: relative;
  isolation: isolate;
  padding: clamp(58px, 6vw, 92px) 32px 52px;
  color: var(--rp-c-text-1);
  background:
    radial-gradient(ellipse at 50% 0%, #788aff14, transparent 68%),
    var(--rp-c-bg);
  border-bottom: 1px solid var(--rp-c-divider-light);
  .hero-lines {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 430px;
    z-index: -1;
    opacity: 0.58;
    pointer-events: none;
  }
  .hero-heading {
    text-align: center;
    p:first-child {
      color: var(--rp-c-brand);
      font-weight: 600;
      font-size: 16px;
      letter-spacing: 0.05em;
    }
    h1 {
      font:
        750 clamp(64px, 7.6vw, 112px)/1.09 system-ui,
        sans-serif;
      letter-spacing: -0.075em;
      margin: 12px 0 20px;
    }
    h1 span {
      color: #485bff;
      background: linear-gradient(115deg, #7657fc, #385cf9 52%, #09bcbb);
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    p {
      margin: 0;
      font-size: clamp(16px, 1.35vw, 19px);
      line-height: 1.75;
      color: var(--rp-c-text-2);
      text-wrap: balance;
    }
  }
  nav {
    margin: clamp(44px, 5vw, 74px) auto 0;
    max-width: 1112px;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
  }
  a {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    gap: 26px;
    padding: 25px 28px 22px;
    border: 1px solid var(--rp-c-divider-light);
    border-radius: 18px;
    background: var(--rp-c-bg);
    color: inherit;
    text-decoration: none;
    box-shadow: 0 4px 12px #1c355007;
    background-image: linear-gradient(
      165deg,
      transparent 38%,
      color-mix(in srgb, var(--ink) 6%, transparent)
    );
  }
  a small {
    font:
      600 13px/1.4 ui-monospace,
      Consolas,
      monospace;
    color: var(--ink);
  }
  h2 {
    font-size: 23px;
    font-weight: 650;
    margin: 9px 0 4px;
    letter-spacing: -0.025em;
  }
  a p {
    margin: 0;
    font-size: 14px;
    line-height: 1.65;
    color: var(--rp-c-text-2);
  }
  a span {
    position: absolute;
    right: 24px;
    top: 20px;
    color: var(--rp-c-text-2);
    font-size: 20px;
  }
  a svg {
    width: 75%;
    height: 64px;
    color: var(--ink);
    align-self: center;
  }
  a:is(:hover, :focus-visible) {
    border-color: var(--ink);
    box-shadow: 0 8px 26px #24368112;
  }
  a:hover span {
    color: var(--ink);
  }
  html.dark & a :is(small, svg) {
    color: color-mix(in srgb, var(--ink), white 42%);
  }
  @media (prefers-reduced-motion: no-preference) {
    a {
      transition:
        transform 0.2s,
        box-shadow 0.2s,
        border-color 0.2s;
    }
    a:hover {
      transform: translateY(-4px);
    }
  }
  @media (max-width: 900px) {
    padding-inline: 20px;
    nav {
      gap: 12px;
    }
    a {
      padding: 18px;
    }
    a span {
      right: 16px;
      top: 12px;
    }
    .hero-lines {
      opacity: 0.22;
      height: 335px;
    }
  }
  @media (max-width: 720px) {
    padding: 44px 16px 32px;
    nav {
      grid-template-columns: 1fr;
      max-width: 470px;
      margin-top: 34px;
    }
    .hero-heading h1 {
      font-size: clamp(50px, 14vw, 74px);
      margin-bottom: 12px;
    }
    .hero-heading p:first-child {
      font-size: 14px;
    }
    .hero-heading p {
      font-size: 15px;
      max-width: 22em;
      margin: auto;
    }
    .hero-lines {
      height: 230px;
    }
    a {
      flex-direction: row;
      gap: 6px;
      align-items: center;
      padding: 15px 16px;
      border-radius: 14px;
    }
    a small {
      font-size: 12px;
    }
    h2 {
      font-size: 18px;
      margin: 2px 0;
    }
    a p {
      font-size: 13px;
    }
    a svg {
      width: 26%;
      height: auto;
      flex: none;
    }
    a span {
      display: none;
    }
  }
`;
