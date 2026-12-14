// Tampilan bintang (read-only). value = 0..5
export default function Stars({ value = 0 }) {
  const n = Math.round(Number(value) || 0)
  return (
    <span className="stars" aria-label={`Rating ${n} dari 5`}>
      {'★'.repeat(n)}<span className="off">{'★'.repeat(5 - n)}</span>
    </span>
  )
}
