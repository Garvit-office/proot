import { useId, useState } from 'react';
import { MiloWorld } from './MiloWorld';

const looks = [
  { name: 'Everyday Sage', accessory: 'Sage bandana', color: '#659078', light: '#a3c6ae' },
  { name: 'Blue Hour', accessory: 'Denim vest', color: '#4d7996', light: '#a4c8df' },
  { name: 'Sunday Best', accessory: 'Rust bow tie', color: '#b45d43', light: '#eaaa89' },
  { name: 'After Rain', accessory: 'Marigold raincoat', color: '#ce9134', light: '#f5d88b' },
];

export function DogAvatar({ look, className }: { look: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const { color, light } = looks[look];
  if (failed) return <IllustratedDog look={look} className={className} />;
  return <div className={`relative aspect-square overflow-hidden rounded-[inherit] bg-[#172622] ${className ?? ''}`}>
    <img src="/milo-render.png" alt="" className="size-full object-cover" onError={() => setFailed(true)} />
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full drop-shadow-md" aria-hidden="true">
      {look === 0 && <path d="M34 37q15 8 27-1l-2 9-13 13-10-12Z" fill={color} stroke={light} strokeWidth=".55" />}
      {look === 1 && <path d="M34 40q4 10 14 15 8-5 13-16l5 18-3 10-10 5-2-13-8 1-6 11-9-5 2-19Z" fill={color} stroke={light} strokeWidth=".55" />}
      {look === 2 && <><path d="M34 38q13 6 27-1" stroke={color} strokeWidth="2.5" fill="none" /><path d="M47 43q-8-6-9-2l1 8 8-3 8 3 2-8q-2-4-10 2Z" fill={color} stroke={light} strokeWidth=".45" /></>}
      {look === 3 && <path d="M33 39q15 10 29-2l5 14 2 15-10 5-5-14-7 5-6-5-4 13-9-5 1-16Z" fill={color} stroke={light} strokeWidth=".65" />}
    </svg>
  </div>;
}

function IllustratedDog({ look, className }: { look: number; className?: string }) {
  const id = useId();
  const { color, light } = looks[look];
  return <svg viewBox="0 0 260 300" className={className} aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-fur`} x2="0.8" y2="1"><stop stopColor="#ffe1a9" /><stop offset=".55" stopColor="#d99a56" /><stop offset="1" stopColor="#a66437" /></linearGradient>
      <linearGradient id={`${id}-ear`} x2="0.8" y2="1"><stop stopColor="#c07b40" /><stop offset="1" stopColor="#704329" /></linearGradient>
      <linearGradient id={`${id}-wear`} x2="0.8" y2="1"><stop stopColor={light} /><stop offset=".7" stopColor={color} /></linearGradient>
    </defs>
    <ellipse cx="132" cy="282" rx="98" ry="12" fill="#101d19" opacity=".23" />
    <path d="M175 246c38 3 49-34 58-31 18 7 2 56-46 58Z" fill={`url(#${id}-ear)`} />
    <path d="M78 146c-24 34-32 86-22 118 5 16 28 17 48 12h66c23 6 43-2 39-18-6-26-19-37-31-47l-4-63Z" fill={`url(#${id}-fur)`} />
    <path d="M97 152c-20 24-19 69 6 98l27-33 23 14c21-30 10-62 1-79Z" fill="#f5cf94" />
    {(look === 1 || look === 3) && <path d="M78 143q51 25 98 0l11 78q-47 26-103 0l9-40-24 36-17-5q10-44 26-69Z" fill={`url(#${id}-wear)`} stroke={light} strokeWidth="2" />}
    <path d="M79 207q-6 37-8 55c-19 2-29 14-19 21 10 7 42 7 50-5l10-56m29-11q-8 28-6 52c-17 2-26 15-16 22 10 6 41 5 48-4l8-55" fill={`url(#${id}-fur)`} stroke="#a97042" strokeWidth="2" />
    <path d="M80 61c-24 1-42 30-40 61 2 16 16 23 25 10l21-47m88-25c26 0 43 27 44 57 1 18-15 25-25 15l-24-50" fill={`url(#${id}-ear)`} />
    <path d="M66 95c0-37 23-59 61-61 37 0 64 25 64 62 0 38-25 62-64 64-37-1-62-25-61-65Z" fill={`url(#${id}-fur)`} />
    <path d="M83 72q11-17 31-18m30 0q19 3 30 18" fill="none" stroke="#ffe4b7" strokeWidth="4" strokeLinecap="round" opacity=".55" />
    <ellipse cx="103" cy="95" rx="7" ry="9" fill="#30241e" /><ellipse cx="152" cy="95" rx="7" ry="9" fill="#30241e" />
    <circle cx="105" cy="92" r="2" fill="white" /><circle cx="154" cy="92" r="2" fill="white" />
    <path d="M103 126c-1 37 51 37 51 0Z" fill="#4e2e25" /><path d="M121 141c-1 24 17 25 18 0Z" fill="#e38983" />
    <path d="M128 108c19-11 39 0 38 15-2 18-27 17-38 4-11 13-36 14-38-4-1-15 19-26 38-15Z" fill="#ffe2b1" />
    <path d="M115 109q13-7 26 0c4 6-5 15-13 16-8-1-17-10-13-16Z" fill="#372c28" />
    {look === 0 && <path d="M78 142q49 36 101 0l-7 25-45 37-40-34Z" fill={`url(#${id}-wear)`} stroke={light} strokeWidth="2" />}
    {look === 2 && <path d="M129 171q-28-24-33-12l6 30q11 3 27-11 18 14 28 8l5-26q-8-10-33 11Z" fill={`url(#${id}-wear)`} stroke={light} strokeWidth="2" />}
    <circle cx="129" cy={look === 0 ? 181 : 174} r="5" fill={look === 2 ? light : '#f5d18c'} />
  </svg>;
}

const scenes = [
  { name: 'Today', detail: 'A little porch that changes when you log a walk or meal.' },
  { name: 'Park', detail: 'A quiet green spot for a neighbourhood walk.' },
  { name: 'Kitchen', detail: 'A warm corner with a bowl of his favourites.' },
  { name: 'Cosy corner', detail: 'A soft bed and a warm light at the end of the day.' },
];

export default function PetAvatar({ saved, onSave, walked = false, fed = false }: { saved: number; onSave: (look: number) => boolean; walked?: boolean; fed?: boolean }) {
  const [look, setLook] = useState(saved);
  const [status, setStatus] = useState('');
  return <section aria-label="Milo’s little world" className="overflow-hidden rounded-[28px] border border-white bg-white/70 shadow-[0_12px_32px_rgba(45,79,62,.12)]">
    <div className="relative isolate overflow-hidden rounded-bl-[52px] bg-[#172622] bg-[radial-gradient(ellipse_at_38%_65%,#486a5c,transparent_64%)] px-4 pb-1 pt-4 text-white">
      <p className="relative z-10 text-xs font-semibold uppercase tracking-[.18em] text-[#e1eee5]">Milo’s little world</p>
      <div className="grid grid-cols-[minmax(0,1fr)_52px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_60px]">
        <MiloWorld scene={look} walked={walked} fed={fed} className="mx-auto w-full max-w-[260px]" />
        <div role="group" aria-label="Choose a scene" className="grid gap-2">{scenes.map((option, index) => <button key={option.name} type="button" aria-pressed={index === look} aria-label={option.name} title={option.name} onClick={() => { setLook(index); setStatus(''); }} className={`aspect-square overflow-hidden rounded-2xl border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${index === look ? 'border-[#d6eedc]' : 'border-white/35 hover:border-white'}`}><MiloWorld scene={index} walked={walked} fed={fed} className="size-full" /></button>)}</div>
      </div>
    </div>
    <div className="p-4 sm:p-5">
      <p className="text-sm font-medium text-[#496653]">Milo · Golden retriever</p>
      <h3 className="mt-1 text-xl font-semibold tracking-tight">{scenes[look].name}</h3>
      <p className="mt-1 text-sm text-stone-600">{scenes[look].detail}</p>
      {look === 0 && <p className="mt-2 text-sm font-medium text-[#496653]">{walked ? 'Walk logged' : 'No walk logged'} · {fed ? 'Meal logged' : 'No meal logged'}</p>}
      <button type="button" onClick={() => setStatus(onSave(look) ? 'Scene saved on this device.' : 'Scene updated for this session. Device storage is unavailable.')} className="mt-4 min-h-11 w-full rounded-full bg-[#315849] px-4 text-sm font-semibold text-white hover:bg-[#214535] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]">Use this scene</button>
      {status && <p role="status" className="mt-2 text-sm text-[#315849]">{status}</p>}
    </div>
  </section>;
}
