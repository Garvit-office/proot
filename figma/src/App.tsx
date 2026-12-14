import React, { useEffect, useRef, useState } from 'react';
import PetAvatar from './PetAvatar';
import { MiloAppearance, MiloFace } from './MiloWorld';
import Profile, { defaultProfile, type ProfileInfo } from './Profile';
import ProotLoader from './ProotLoader';
import Onboarding from './Onboarding';

type IconName = 'home' | 'shop' | 'care' | 'bowl' | 'social' | 'pin' | 'bell' | 'arrow' | 'plus' | 'close' | 'search' | 'heart' | 'park' | 'calendar' | 'check' | 'settings' | 'activity' | 'camera';
function Icon({ name, className = 'w-5 h-5' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7v10H3Z" /><path d="M9 20v-7h6v7" /></>,
    shop: <><path d="M5 7h14l2 14H3L5 7Z" /><path d="M8 8V6a4 4 0 0 1 8 0v2" /></>,
    care: <><path d="M8 3h8v5h5v8h-5v5H8v-5H3V8h5Z" /></>,
    bowl: <><path d="M3 12h18a9 9 0 0 1-18 0ZM6 21h12M8 3v4m5-5v5m5-4v4" /></>,
    social: <><circle cx="9" cy="7" r="3" /><path d="M2 21v-3a7 7 0 0 1 14 0v3m0-17a3 3 0 0 1 0 6m3 4a6 6 0 0 1 3 5" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    bell: <><path d="M5 17h14l-2-4V8A5 5 0 0 0 7 8v5l-2 4Zm5 4h4" /></>,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    plus: <path d="M12 4v16M4 12h16" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    search: <><circle cx="10" cy="10" r="6" /><path d="m15 15 6 6" /></>,
    heart: <path d="M20 5c-3-3-7-1-8 1-2-3-6-4-9 0-4 5 9 14 9 14s13-10 8-15Z" />,
    park: <><path d="m12 2-7 9h4l-5 6h16l-5-6h4L12 2Zm0 15v5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 2v6m10-6v6M3 11h18m-13 4h2m4 0h2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    settings: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" /></>,
    activity: <path d="M2 12h5l3-8 4 16 3-8h5" />,
    camera: <><path d="M8 5l2-2h4l2 2h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /><circle cx="12" cy="13" r="4" /></>,
  };
  return <svg className={`${className} shrink-0`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const photos = {
  hero: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=1000&auto=format&fit=crop&q=85',
  dog: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=160&auto=format&fit=crop&q=80',
  walk: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&auto=format&fit=crop&q=85',
  groom: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=600&auto=format&fit=crop&q=85',
  park: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=700&auto=format&fit=crop&q=85',
  friend: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=600&auto=format&fit=crop&q=85',
};
function Photo({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <div className={`flex items-center justify-center bg-[#e4eadc] ${className}`}><Icon name="heart" className="h-10 w-10" /><span className="sr-only">{alt}</span></div> : <img src={src} alt={alt} className={`object-cover ${className}`} onError={() => setFailed(true)} />;
}
const services = [
  { name: 'Walks, wags & happy tails', person: 'Paws & Paths · Indiranagar', price: 299, unit: 'walk', image: photos.walk, tag: 'DOG WALKING', rating: '4.9', category: 'Walking' },
  { name: 'A little pampering, a lot of love', person: 'The Good Groom · Domlur', price: 899, unit: 'session', image: photos.groom, tag: 'GROOMING', rating: '4.8', category: 'Grooming' },
  { name: 'Their home away from home', person: 'Ananya’s Pet Stay · HSR Layout', price: 799, unit: 'night', image: photos.friend, tag: 'HOME BOARDING', rating: '4.9', category: 'Boarding' },
];
const products = [
  { name: 'Everyday adventure harness', person: 'Heads Up For Tails', price: 1299, unit: 'piece', image: photos.friend, tag: 'WALK ESSENTIALS', rating: '4.9', category: 'Accessories' },
  { name: 'Wholesome chicken bites', person: 'Fresh For Paws · 200 g', price: 349, unit: 'pack', image: photos.dog, tag: 'GOOD FOOD', rating: '4.8', category: 'Food & treats' },
  { name: 'The very good snuggle bed', person: 'Petfolk · Sage / Medium', price: 2499, unit: 'piece', image: photos.groom, tag: 'COMFORT FIRST', rating: '4.9', category: 'Beds & toys' },
];
const nav: { name: string; icon: IconName }[] = [{ name: 'Map & Walk', icon: 'pin' }, { name: 'Tracker', icon: 'activity' }, { name: 'Camera', icon: 'camera' }, { name: 'Shop', icon: 'shop' }, { name: 'Events', icon: 'calendar' }];
const glass = 'border border-white/90 bg-white/55 backdrop-blur-xl shadow-[inset_0_1px_2px_white,0_10px_30px_rgba(45,79,62,0.12)]';

function TabBar({ page, go, className }: { page: string; go: (page: string) => void; className: string }) {
  return <nav aria-label="Main navigation" className={`${glass} ${className} items-center justify-around gap-1 rounded-full p-1.5`}>
    {nav.map(({ name, icon }) => <button key={name} type="button" onClick={() => go(name)} title={name} aria-label={name} aria-current={page === name ? 'page' : undefined} className={`grid h-12 min-w-11 flex-1 place-items-center rounded-full border px-2 text-[#315849] motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849] md:w-14 ${page === name ? 'border-white bg-[#d9eadb] shadow-[inset_0_1px_3px_white,0_2px_7px_rgba(38,78,53,0.16)]' : 'border-transparent hover:bg-white/75'}`}><Icon name={icon} className="h-6 w-6" /></button>)}
  </nav>;
}

function PetCamera({ onNutrition }: { onNutrition: () => void }) {
  const [photo, setPhoto] = useState('');
  const [look, setLook] = useState('Original');
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  const looks = { Original: 'none', Sunny: 'sepia(0.28) saturate(1.35)', 'Soft sage': 'saturate(0.65) contrast(0.92)' };
  return <section className={`mx-auto max-w-xl rounded-[32px] p-5 sm:p-8 ${glass}`}>
    <h1 className="text-3xl font-semibold tracking-tight">Pet camera</h1>
    <p className="mt-2 text-sm text-stone-600">Capture a little moment and try a new look. Photos stay in this browser preview.</p>
    <div className="relative mt-5 grid aspect-square place-items-center overflow-hidden rounded-[26px] border border-white bg-[#dfeae0]">
      {photo ? <img src={photo} alt="Your pet photo preview" className="absolute inset-0 size-full object-contain" style={{ filter: looks[look as keyof typeof looks] }} /> : <Icon name="camera" className="h-12 w-12 text-[#315849]" />}
    </div>
    <div className="my-4 flex flex-wrap gap-2">{Object.keys(looks).map(option => <button key={option} aria-pressed={look === option} onClick={() => setLook(option)} className={`min-h-11 rounded-full px-4 text-sm font-semibold ${look === option ? 'bg-[#315849] text-white' : 'bg-white/80'}`}>{option}</button>)}</div>
    <label className="block text-sm font-semibold">Take or choose a photo<input type="file" accept="image/*" capture="environment" onChange={event => { const image = event.target.files?.[0]; if (image) setPhoto(URL.createObjectURL(image)); }} className="mt-2 block min-h-11 w-full text-sm file:mr-3 file:min-h-11 file:rounded-full file:bg-[#315849] file:px-4 file:text-white" /></label>
    <button onClick={onNutrition} className="mt-3 min-h-11 text-sm font-semibold text-[#315849] underline underline-offset-4">Open nutrition tracker</button>
  </section>;
}
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#315849] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#214535] focus-visible:ring-2 focus-visible:ring-[#e28a63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-300';
const field = 'min-h-12 w-full rounded-xl border border-[#dddcd3] bg-white px-4 text-sm outline-none focus:ring-2 focus:ring-[#54765e]';
type Item = typeof services[number];
type Log = { title: string; detail: string; time: string; day?: string };
const trackerDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function Tracker({ logs, onLog }: { logs: Log[]; onLog: (kind: string) => void }) {
  const [filter, setFilter] = useState('All');
  const today = trackerDay();
  const isMeal = (log: Log) => log.title.startsWith('Meal ·');
  const entries = logs.filter(l => isMeal(l) || /^(Walk|Play|Sleep|Water break)( ·|$)/.test(l.title));
  const recent = entries.filter(l => l.day === today);
  const minutes = recent.reduce((sum, l) => sum + Number(l.title.match(/^Walk · (\d+) minutes/)?.[1] ?? 0), 0);
  const mealCount = recent.filter(isMeal).length;
  const filtered = entries.filter(l => filter === 'All' || (filter === 'Nutrition' ? isMeal(l) : !isMeal(l)));
  const cards = [
    { title: 'Activity', icon: 'activity' as const, value: minutes, unit: 'min walked today', copy: 'Log walks, play, rest, and water breaks.', mark: 'Log activity', surface: 'bg-[#e6efe5]' },
    { title: 'Nutrition', icon: 'bowl' as const, value: mealCount, unit: mealCount === 1 ? 'meal logged today' : 'meals logged today', copy: 'Keep track of meals and feeding notes.', mark: 'Log meal', surface: 'bg-[#f5eadc]' },
  ];
  return <section aria-labelledby="tracker-title">
    <div className={`${glass} mb-6 flex items-center justify-between gap-3 rounded-[30px] p-5 sm:p-8`}>
      <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#496653]">{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(new Date())}</p><h1 id="tracker-title" className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">Milo’s daily tracker</h1><p className="mt-2 text-sm text-stone-600 sm:text-base">Activity and nutrition in one place.</p></div>
      <MiloFace className="size-16 shrink-0 sm:size-24" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2">{cards.map(card => <article key={card.title} className={`${glass} rounded-[26px] p-5 sm:p-6`}>
      <div className="flex items-center gap-3"><span className={`${card.surface} grid size-11 place-items-center rounded-xl text-[#315849]`}><Icon name={card.icon} /></span><h2 className="text-xl font-semibold">{card.title}</h2></div>
      <p className="mt-4" aria-live="polite"><strong className="text-3xl tracking-tight">{card.value}</strong> <span className="text-sm text-stone-600">{card.unit}</span></p>
      <p className="mt-2 text-sm text-stone-600">{card.copy}</p>
      <button onClick={() => onLog(card.mark)} className={`${button} mt-4`}><Icon name="plus" className="h-4 w-4" />{card.mark}</button>
    </article>)}</div>
    <div className={`${glass} mt-6 rounded-[26px] p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Milo’s journal</h2><div role="group" aria-label="Filter journal" className="flex flex-wrap gap-2">{['All', 'Activity', 'Nutrition'].map(label => <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)} className={`min-h-11 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849] ${label === filter ? 'bg-[#315849] text-white' : 'border border-[#d6ddd2] bg-white/70'}`}>{label}</button>)}</div></div>
      {filtered.length ? <ul className="mt-3 divide-y divide-[#dce3d9]">{filtered.map((entry, i) => <li key={i} className="flex items-start gap-3 py-4"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e5ece1]"><Icon name={isMeal(entry) ? 'bowl' : 'activity'} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{entry.title}</p><p className="mt-1 wrap-break-word text-sm text-stone-600">{entry.detail}</p><p className="mt-1 text-sm text-stone-600">{entry.day === today ? 'Today · ' : entry.day ? `${entry.day} · ` : ''}{entry.time}</p></div></li>)}</ul> : <p className="mt-4 rounded-xl bg-white/60 p-4 text-sm text-stone-600">Nothing logged here yet. Add a meal or activity to start Milo’s journal.</p>}
      <p className="mt-4 text-sm text-stone-600">Manual entries are stored on this device. AI meal analysis and live tracker data aren’t connected.</p>
    </div>
  </section>;
}

function SectionTitle({ title, label = 'View all', onClick }: { title: string; label?: string; onClick: () => void }) {
  return <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-xl font-semibold tracking-[-.5px]">{title}</h2><button onClick={onClick} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[#42644c]">{label}<Icon name="arrow" className="h-4 w-4" /></button></div>;
}
function ListingCard({ item, onClick }: { item: Item; onClick: () => void }) {
  return <button onClick={onClick} className="group min-w-0 overflow-hidden rounded-2xl border border-[#e6e4db] bg-white text-left transition hover:-translate-y-1 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#54765e]">
    <div className="relative"><Photo src={item.image} alt={item.name} className="h-44 w-full" /><span className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-semibold"><span className="text-[#9c641f]">★</span> {item.rating}</span></div>
    <div className="p-5"><p className="text-xs font-semibold tracking-[1.3px] text-[#65704f]">{item.tag}</p><h3 className="mt-2 font-semibold tracking-[-.3px]">{item.name}</h3><p className="mt-2 text-sm text-stone-600">{item.person}</p><div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3"><span className="font-semibold">{money(item.price)} <span className="text-xs font-normal text-stone-600">/ {item.unit}</span></span><span className="flex items-center gap-1 text-xs font-medium text-[#42644c]">Explore <Icon name="arrow" className="h-4 w-4" /></span></div></div>
  </button>;
}

const buddies = [
  { owner: 'Ananya', pet: 'Coco', breed: 'Beagle', distance: '0.4 km away', time: 'Ready now', spot: 'Defence Colony Park', image: photos.friend, x: 26, y: 32 },
  { owner: 'Rohan', pet: 'Bruno', breed: 'Golden retriever', distance: '0.8 km away', time: 'Ready now', spot: 'Indiranagar Park', image: photos.dog, x: 69, y: 45 },
  { owner: 'Meera', pet: 'Luna', breed: 'Indie', distance: '1.2 km away', time: 'This evening', spot: 'Domlur Dog Park', image: photos.walk, x: 49, y: 75 },
];

function WalkMap() {
  const [active, setActive] = useState(buddies[0].pet);
  const [now, setNow] = useState(false);
  const [invites, setInvites] = useState<string[]>([]);
  const visible = buddies.filter(b => !now || b.time === 'Ready now');
  return <section aria-labelledby="walk-heading">
    <p className="flex items-center gap-2 text-sm font-semibold text-[#42644c]"><Icon name="pin" className="h-4 w-4" /> Indiranagar, Bengaluru</p>
    <h1 id="walk-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Find a walk buddy.</h1>
    <p className="mb-7 mt-3 text-sm text-stone-600 sm:text-base">Meet nearby people and pets for a free, friendly neighbourhood walk.</p>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="relative isolate min-h-80 overflow-hidden rounded-3xl border border-[#d9e0d3] bg-[#edf0e6] lg:min-h-[510px]" aria-label="Illustrated neighbourhood map">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 760 500" preserveAspectRatio="none" aria-hidden="true">
          <defs><pattern id="blocks" width="87" height="73" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><rect width="87" height="73" fill="#f9f8ef" /><rect x="5" y="5" width="77" height="63" rx="7" fill="#e7eadf" /></pattern></defs>
          <rect width="760" height="500" fill="url(#blocks)" />
          <path d="M0 190C205 190 490 285 760 170M330 0c-82 153 96 267 52 500M0 425l760-70" stroke="#d5dacc" strokeWidth="23" fill="none" />
          <path d="M0 190C205 190 490 285 760 170M330 0c-82 153 96 267 52 500M0 425l760-70" stroke="#fffdf5" strokeWidth="17" fill="none" />
          <path d="M105 98l120-23 30 110-131-17zM470 275l170-24 32 100-160 14z" fill="#cedfc5" />
        </svg>
        <span className={`${glass} absolute left-4 top-4 rounded-full px-4 py-2 text-xs font-semibold`}>Illustrated map · Sample locations</span>
        {visible.map(b => <button key={b.pet} type="button" aria-pressed={active === b.pet} aria-label={`Show ${b.owner} and ${b.pet}`} onClick={() => setActive(b.pet)} style={{ left: `${b.x}%`, top: `${b.y}%` }} className={`absolute flex min-h-11 -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border-2 py-1 pl-1 pr-3 text-sm font-semibold shadow-sm focus-visible:ring-2 focus-visible:ring-[#315849] focus-visible:ring-offset-2 ${active === b.pet ? 'border-white bg-[#315849] text-white' : 'border-white bg-[#fffdf8]'}`}><Photo src={b.image} alt="" className="h-8 w-8 rounded-full" />{b.pet}</button>)}
        <div className={`${glass} absolute inset-x-4 bottom-4 w-fit rounded-full px-4 py-2.5 text-xs font-medium`}>Approximate meetup areas, not live locations</div>
      </div>
      <div className={`${glass} rounded-3xl p-5`}>
        <h2 className="text-xl font-semibold">Walking nearby</h2>
        <p className="mt-1 text-sm text-stone-600" aria-live="polite">{visible.length} walk buddies in this preview</p>
        <div className="my-4 flex gap-2">{['Any time', 'Ready now'].map((label, i) => <button key={label} aria-pressed={now === Boolean(i)} onClick={() => { setNow(Boolean(i)); if (i && active === 'Luna') setActive('Coco'); }} className={`min-h-11 rounded-full border px-4 text-sm font-medium ${now === Boolean(i) ? 'border-[#315849] bg-[#315849] text-white' : 'border-[#dddcd3] bg-white'}`}>{label}</button>)}</div>
        <div className="space-y-3">{visible.map(b => <article key={b.pet} className={`rounded-2xl border p-3 ${active === b.pet ? 'border-[#8ca382] bg-[#edf1e6]' : 'border-[#e6e4db] bg-white'}`}>
          <button aria-expanded={active === b.pet} onClick={() => setActive(active === b.pet ? '' : b.pet)} className="flex min-h-11 w-full items-center gap-3 rounded-lg text-left"><Photo src={b.image} alt="" className="h-11 w-11 rounded-full" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{b.owner} &amp; {b.pet}</span><span className="block text-sm text-stone-600">{b.breed} · {b.distance}</span></span><span className="rounded-full bg-[#e4ebdd] px-2 py-1 text-xs font-medium">{b.time}</span></button>
          {active === b.pet && <div className="mt-3 border-t border-[#d9e0d3] pt-3"><p className="mb-3 flex items-center gap-2 text-sm"><Icon name="pin" className="h-4 w-4" />{b.spot}</p><button className={`${button} w-full`} onClick={() => setInvites(prev => prev.includes(b.pet) ? prev.filter(p => p !== b.pet) : [...prev, b.pet])}>{invites.includes(b.pet) ? 'Withdraw demo invite' : 'Invite for a walk'}</button>{invites.includes(b.pet) && <p role="status" className="mt-2 text-sm">Invite recorded in this preview. No message was sent.</p>}</div>}
        </article>)}</div>
      </div>
    </div>
  </section>;
}

export default function App() {
  return <MiloAppearance><ProotApp /></MiloAppearance>;
}

function ProotApp() {
  const [page, setPage] = useState('Tracker');
  const [modal, setModal] = useState('');
  const [selected, setSelected] = useState<Item>(services[0]);
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [cart, setCart] = useState<Item[]>([]);
  const [checkedIn, setCheckedIn] = useState(false);
  const [rsvp, setRsvp] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [name, setName] = useState('Aarav');
  const [logs, setLogs] = useState<Log[]>(() => {
    try { return JSON.parse(localStorage.getItem('proot-activity') || 'null') || []; } catch { return []; }
  });
  const dialog = useRef<HTMLDivElement>(null);
  const notify = (text: string) => { setToast(text); };
  const go = (p: string) => { setPage(['Home', 'Activity', 'Bowl'].includes(p) ? 'Tracker' : p); setFilter('All'); setQuery(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const addLog = (title: string, detail: string) => {
    const next = [{ title, detail, day: trackerDay(), time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) }, ...logs];
    setLogs(next);
    try { localStorage.setItem('proot-activity', JSON.stringify(next)); notify('Added to Milo’s journal · saved on this device'); }
    catch { notify('Added to Milo’s journal for this session'); }
    setModal('');
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 4500); return () => clearTimeout(t); } }, [toast]);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement;
    const timer = setTimeout(() => dialog.current?.querySelector<HTMLElement>('button, input')?.focus(), 0);
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModal('');
      if (e.key === 'Tab') {
        const els = dialog.current?.querySelectorAll<HTMLElement>('button, input, select, textarea, [tabindex="0"]');
        if (!els?.length) return;
        if (e.shiftKey && document.activeElement === els[0]) { e.preventDefault(); els[els.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === els[els.length - 1]) { e.preventDefault(); els[0].focus(); }
      }
    };
    document.addEventListener('keydown', handler);
    return () => { clearTimeout(timer); document.removeEventListener('keydown', handler); previous?.focus(); };
  }, [modal]);
  const openItem = (item: Item, kind: string) => { setSelected(item); setModal(kind); };
  const total = cart.reduce((sum, item) => sum + item.price, 0);
  const isAdmin = page.startsWith('Admin');
  const [avatar, setAvatar] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('proot-milo-scene'));
      return Number.isInteger(saved) && saved >= 0 && saved < 4 ? saved : 0;
    } catch { return 0; }
  });
  const saveAvatar = (look: number) => {
    setAvatar(look);
    try { localStorage.setItem('proot-milo-scene', String(look)); return true; } catch { return false; }
  };
  const [profile, setProfile] = useState<ProfileInfo>(() => {
    try { return { ...defaultProfile, ...JSON.parse(localStorage.getItem('proot-profile') || '{}') }; }
    catch { return defaultProfile; }
  });
  const [editTarget, setEditTarget] = useState('');
  const todayLogs = logs.filter(log => log.day === trackerDay());
  const walked = todayLogs.some(log => log.title.startsWith('Walk ·'));
  const fed = todayLogs.some(log => log.title.startsWith('Meal ·'));
  const openProfile = () => { setModal(''); go('Profile'); };
  const editProfile = (target = '') => { setEditTarget(target); setModal(''); go('Edit Profile'); };
  const saveProfile = (next: ProfileInfo) => {
    setProfile(next);
    setName(next.name.split(/\s+/)[0]);
    try { localStorage.setItem('proot-profile', JSON.stringify(next)); notify('Profile saved on this device.'); }
    catch { notify('Profile updated for this session only.'); }
    openProfile();
  };

  const [headerScrolled, setHeaderScrolled] = useState(false);
  useEffect(() => {
    const syncHeader = () => setHeaderScrolled(window.scrollY > 8);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
    return () => window.removeEventListener('scroll', syncHeader);
  }, []);

  if (page === 'Onboarding') return <Onboarding onExit={() => go('Tracker')} />;

  return <div className="min-h-screen bg-[#f8f8f2] bg-[radial-gradient(ellipse_at_top_left,#deece2,transparent_48%),radial-gradient(ellipse_at_top_right,#f3e3d5,transparent_38%)] font-sans text-[#29392f] selection:bg-[#e3e8d5]">
    <div className="px-6 py-2.5 text-center text-xs font-medium tracking-wide text-[#4b6046]">Good neighbours. Happy dogs. A little more together. <span className="ml-2 hidden sm:inline">Welcome to your pack.</span></div>
    <header className="pointer-events-none sticky top-0 z-30 bg-transparent [&_button]:pointer-events-auto">
      <div aria-hidden="true" className={`absolute inset-x-0 -bottom-2 top-0 bg-[#fffdf8]/65 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_68%,transparent)] motion-safe:transition-opacity motion-safe:duration-200 ${headerScrolled ? 'opacity-100' : 'opacity-0'}`} />
      <div className="relative mx-auto flex h-[86px] max-w-[1280px] items-center justify-between gap-4 px-6 lg:px-10">
        <button type="button" aria-label="Proot home" onClick={() => go('Tracker')} className="grid h-16 w-28 shrink-0 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]">
          <svg viewBox="145 98 1310 480" className="w-full" aria-hidden="true">
            <path d="M189 424V212h52a65 65 0 0 1 0 130h-52m208 82V212h53a64 64 0 0 1 0 128h-53m55 0 66 84m705-212h188m-94 0v212" fill="none" stroke="#1b4958" strokeWidth="45" strokeLinecap="round" strokeLinejoin="round" />
            <image href={`${import.meta.env.BASE_URL}proot-loader.svg`} x="578" y="106" width="574" height="450" />
          </svg>
        </button>
        <TabBar page={page} go={go} className="hidden md:flex" />
        <div className="flex items-center gap-2 sm:gap-4"><button onClick={() => setModal('Location')} className="hidden min-h-11 items-center gap-1.5 text-sm lg:flex"><Icon name="pin" className="h-4 w-4" />Indiranagar, Bengaluru<span className="ml-1 text-xs">⌄</span></button><div className="hidden h-6 border-l border-stone-200 lg:block" /><button onClick={() => setModal('Notifications')} aria-label="Notifications" className="relative flex h-11 w-11 items-center justify-center"><Icon name="bell" /><span className="absolute right-2.5 top-2 h-1.5 w-1.5 rounded-full bg-[#d1815c]" /></button><button onClick={openProfile} aria-label="Open profile" className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-white bg-[#f4e5cd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]"><MiloFace className="size-10" /></button></div>
      </div>
    </header>
    <main className="mx-auto max-w-[1280px] px-6 pb-28 pt-8 lg:px-10 lg:pt-10">
      {page === 'Tracker' ? <Tracker logs={logs} onLog={setModal} /> : page === 'Profile' || page === 'Edit Profile' ? <Profile info={profile} avatar={avatar} onAvatar={saveAvatar} walked={walked} fed={fed} edit={page === 'Edit Profile'} target={editTarget} onEdit={editProfile} onSave={saveProfile} onBack={page === 'Edit Profile' ? openProfile : () => go('Tracker')} onSettings={item => item === 'Sign in / Onboarding' ? go('Onboarding') : setModal(item)} /> : page === 'Map & Walk' ? <WalkMap /> : page === 'Camera' ? <PetCamera onNutrition={() => go('Tracker')} /> : page === 'Home' ? <>
        <div className="mb-7 flex items-center justify-between gap-4"><div><p className="mb-1 text-sm text-stone-600">MONDAY, 16 NOVEMBER <span className="ml-2 text-[#a76b34]">☀</span> <span className="normal-case">24° in Bengaluru</span></p><h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-1px]">A good day to be a dog, {name}. <span className="text-[#c38a53]">✳</span></h1><p className="mt-2 text-sm text-stone-600">A little care, a little adventure, and a whole lot of tail wags.</p></div><button onClick={() => setModal('Pet profile')} className="hidden min-h-11 items-center gap-3 rounded-full border border-[#e2e4d9] bg-white py-2 pl-2 pr-4 sm:flex"><Photo src={photos.dog} alt="Milo" className="h-10 w-10 rounded-full" /><span className="text-left text-sm font-semibold">Milo’s world<span className="block text-xs font-normal text-stone-600">Golden retriever · 2 years</span></span><span className="ml-3">⌄</span></button></div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="relative isolate min-h-[320px] overflow-hidden rounded-[24px] bg-[#e8eddf]">
            <Photo src={photos.hero} alt="A happy golden retriever enjoying the outdoors" className="absolute right-0 top-0 -z-10 h-full w-[54%] object-[50%_40%]" />
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#e8eddf] from-40% via-[#e8eddf]/75 via-53% to-transparent to-75%" />
            <div className="max-w-[62%] px-6 py-9 sm:px-9"><span className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-[#486146]">A happier life, together</span><h2 className="mt-5 text-[34px] font-semibold leading-[1.13] tracking-[-1.4px] sm:text-[40px]">Their whole world.<br />Right in your<br className="sm:hidden" /> neighbourhood.</h2><p className="mt-4 max-w-[270px] text-sm leading-6 text-[#52604c]">Good people, trusted care, and little things they’ll love. All close to home.</p><button onClick={() => go('Social')} className={`${button} mt-5`}>Explore your neighbourhood <Icon name="arrow" className="h-4 w-4" /></button></div>
            <div className="absolute bottom-4 right-5 hidden items-center gap-2 rounded-full bg-[#fffdf8] px-3 py-2 text-xs font-medium sm:flex"><span className="h-2 w-2 rounded-full bg-[#6f9057]" />Made for dogs. Loved by people.</div>
          </section>
          <section className="rounded-[24px] border border-[#e6e3d8] bg-[#f4f0e5] p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">A little check-in for Milo</h2><Icon name="bowl" className="h-5 w-5 text-[#72825c]" /></div><div className="mt-5 flex items-center gap-4"><div className="flex h-[90px] w-[90px] shrink-0 items-center justify-center rounded-full border-[7px] border-[#d9dfca] border-t-[#6e865a] border-r-[#6e865a] text-center"><span className="text-xl font-semibold">{Math.min(75 + logs.length * 5, 100)}<span className="text-xs">%</span><span className="block text-xs font-normal text-stone-600">daily goal</span></span></div><div><p className="text-sm font-medium">Looking good, buddy!</p><p className="mt-2 text-xs leading-5 text-stone-600">A little more play makes<br />a very happy day.</p></div></div><div className="mt-5 flex justify-between border-t border-[#dedfcf] pt-4"><div><p className="text-xs text-stone-600">Walk time</p><p className="mt-1 text-sm font-semibold">{35 + logs.filter(l => l.title.includes('Walk')).length * 15} <span className="font-normal text-stone-600">/ 60 min</span></p></div><div><p className="text-xs text-stone-600">Meals logged</p><p className="mt-1 text-sm font-semibold">{1 + logs.filter(l => l.title.includes('Meal')).length} <span className="font-normal text-stone-600">/ 2 meals</span></p></div></div><button onClick={() => setModal('Log activity')} className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#c9cfb8] text-sm font-semibold text-[#496044]"><Icon name="plus" className="h-4 w-4" />Log a little moment</button></section>
        </div>
        <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{([{ title: 'Shop the good stuff', sub: 'Everyday favourites', icon: 'shop', color: '#f2e7db', target: 'Shop' }, { title: 'Care you can trust', sub: 'A little extra love', icon: 'care', color: '#e7ecdF', target: 'Care' }, { title: 'Find a green patch', sub: 'Sniff. Run. Repeat.', icon: 'park', color: '#e7ede5', target: 'Parks' }, { title: 'Meet the pack', sub: 'New friends nearby', icon: 'social', color: '#f3e6db', target: 'Social' }, { title: 'Something to wag for', sub: 'Events & meetups', icon: 'calendar', color: '#eee9da', target: 'Events' }, { title: 'A bowl of goodness', sub: 'Nourish their day', icon: 'bowl', color: '#e9ebde', target: 'Bowl' }] as const).map(c => <button key={c.title} onClick={() => go(c.target)} className="rounded-2xl border border-[#e7e4db] bg-white px-3 py-5 text-center transition hover:border-[#8d9b79]"><span style={{ background: c.color }} className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-[#52664c]"><Icon name={c.icon} className="h-6 w-6" /></span><h3 className="mt-3 text-sm font-semibold tracking-[-.3px]">{c.title}</h3><p className="mt-1 text-xs text-stone-600">{c.sub}</p></button>)}</section>
        <div className="mt-9 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]"><section className="min-w-0"><SectionTitle title="Good hands, happy paws" label="Explore care" onClick={() => go('Care')} /><div className="grid gap-4 sm:grid-cols-2">{services.slice(0, 2).map(item => <ListingCard key={item.name} item={item} onClick={() => openItem(item, 'Service details')} />)}</div></section><section className="min-w-0"><SectionTitle title="Around the block" label="See all" onClick={() => go('Events')} /><button onClick={() => go('Events')} className="w-full overflow-hidden rounded-2xl border border-[#e3e2d8] bg-white text-left"><div className="relative"><Photo src={photos.park} alt="Lush green neighbourhood park" className="h-36 w-full" /><span className="absolute left-3 top-3 rounded-lg bg-white px-3 py-2 text-center text-xs font-semibold">NOV<span className="block text-xl">22</span></span></div><div className="p-4"><span className="text-xs font-semibold tracking-wider text-[#697750]">THE WEEKEND PACK</span><h3 className="mt-2 font-semibold">Sunday sniffs at Cubbon</h3><p className="mt-2 flex items-center gap-1 text-xs text-stone-600"><Icon name="pin" className="h-3 w-3" />Cubbon Park · 7:00 AM onwards</p><p className="mt-4 text-xs text-[#52684a]">12 dogs. Countless new friendships. <span className="float-right">↗</span></p></div></button></section></div>
        <section className="mt-9 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3e4d8] bg-[#f0f1e7] px-6 py-5"><div className="flex items-center gap-4"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e0e6d2]"><Icon name="heart" /></span><div><h3 className="font-semibold">A neighbourhood that gets you. And your dog.</h3><p className="mt-1 text-sm text-stone-600">Built with love, for the little lives that make ours bigger.</p></div></div><button onClick={() => go('Social')} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[#486044]">Find your pack <Icon name="arrow" className="h-4 w-4" /></button></section>
      </> : <>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><button onClick={() => go('Home')} className="mb-3 min-h-11 text-sm text-stone-600">Home / {page}</button><p className="text-xs font-semibold uppercase tracking-[2px] text-[#74805c]">YOUR NEIGHBOURHOOD, TOGETHER</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{({ Shop: 'Good things for very good dogs.', Care: 'A little care. A lot of love.', Bowl: 'Goodness in every bowl.', Social: 'Your kind of people. Their kind of pack.', Parks: 'More green. More happy.', Events: 'Make room for new memories.', Activity: 'The little moments add up.' } as Record<string, string>)[page] || page.replace('Admin · ', '')}</h1></div><button onClick={() => setModal(page === 'Shop' ? 'Cart' : page === 'Bowl' ? 'Log meal' : page === 'Activity' ? 'Log activity' : 'Create ' + page.toLowerCase())} className={button}><Icon name={page === 'Shop' ? 'shop' : 'plus'} className="h-4 w-4" />{page === 'Shop' ? `Your bag (${cart.length})` : page === 'Bowl' ? 'Log a meal' : 'Add new'}</button></div>
        {(page === 'Shop' || page === 'Care') && <><div className="mb-6 flex flex-wrap items-center gap-3"><div className="relative min-w-0 flex-1 sm:max-w-sm"><Icon name="search" className="absolute left-4 top-4 h-4 w-4 text-stone-600" /><input aria-label="Search listings" value={query} onChange={e => setQuery(e.target.value)} placeholder={page === 'Shop' ? 'Find their next favourite thing' : 'Find care near you'} className={`${field} pl-11`} /></div>{['All', ...(page === 'Shop' ? ['Food & treats', 'Accessories', 'Beds & toys'] : ['Walking', 'Grooming', 'Boarding'])].map(c => <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)} className={`min-h-11 rounded-full border px-5 text-sm ${filter === c ? 'border-[#315849] bg-[#315849] text-white' : 'border-stone-200 bg-white'}`}>{c}</button>)}<button className="min-h-11 px-3 text-sm font-medium" onClick={() => setModal(page === 'Shop' ? 'Sell an item' : 'Provider dashboard')}>{page === 'Shop' ? 'Sell an item ↗' : 'I’m a care provider ↗'}</button></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{(page === 'Shop' ? products : services).filter(i => (filter === 'All' || i.category === filter) && `${i.name} ${i.person}`.toLowerCase().includes(query.toLowerCase())).map(item => <ListingCard key={item.name} item={item} onClick={() => openItem(item, page === 'Shop' ? 'Product details' : 'Service details')} />)}</div>{!(page === 'Shop' ? products : services).some(i => (filter === 'All' || i.category === filter) && `${i.name} ${i.person}`.toLowerCase().includes(query.toLowerCase())) && <div className="rounded-2xl border border-dashed border-stone-300 p-16 text-center"><h2 className="text-xl">No little treasures here yet.</h2><p className="mt-3 text-sm text-stone-600">Try another search or category.</p><button className={`${button} mt-5`} onClick={() => { setQuery(''); setFilter('All'); }}>Clear filters</button></div>}</>}
        {(page === 'Parks' || page === 'Events' || page === 'Social') && <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{(page === 'Parks' ? ['Cubbon Park', 'Domlur Dog Park', 'Indiranagar 100 Feet Park'] : page === 'Events' ? ['Sunday sniffs at Cubbon', 'Paws & coffee morning', 'Adopt a little happiness'] : ['Coco & Ananya', 'Bruno & Rohan', 'Luna & Meera']).map((title, i) => <article key={title} className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><Photo src={page === 'Social' ? [photos.friend, photos.dog, photos.walk][i] : [photos.park, photos.walk, photos.friend][i]} alt={title} className="h-56 w-full" /><div className="p-6"><span className="text-xs font-medium uppercase tracking-widest text-[#687750]">{page === 'Social' ? 'A new friend nearby' : 'Indiranagar · Bengaluru'}</span><h2 className="mt-2 text-xl font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-stone-600">{page === 'Parks' ? `${i + 2} km away · Open until 7 PM · Dog-friendly` : page === 'Events' ? 'Sunday, 22 November · 7 AM · Free entry' : 'Playful, friendly & always ready for an adventure.'}</p><button onClick={() => { setSelected({ ...services[0], name: title }); setModal(page === 'Parks' ? 'Park details' : page === 'Events' ? 'Event details' : 'Say hello'); }} className={`${button} mt-5 w-full`}>{page === 'Social' ? 'Say hello' : 'Explore details'}<Icon name="arrow" className="h-4 w-4" /></button></div></article>)}</div>}
        {(page === 'Bowl' || page === 'Activity') && <div className="grid gap-6 lg:grid-cols-[1fr_340px]"><section className="rounded-2xl border border-stone-200 bg-white p-6"><div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Milo’s daily timeline</h2><button onClick={() => go(page === 'Bowl' ? 'Activity' : 'Bowl')} className="min-h-11 text-sm font-medium text-[#42644c]">{page === 'Bowl' ? 'All activity →' : 'Nutrition →'}</button></div>{[...logs, { title: 'Morning walk', detail: 'A happy loop around the neighbourhood · 35 min', time: '7:30 AM' }, { title: 'Breakfast', detail: 'Chicken, rice & carrots · 420 kcal', time: '8:30 AM' }].map((l, i) => <div key={i} className="flex items-center gap-4 border-b border-stone-100 py-6"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#edf0e5]"><Icon name={l.title.toLowerCase().includes('walk') ? 'activity' : 'bowl'} /></span><div className="min-w-0 flex-1"><h3 className="font-medium">{l.title}</h3><p className="mt-1 text-sm text-stone-600">{l.detail}</p></div><span className="text-xs text-stone-600">{l.time}</span></div>)}</section><section className="h-fit rounded-2xl bg-[#e9eddf] p-7"><Icon name="bowl" className="h-8 w-8" /><h2 className="mt-5 text-2xl font-semibold">What’s in their bowl?</h2><p className="mt-3 text-sm leading-6 text-stone-600">Keep a simple food diary for Milo. Add a photo and meal notes to remember what they love.</p><button onClick={() => setModal('Log meal')} className={`${button} mt-6 w-full`}>Add a meal photo</button><p className="mt-4 text-xs leading-5 text-stone-600">Photo diary preview. AI analysis is not connected. Always consult your vet for nutrition advice.</p></section></div>}
        {isAdmin && <div className="flex gap-7"><aside className="hidden w-52 shrink-0 rounded-2xl bg-[#e8ecdf] p-4 lg:block">{['Overview', 'Users', 'Marketplace', 'Care bookings', 'Events', 'Parks', 'Orders', 'Audit log'].map(n => <button key={n} onClick={() => go('Admin · ' + n)} className={`mb-1 min-h-11 w-full rounded-lg px-3 text-left text-sm ${page.endsWith(n) ? 'bg-white font-semibold' : ''}`}>{n}</button>)}</aside><div className="min-w-0 flex-1"><div className="mb-6 grid grid-cols-2 gap-4">{[{ label: 'Sample members', value: 4 }, { label: 'Listed products', value: products.length }, { label: 'Care providers', value: services.length }, { label: 'Local activity entries', value: logs.length }].map(s => <div key={s.label} className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-sm text-stone-600">{s.label}</p><p className="mt-2 text-3xl font-semibold">{s.value}</p></div>)}</div><div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-[#f0f1e9]"><tr>{['Name / Record', 'Location', 'Status', 'Action'].map(h => <th key={h} className="whitespace-nowrap p-4 font-medium">{h}</th>)}</tr></thead><tbody>{['Ananya Sharma', 'Rohan Patel', 'Meera Rao', 'Karan Mehta'].map((n, i) => <tr key={n} className="border-t border-stone-100"><td className="p-4 font-medium">{n}<p className="mt-1 text-xs font-normal text-stone-600">PRT-00{i + 1}</p></td><td className="whitespace-nowrap p-4">Bengaluru</td><td className="p-4"><span className="rounded-full bg-[#e8eddf] px-3 py-1 text-xs text-[#385838]">Active</span></td><td className="p-4"><button onClick={() => { setSelected({ ...services[0], name: n }); setModal('Review record'); }} className="min-h-11 font-medium text-[#42644c]">Review →</button></td></tr>)}</tbody></table></div><p className="mt-4 text-xs text-stone-600">Sample admin data · preview actions do not change live users.</p></div></div>}
      </>}
      {page === 'Shop' && <button onClick={() => go('Care')} className="mt-6 min-h-11 rounded-xl border border-[#d6ddd2] bg-white/70 px-4 text-sm font-semibold text-[#315849] focus-visible:outline-2 focus-visible:outline-offset-2">Browse care services →</button>}
      {page === 'Tracker' && <details className={`${glass} mt-6 rounded-2xl px-5`}>
        <summary className="min-h-11 cursor-pointer rounded-lg py-3 text-sm font-semibold text-[#315849] focus-visible:outline-2 focus-visible:outline-offset-2">Preview the Proot loading icon</summary>
        <div className="mb-4 grid justify-items-center gap-3 rounded-xl bg-[#fcf5eb] p-5">
          <ProotLoader label="Getting things ready…" />
          <a href={`${import.meta.env.BASE_URL}proot-loader.svg`} download className="flex min-h-11 items-center rounded-lg text-sm font-semibold text-[#315849] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2">Download animated SVG</a>
        </div>
      </details>}
      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e3d9] pt-6 text-xs text-stone-600"><p>Proot. A little closer to a happier life together.</p><div className="flex flex-wrap gap-5">{['Activity', 'Account', 'Onboarding', 'Admin · Overview', 'Design system'].map(p => <button key={p} className="min-h-11" onClick={() => p === 'Account' ? openProfile() : p === 'Design system' ? setModal(p) : go(p)}>{p === 'Onboarding' ? 'Sign in / Onboarding' : p.replace(' · Overview', '')}</button>)}</div></footer>
    </main>
    <TabBar page={page} go={go} className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto flex w-[calc(100%-32px)] max-w-sm md:hidden" />
    {toast && <div role="status" className="fixed bottom-24 left-1/2 z-[70] flex w-[calc(100%-48px)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-[#293e31] px-5 py-4 text-sm text-white shadow-lg md:bottom-8"><Icon name="check" />{toast}</div>}
    {modal && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1e2c25]/45 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => { if (e.target === e.currentTarget) setModal(''); }}><div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#fffdf8] p-6 shadow-xl sm:rounded-3xl sm:p-8"><div className="mb-5 flex items-center justify-between gap-4"><h2 id="dialog-title" className="text-2xl font-semibold tracking-tight">{modal}</h2><button onClick={() => setModal('')} aria-label="Close dialog" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#efefe5]"><Icon name="close" /></button></div>
      {(modal === 'Service details' || modal === 'Product details') && <><Photo src={selected.image} alt={selected.name} className="h-52 w-full rounded-2xl" /><p className="mt-5 text-xs tracking-widest text-[#65704f]">{selected.tag}</p><h3 className="mt-2 text-2xl font-semibold">{selected.name}</h3><p className="mt-2 text-sm text-stone-600">{selected.person} · ★ {selected.rating}</p><p className="my-5 text-sm leading-6 text-stone-600">Thoughtfully chosen for your best friend. Local, reliable, and made for a happier everyday.</p><div className="flex items-center justify-between"><span className="text-2xl font-semibold">{money(selected.price)}<span className="text-sm font-normal"> / {selected.unit}</span></span><button onClick={() => { if (modal === 'Product details') { setCart([...cart, selected]); setModal(''); notify('A little happiness added to your bag'); } else setModal('Book care'); }} className={button}>{modal === 'Product details' ? 'Add to bag' : 'Choose a time'}</button></div></>}
      {modal === 'Cart' && <>{cart.length ? cart.map((p, i) => <div key={i} className="flex items-center gap-3 border-b border-stone-200 py-4"><Photo src={p.image} alt={p.name} className="h-16 w-16 rounded-lg" /><div className="flex-1"><p className="text-sm font-medium">{p.name}</p><p className="mt-1 text-sm">{money(p.price)}</p></div><button aria-label={`Remove ${p.name}`} className="flex h-11 w-11 items-center justify-center" onClick={() => setCart(cart.filter((_, j) => j !== i))}><Icon name="close" className="h-4 w-4" /></button></div>) : <p className="py-8 text-center text-sm text-stone-600">Your bag is waiting for a little happiness.</p>}<div className="my-6 flex justify-between font-semibold"><span>Total · free delivery</span><span>{money(total)}</span></div><button disabled={!cart.length} className={`${button} w-full`} onClick={() => setModal('Checkout')}>Continue to checkout</button></>}
      {(modal === 'Checkout' || modal === 'Book care') && <form onSubmit={e => { e.preventDefault(); addLog(modal === 'Checkout' ? 'Order placed (demo)' : 'Care booking requested (demo)', modal === 'Checkout' ? `${cart.length} items · ${money(total)} · No payment taken` : selected.name); if (modal === 'Checkout') setCart([]); }} className="space-y-4"><p className="text-sm leading-6 text-stone-600">{modal === 'Book care' ? `${selected.name} · ${money(selected.price)}` : `${cart.length} good things · ${money(total)}`}</p>{modal === 'Book care' ? <><label className="block text-sm">Choose a day<input type="date" required className={`${field} mt-2`} min={new Date().toISOString().slice(0, 10)} /></label><label className="block text-sm">A time that works<select className={`${field} mt-2`}><option>9:00 AM</option><option>11:00 AM</option><option>4:00 PM</option></select></label></> : <><label className="block text-sm">Delivery address<textarea required placeholder="House, street, neighbourhood, Bengaluru" className={`${field} mt-2 py-3`} /></label><label className="block text-sm">Phone number<input type="tel" required pattern="[0-9+ ()-]{10,15}" placeholder="+91" className={`${field} mt-2`} /></label></>}<div className="rounded-xl bg-[#edf0e4] p-4 text-sm">Demo payment · No money will be charged.<p className="mt-1 text-xs text-stone-600">Live Razorpay payments are not connected.</p></div><button className={`${button} w-full`}>Confirm {modal === 'Checkout' ? 'demo order' : 'demo booking'}</button></form>}
      {(modal === 'Log activity' || modal === 'Log meal') && <form className="space-y-4" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); addLog(String(data.get('type') || 'Meal'), String(data.get('notes'))); }}><label className="block text-sm">What did Milo get up to?<select name="type" className={`${field} mt-2`}>{(modal === 'Log meal' ? ['Meal · Breakfast', 'Meal · Lunch', 'Meal · Dinner', 'Meal · Treat'] : ['Walk · 15 minutes', 'Play · 20 minutes', 'Sleep · 1 hour', 'Water break']).map(s => <option key={s}>{s}</option>)}</select></label>{modal === 'Log meal' && <label className="block rounded-xl border border-dashed border-[#aeb99c] p-5 text-sm">Add a meal photo<input type="file" accept="image/*" className="mt-3 w-full text-sm" /></label>}<label className="block text-sm">A few notes<textarea name="notes" required placeholder="Tell us about this little moment…" className={`${field} mt-2 min-h-24 py-3`} /></label><button className={`${button} w-full`}>Save to Milo’s day</button><p className="text-xs text-stone-600">Stored on this device only. No AI analysis is performed.</p></form>}
      {(modal === 'Park details' || modal === 'Event details') && <><Photo src={photos.park} alt={selected.name} className="h-48 w-full rounded-2xl" /><h3 className="mt-5 text-xl font-semibold">{selected.name}</h3><p className="mt-3 text-sm leading-6 text-stone-600">A little open space for big friendships. Bring water, a leash, and your very good dog. Bengaluru, Karnataka.</p><div className="my-5 rounded-xl bg-[#eef0e5] p-4 text-sm">{modal === 'Park details' ? `${checkedIn ? 9 : 8} dogs enjoying the park · Open until 7 PM` : `${rsvp ? 13 : 12} dogs joining · Sunday, 22 November · 7 AM`}</div><button className={`${button} w-full`} onClick={() => { if (modal === 'Park details') { setCheckedIn(!checkedIn); notify(checkedIn ? 'Checked out · see you next time!' : 'Milo is checked in · local preview'); } else { setRsvp(!rsvp); notify(rsvp ? 'RSVP cancelled' : 'You and Milo are on the demo guest list!'); } }}>{modal === 'Park details' ? checkedIn ? 'Check out' : 'Check in with Milo' : rsvp ? 'Cancel RSVP' : 'Count us in · Free RSVP'}</button></>}
      {modal === 'Say hello' && <><h3 className="font-semibold">{selected.name}</h3><p className="my-4 text-sm text-stone-600">Start with a friendly hello. Demo conversation only.</p><div className="space-y-3">{messages.map((m, i) => <p key={i} className="ml-8 rounded-2xl rounded-br-none bg-[#e8eddf] p-3 text-sm">{m}</p>)}</div><form className="mt-5 flex gap-2" onSubmit={e => { e.preventDefault(); const input = e.currentTarget.elements.namedItem('message') as HTMLInputElement; setMessages([...messages, input.value]); input.value = ''; }}><input name="message" required aria-label="Message" placeholder="Say hello to the pack…" className={field} /><button className={button}>Send</button></form></>}
      {(modal === 'Account' || modal === 'Pet profile') && <><PetAvatar saved={avatar} onSave={saveAvatar} /><div className="mt-5 rounded-2xl border border-[#e6e4db] p-4"><h3 className="font-semibold">About Milo</h3><p className="mt-1 text-sm text-stone-600">Golden retriever · 2 years · 28 kg</p></div><button onClick={openProfile} className={`${button} mt-4 w-full`}>View profile</button><button onClick={() => editProfile()} className="mt-2 min-h-11 w-full text-sm font-semibold text-[#315849]">Edit profile</button></>}
      {modal === 'Notifications' && <div className="space-y-4">{['Milo’s afternoon adventure is calling', 'The weekend pack is meeting at Cubbon', 'A little reminder to fill their water bowl'].map((n, i) => <div key={n} className="flex gap-3 rounded-xl bg-[#eef0e6] p-4"><Icon name={i === 1 ? 'calendar' : 'heart'} /><div><h3 className="text-sm font-medium">{n}</h3><p className="mt-2 text-xs text-stone-600">Sample notification · Today</p></div></div>)}</div>}
      {modal === 'Design system' && <><p className="mb-5 text-sm text-stone-600">Proot / Foundations & reusable components</p><div className="grid grid-cols-4 gap-2">{['#315849', '#e8ecdf', '#f3e6db', '#faf9f5'].map(c => <div key={c}><div className="h-20 rounded-xl border border-stone-200" style={{ background: c }} /><p className="mt-2 text-xs">{c}</p></div>)}</div><h3 className="mt-7 text-3xl font-semibold">A little more together.</h3><p className="mt-3 text-sm text-stone-600">Inter · 8 px spacing · 16–24 px corner radius</p><div className="mt-6 flex flex-wrap gap-3"><button className={button}>Primary action</button><button disabled className={button}>Disabled</button></div><input aria-label="Example input" placeholder="A friendly input" className={`${field} mt-5`} /></>}
      {!['Service details', 'Product details', 'Cart', 'Checkout', 'Book care', 'Log activity', 'Log meal', 'Park details', 'Event details', 'Say hello', 'Account', 'Pet profile', 'Notifications', 'Design system'].includes(modal) && <form className="space-y-4" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); if (modal === 'Edit your profile' && data.get('name')) setName(String(data.get('name'))); addLog(modal, String(data.get('name') || selected.name)); }}><p className="text-sm leading-6 text-stone-600">{modal.includes('dashboard') || modal === 'Orders & bookings' ? 'Your workspace is ready for its first entry. Add a sample record below to try the flow.' : modal === 'Sign in / Onboarding' ? 'Welcome to the pack. Set up a demo profile for you and your best friend.' : modal === 'Review record' ? `Reviewing ${selected.name}. Changes apply to this local preview only.` : 'A few details, and you’re all set. Changes are saved as a local activity entry.'}</p><label className="block text-sm">{modal === 'Location' || modal === 'Addresses' ? 'Address' : modal === 'Review record' ? 'Review note' : 'Name / title'}<input name="name" required placeholder={modal === 'Location' ? 'Indiranagar, Bengaluru' : 'Enter details'} className={`${field} mt-2`} /></label>{(modal === 'Sell an item' || modal.startsWith('Create')) && <label className="block text-sm">Description<textarea required className={`${field} mt-2 min-h-24 py-3`} placeholder="What makes it special?" /></label>}{modal === 'Sell an item' && <label className="block text-sm">Price (₹)<input required type="number" min="1" className={`${field} mt-2`} /></label>}<button className={`${button} w-full`}>Save in this preview</button><p className="text-xs text-stone-600">Local prototype · no live account or server changes.</p></form>}
    </div></div>}
  </div>;
}
