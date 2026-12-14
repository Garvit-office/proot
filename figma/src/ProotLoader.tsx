export default function ProotLoader({ label = 'Loading…', className = '' }: { label?: string; className?: string }) {
  return <div role="status" className={`grid justify-items-center gap-3 text-sm font-semibold text-[#1b4958] ${className}`}>
    <img src={`${import.meta.env.BASE_URL}proot-loader.svg`} alt="" width={144} height={113} onError={event => { event.currentTarget.hidden = true; }} />
    <span>{label}</span>
  </div>;
}
