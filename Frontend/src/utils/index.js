export const formatReleaseDate = date => new Date(date + 'T12:00').toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short', year: 'numeric' })

export const timeLabel = show => new Date(show.startsAt).toLocaleTimeString('en-US',
  { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

export const money = value => '₹' + value.toLocaleString('en-IN', { minimumFractionDigits: value % 1 ? 2 : 0 })

export function calculateTotalPrice(seats, layout) {
  const base = seats.reduce((sum, id) => sum + layout.find(row => row.row === id[0]).price, 0)
  const tax = base * 5 / 100
  return { base, tax, total: base + tax }
}
