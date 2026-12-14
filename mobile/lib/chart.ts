type Point = { t: number; c: number }

// Keep endpoints and the chronological low/high pair in each horizontal
// bucket. A one-candle spike can matter more than the bucket's average.
export function sampleSeries(points: Point[], pixels: number): Point[] {
  if (points.length <= pixels || points.length <= 2) return points
  const first = points[0]
  const last = points[points.length - 1]
  const buckets = Math.floor((pixels - 2) / 2)
  const sampled = [first]
  if (buckets > 0) {
    const span = last.t - first.t
    let i = 1
    for (let b = 1; b <= buckets; b++) {
      const start = i
      const end = first.t + (span * b) / buckets
      let min = start
      let max = start
      while (i < points.length - 1 && points[i].t <= end) {
        if (points[i].c < points[min].c) min = i
        if (points[i].c > points[max].c) max = i
        i++
      }
      if (start === i) continue
      sampled.push(points[Math.min(min, max)])
      if (min !== max) sampled.push(points[Math.max(min, max)])
    }
  }
  sampled.push(last)
  return sampled
}
