export const stars = (n) => '\u2605'.repeat(n) + '\u2606'.repeat(5 - n)

// Combine a charger's sample rating with reviews written in this app.
export function ratingFor(c, reviews) {
  const mine = reviews.filter((r) => r.chargerId === c.id)
  const baseN = c.reviews || 0
  const n = baseN + mine.length
  if (!n) return { rating: null, reviews: 0 }
  const sum = (c.rating || 0) * baseN + mine.reduce((a, r) => a + r.stars, 0)
  return { rating: Math.round((sum / n) * 10) / 10, reviews: n }
}
