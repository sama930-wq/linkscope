/**
 * From Uiverse.io by SelfMadeSystem - https://uiverse.io/SelfMadeSystem/pretty-treefrog-77
 * MIT License, Copyright (c) SelfMadeSystem (SelfMadeSystem)
 *
 * LinkScope adaptation: the original animated letter-drawing treatment is
 * applied to the product name, with isolated styles and the brand red.
 */
export function UiverseIntroLoader() {
  return (
    <div className="ls-uiverse-loader" role="img" aria-label="LinkScope">
      <svg className="ls-uiverse-loader__word" viewBox="0 0 560 120" role="presentation" aria-hidden="true">
        <defs>
          <linearGradient id="ls-linkscope-writing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="50%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
        </defs>
        <text
          x="280"
          y="86"
          textAnchor="middle"
          textLength="510"
          lengthAdjust="spacingAndGlyphs"
          className="ls-uiverse-loader__writing"
        >
          LinkScope
        </text>
      </svg>
    </div>
  );
}
