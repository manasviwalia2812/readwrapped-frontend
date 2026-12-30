/**
 * Crisp SVG 8-axis Radar Chart for ReadWrapped.
 * Uses generous internal horizontal padding when labels are shown so text never
 * clips inside overflow-hidden cards or narrow mobile viewports.
 * Axes with null values render as hollow dashed markers rather than misleading zeros.
 */
export function RadarChart({ scoreMeta, accent = '#f5b856', size = 340, showLabels = true }) {
  const width = showLabels ? 420 : size
  const height = showLabels ? 330 : size
  const cx = width / 2
  const cy = height / 2
  const radius = showLabels ? 96 : size * 0.42
  const rings = [25, 50, 75, 100]
  const n = scoreMeta.length

  const angleFor = (index) => (Math.PI * 2 * index) / n - Math.PI / 2

  const pointAt = (index, value, customRadius = radius) => {
    const angle = angleFor(index)
    const r = (value / 100) * customRadius
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    }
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
    const labelOffset = radius + (Math.abs(sin) > 0.8 ? 26 : 24)
    return {
      ...axis,
      pt: pointAt(i, axis.available ? axis.value : 0),
      outer: pointAt(i, 100),
      labelPt: {
        x: cx + labelOffset * cos,
        y: cy + labelOffset * sin,
      },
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
      {/* Concentric web rings */}
      {rings.map((level) => (
        <path
          key={level}
          d={ringPath(level)}
          fill="none"
          stroke={level === 100 ? 'rgba(246, 241, 231, 0.22)' : 'rgba(246, 241, 231, 0.09)'}
          strokeWidth={level === 50 ? 1 : 0.8}
          strokeDasharray={level === 50 ? '3 3' : undefined}
        />
      ))}

      {/* Spokes */}
      {dataPoints.map((d) => (
        <line
          key={d.key}
          x1={cx}
          y1={cy}
          x2={d.outer.x}
          y2={d.outer.y}
          stroke={d.available ? 'rgba(246, 241, 231, 0.14)' : 'rgba(246, 241, 231, 0.07)'}
          strokeDasharray={d.available ? undefined : '2 4'}
          strokeWidth={1}
        />
      ))}

      {/* Filled data polygon */}
      {availableCount >= 3 && (
        <polygon
          points={polygonPoints}
          fill={accent}
          fillOpacity={0.24}
          stroke={accent}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      )}

      {/* Axis nodes */}
      {dataPoints.map((d) =>
        d.available ? (
          <circle
            key={d.key}
            cx={d.pt.x}
            cy={d.pt.y}
            r={showLabels ? 4 : 3.2}
            fill={accent}
            stroke="#0e0d0b"
            strokeWidth={1.6}
          />
        ) : (
          <circle
            key={d.key}
            cx={d.outer.x * 0.5 + cx * 0.5}
            cy={d.outer.y * 0.5 + cy * 0.5}
            r={2.5}
            fill="#0e0d0b"
            stroke="rgba(183, 174, 160, 0.45)"
            strokeWidth={1.2}
          />
        ),
      )}

      {/* Labels — safely padded inside the SVG viewBox */}
      {showLabels &&
        dataPoints.map((d) => {
          const anchor =
            Math.abs(d.cos) < 0.2 ? 'middle' : d.cos > 0 ? 'start' : 'end'
          const yShift = d.sin < -0.7 ? -6 : d.sin > 0.7 ? 2 : -3
          return (
            <g key={`label-${d.key}`}>
              <text
                x={d.labelPt.x}
                y={d.labelPt.y + yShift}
                textAnchor={anchor}
                fill={d.available ? '#f6f1e7' : '#847b6e'}
                fontSize="11.5"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
              >
                {d.shortLabel}
              </text>
              <text
                x={d.labelPt.x}
                y={d.labelPt.y + yShift + 13}
                textAnchor={anchor}
                fill={d.available ? accent : '#6e6559'}
                fontSize="10.5"
                fontWeight="500"
                fontFamily="JetBrains Mono, monospace"
              >
                {d.available ? Math.round(d.value) : '—'}
              </text>
            </g>
          )
        })}
    </svg>
  )
}
