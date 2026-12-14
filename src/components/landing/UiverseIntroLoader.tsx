/**
 * LinkScope intro wordmark with a left-to-right reveal.
 * A clipped full-glyph reveal keeps counters (especially p and e) hidden
 * until the reveal reaches them, rather than exposing SVG dash subpaths early.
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
          <clipPath id="ls-linkscope-reveal">
            <rect x="0" y="0" width="0" height="120">
              <animate attributeName="width" from="0" to="560" dur="2.9s" begin=".12s" fill="freeze" />
            </rect>
          </clipPath>
        </defs>
        <g clipPath="url(#ls-linkscope-reveal)">
          <text
            x="280"
            y="86"
            textAnchor="middle"
            textLength="510"
            lengthAdjust="spacingAndGlyphs"
            fill="none"
            stroke="url(#ls-linkscope-writing)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            LinkScope
          </text>
          <text
            x="280"
            y="86"
            textAnchor="middle"
            textLength="510"
            lengthAdjust="spacingAndGlyphs"
            fill="#ef4444"
            stroke="none"
            opacity="0"
          >
            LinkScope
            <animate attributeName="opacity" values="0;0;1" keyTimes="0;.8;1" dur="2.9s" begin=".12s" fill="freeze" />
          </text>
        </g>
      </svg>
    </div>
  );
}
