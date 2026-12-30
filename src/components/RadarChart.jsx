/**
 * Light sticker-style 8-axis Radar Chart matching reference slide 4 (Fingerprint).
 */
export function RadarChart({ scoreMeta, size = 340, showLabels = true }) {
  const width = showLabels ? 420 : size
  const height = showLabels ? 330 : size
  const cx = width / 2
  const cy = height / 2
  const radius = showLabels ? 98 : size * 0.42
  const rings = [20, 40, 60, 80, 100]
  const n = scoreMeta.length

  const angleFor = (index) => (Math.PI * 2 * index) / n - Math.PI / 2

  const pointAt = (index, value, customRadius = radius) => {
    const angle = angleFor(index)
    const r = (value / 100) * customRadius
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
  }

  const ringPath = (level) =>
    scoreMeta
      .map((_, i) => {
        const pt = pointAt(i, level)
        return `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
      })
      .join(' ') + ' Z'

  const dataPoints = scoreMeta.map((axis, i) => {
    const angle = angleFor(i)
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const labelOffset = radius + (Math.abs(sin) > 0.8 ? 24 : 20)
    return {
      ...axis,
      pt: pointAt(i, axis.available ? axis.value : 0),
      outer: pointAt(i, 100),
      labelPt: { x: cx + labelOffset * cos, y: cy + labelOffset * sin },
      cos,
      sin,
    }
  })

  const polygonPoints = dataPoints
    .filter((d) => d.available)
    .map((d) => `${d.pt.x.toFixed(1)},${d.pt.y.toFixed(1)}`)
    .join(' ')

  const availableCount = dataPoints.filter((d) => d.available).length

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto select-none"
      style={{ maxWidth: showLabels ? '420px' : `${size}px` }}
      role="img"
      aria-label="8-axis reading personality radar chart"
    >
      {rings.map((level) => (
        <path
          key={level}
          d={ringPath(level)}
          fill="none"
          stroke="rgba(26, 17, 48, 0.16)"
          strokeWidth={1}
          strokeDasharray={level < 100 ? '4 4' : undefined}
        />
      ))}

      {dataPoints.map((d) => (
        <line
          key={d.key}
          x1={cx}
          y1={cy}
          x2={d.outer.x}
          y2={d.outer.y}
          stroke="rgba(26, 17, 48, 0.16)"
          strokeWidth={1}
        />
      ))}

      {availableCount >= 3 && (
        <polygon
          points={polygonPoints}
          fill="var(--rw-radar-fill)"
          stroke="var(--rw-radar-stroke)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      )}

      {dataPoints.map((d) =>
        d.available ? (
          <circle
            key={d.key}
            cx={d.pt.x}
            cy={d.pt.y}
            r={showLabels ? 4 : 3}
            fill="var(--rw-radar-stroke)"
            stroke="#fff"
            strokeWidth={1.6}
          />
        ) : null,
      )}

      {showLabels &&
        [20, 40, 60, 80].map((level) => (
          <text
            key={`tick-${level}`}
            x={cx}
            y={cy - (level / 100) * radius + 4}
            textAnchor="middle"
            fill="var(--rw-ink)"
            fontSize="10"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          >
            {level}
          </text>
        ))}

      {showLabels &&
        dataPoints.map((d) => {
          const anchor =
            Math.abs(d.cos) < 0.2 ? 'middle' : d.cos > 0 ? 'start' : 'end'
          const yShift = d.sin < -0.7 ? -6 : d.sin > 0.7 ? 10 : 4
          return (
            <text
              key={`label-${d.key}`}
              x={d.labelPt.x}
              y={d.labelPt.y + yShift}
              textAnchor={anchor}
              fill={d.available ? 'var(--rw-ink)' : 'var(--rw-ink-muted)'}
              fontSize="12"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            >
              {d.shortLabel}
            </text>
          )
        })}
    </svg>
  )
}
