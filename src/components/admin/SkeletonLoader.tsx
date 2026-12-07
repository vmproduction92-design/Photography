export function SkeletonLoader({ label = "Loading history" }: { label?: string }) {
  return <div className="history-skeleton" role="status" aria-label={label}>{[0, 1, 2].map((item) => <div className="history-skeleton__card" key={item}><span /><div><i /><i /><i /></div></div>)}</div>;
}
