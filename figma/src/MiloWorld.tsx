import { createContext, useContext, useId, useState, type ReactNode } from 'react';

const choices = {
  breed: ['Golden retriever', 'Beagle', 'Indie', 'French bulldog'],
  ears: ['Floppy', 'Long drop', 'Pointed', 'Rounded upright'],
  coat: ['Golden', 'Cream', 'Chocolate', 'Charcoal'],
  earColor: ['Chestnut', 'Match coat', 'Dark brown', 'Cream'],
  markings: ['Blaze', 'Muzzle', 'Eye patch', 'None'],
  nose: ['Button', 'Round', 'Heart'],
  noseColor: ['Espresso', 'Brown', 'Rose'],
  eyes: ['Brown', 'Amber', 'Blue'],
} as const;
type Trait = keyof typeof choices;
type Design = Record<Trait, number>;
const defaults: Design = { breed: 0, ears: 0, coat: 0, earColor: 0, markings: 0, nose: 0, noseColor: 0, eyes: 0 };
const traits = Object.keys(choices) as Trait[];
const colors = ['#e7a45f', '#eed3a4', '#906143', '#555358'];
const presets: Design[] = [defaults, { ...defaults, breed: 1, ears: 1, markings: 2 }, { ...defaults, breed: 2, ears: 2, coat: 2, markings: 1 }, { ...defaults, breed: 3, ears: 3, coat: 3, earColor: 1, markings: 1 }];
const key = 'proot-milo-face';
const Appearance = createContext<{ design: Design; save: (next: Design) => boolean }>({ design: defaults, save: () => false });

export function MiloAppearance({ children }: { children: ReactNode }) {
  const [design, setDesign] = useState<Design>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '{}');
      return Object.fromEntries(traits.map(trait => {
        const index = stored?.[trait];
        return [trait, Number.isInteger(index) && index >= 0 && index < choices[trait].length ? index : defaults[trait]];
      })) as Design;
    } catch { return defaults; }
  });
  const save = (next: Design) => {
    setDesign(next);
    try { localStorage.setItem(key, JSON.stringify(next)); return true; } catch { return false; }
  };
  return <Appearance.Provider value={{ design, save }}>{children}</Appearance.Provider>;
}

const labels: Record<Trait, string> = { breed: 'Breed preset', ears: 'Ear shape', coat: 'Coat color', earColor: 'Ear color', markings: 'Markings', nose: 'Nose shape', noseColor: 'Nose color', eyes: 'Eye color' };

export function FaceEditor() {
  const { design, save } = useContext(Appearance);
  const [draft, setDraft] = useState(design);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState('');
  const secondary = 'min-h-11 rounded-full border border-[#c7d5c7] px-4 text-sm font-semibold text-[#315849] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]';
  return <section className="mt-4 border-t border-[#dce3d9] pt-4" aria-label="Face customization">
    {!editing ? <button type="button" className={`${secondary} w-full`} onClick={() => { setDraft(design); setStatus(''); setEditing(true); }}>Customize face</button> :
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); setStatus(save(draft) ? 'Face saved on this device.' : 'Face updated for this session.'); setEditing(false); requestAnimationFrame(() => document.getElementById('edit-milo-face')?.focus()); }}>
        <div className="rounded-2xl bg-[#e9efe4] p-4 text-center"><MiloFace design={draft} className="mx-auto size-28" /><p className="mt-2 text-sm font-semibold text-[#315849]">Live face preview</p></div>
        <p className="text-sm text-stone-600">Pick a breed preset, then make each feature your own. This changes the illustration, not Milo’s profile details.</p>
        <div className="grid grid-cols-2 gap-3">{traits.map(trait => <label key={trait} className="min-w-0 text-sm font-semibold">{labels[trait]}<select autoFocus={trait === 'breed'} value={draft[trait]} onChange={event => { const value = Number(event.target.value); setDraft(current => trait === 'breed' ? { ...presets[value] } : { ...current, [trait]: value }); }} className="mt-1 min-h-11 w-full rounded-xl border border-[#c7d5c7] bg-[#fffdf8] px-2 text-sm font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]">{choices[trait].map((option, index) => <option value={index} key={option}>{option}</option>)}</select></label>)}</div>
        <div className="flex flex-wrap gap-2"><button className="min-h-11 rounded-full bg-[#315849] px-4 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]">Save face</button><button type="button" className={secondary} onClick={() => { setEditing(false); requestAnimationFrame(() => document.getElementById('edit-milo-face')?.focus()); }}>Cancel</button><button type="button" className={secondary} onClick={() => setDraft(defaults)}>Reset preview</button></div>
      </form>}
    <span id="edit-milo-face" tabIndex={-1} className="sr-only">Face customization</span>
    {status && <p role="status" className="mt-2 text-sm text-[#315849]">{status}</p>}
  </section>;
}

function Face({ design }: { design: Design }) {
  const earPaths = [
    'M27 23C11 24 8 43 9 59c1 10 10 14 17 7l10-36m36-8c14-1 21 14 20 32 0 10-8 16-16 12L64 30',
    'M31 24c-21-3-27 22-25 44 1 16 13 21 22 9l11-43m30-10c21-3 27 22 25 44-1 16-13 21-22 9L61 34',
    'M23 47 15 9q0-7 6-3l25 22m31 19 8-38q0-7-6-3L54 28',
    'M22 44C7 13 19-1 28 5c9 6 14 14 17 26m33 13C93 13 81-1 72 5c-9 6-14 14-17 26',
  ];
  const nose = ['M43 57q7-3 14 0c2 4-4 8-7 8s-9-4-7-8Z', 'M42 60a8 5 0 1 0 16 0 8 5 0 1 0-16 0Z', 'M50 66c-17-9-5-15 0-9 5-6 17 0 0 9Z'];
  const eyeColor = ['#2c241d', '#94601e', '#387493'][design.eyes];
  const earColor = ['#9c5430', colors[design.coat], '#422e29', '#f0d6a9'][design.earColor];
  return <>
    <path d={earPaths[design.ears]} fill={earColor} />
    <path d={design.breed === 3 ? 'M18 48q0-31 32-31t32 31v12q-2 24-32 24T18 60Z' : 'M21 47c0-19 11-30 28-31 19 0 31 13 31 32 0 22-12 36-30 36S21 70 21 47Z'} fill={colors[design.coat]} />
    {design.markings === 0 && <path d="M50 18c-5 9-3 16-5 24l-7 13c-11 3-14 14-7 21 8 8 30 9 40-1 8-9 1-18-9-20l-8-14c-2-7 0-15-4-23Z" fill="#ffe1aa" />}
    {design.markings === 1 && <ellipse cx="50" cy="67" rx="23" ry="13" fill="#ffe1aa" />}
    {design.markings === 2 && <><ellipse cx="35" cy="47" rx="14" ry="17" fill="#ffe1aa" /><ellipse cx="50" cy="68" rx="20" ry="12" fill="#ffe1aa" /></>}
    <path d="M27 44q5-5 11-2m24 0q6-3 11 2" fill="none" stroke="#f7bd84" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="35" cy="50" rx="3.7" ry="4.5" fill={eyeColor} /><ellipse cx="65" cy="50" rx="3.7" ry="4.5" fill={eyeColor} />
    <path d={nose[design.nose]} fill={['#302620', '#765042', '#bb706b'][design.noseColor]} />
    <path d="M50 64v4m-9 1q4 5 9 0 5 5 9 0" fill="none" stroke="#653e28" strokeWidth="2" strokeLinecap="round" />
    <circle cx="35" cy="63" r="1.3" fill="#a5623b" /><circle cx="65" cy="63" r="1.3" fill="#a5623b" />
  </>;
}

export function MiloFace({ className, design }: { className?: string; design?: Design }) {
  const saved = useContext(Appearance).design;
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#f4e5cd" /><Face design={design ?? saved} /></svg>;
}

export function MiloWorld({ scene, walked = false, fed = false, className }: { scene: number; walked?: boolean; fed?: boolean; className?: string }) {
  const id = useId();
  const { design } = useContext(Appearance);
  const palettes = [['#34584f', '#a9b491'], ['#618576', '#c1cc8f'], ['#9a674e', '#e7bd8f'], ['#53546d', '#b8a4a5']];
  const [wall, floor] = palettes[scene];
  return <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
    <defs><radialGradient id={id} cx=".45" cy=".35" r=".75"><stop stopColor={wall} /><stop offset="1" stopColor="#182a25" /></radialGradient></defs>
    <rect width="240" height="240" rx="22" fill={`url(#${id})`} />
    <ellipse cx="119" cy="166" rx="103" ry="48" fill="#172721" opacity=".45" />
    <path d="M16 163a103 48 0 0 0 206 0v11a103 48 0 0 1-206 0Z" fill="#505f4e" />
    <ellipse cx="119" cy="160" rx="103" ry="46" fill={floor} />
    <path d="M28 173q96 24 180-2M55 191q68 13 124-2" fill="none" stroke="#fff7de" strokeOpacity=".3" />
    {scene !== 1 && <><path d="M29 141V62l62-24 112 30v75l-113-22Z" fill={wall} stroke="#fff3d5" strokeOpacity=".28" /><path d="M90 39v82" stroke="#fff3d5" strokeOpacity=".3" /></>}
    {(scene === 0 || scene === 1) && <><path d="M51 143v-45m125 47V91" stroke="#684f37" strokeWidth="6" /><path d="M30 106c0-12 6-18 11-22-2-23 27-26 30-4 21 14 9 35-11 33-12 11-30 3-30-7Zm122-6c0-10 6-16 12-21-2-18 18-21 23-3 19 8 18 29-2 31-10 11-33 7-33-7Z" fill="#67866b" /><path d="M153 131h45m-40 6h34m-30 0v10m25-10v10" fill="none" stroke="#ede1b9" strokeWidth="4" strokeLinecap="round" /></>}
    {scene === 2 && <><path d="M130 89h63v49h-63z" fill="#6f4738" /><path d="M125 88h72v9h-72z" fill="#f3d8aa" /><path d="M138 108h21v24h-21zm26 0h21v24h-21z" fill="#ae795a" /></>}
    {scene === 3 && <><path d="M165 140V91m-10 49h20" stroke="#eee0b6" strokeWidth="4" strokeLinecap="round" /><path d="m149 94 7-22h19l8 22Z" fill="#f5c481" /><ellipse cx="67" cy="145" rx="28" ry="12" fill="#d4b1af" /></>}
    <ellipse cx="119" cy="180" rx="46" ry="12" fill="#263328" opacity=".24" />
    <path d="M140 165c29 3 27-15 36-10 9 7-10 26-32 25" fill={colors[design.coat]} />
    <path d="M95 125c-10 12-13 39-10 50 4 9 38 11 57 3 8-8-5-41-15-50Z" fill={colors[design.coat]} />
    <path d="M101 133q15 10 30 0l1 14-19 11-12-9Z" fill="#668b72" />
    <path d="m101 153-4 23c-9 4-4 10 5 10 7 0 10-2 12-9l2-17m10-5 2 20c-1 7 1 11 11 10 9 0 11-4 5-9l-4-22" fill={colors[design.coat]} stroke="#f1c89a" strokeOpacity=".45" />
    <g transform="translate(80 78) scale(.72)"><Face design={design} /></g>
    {(scene === 2 || (scene === 0 && fed)) && <><path d="m155 169 4 10q12 7 24 0l4-10Z" fill="#e9ad78" /><ellipse cx="171" cy="169" rx="16" ry="5" fill="#744435" /><ellipse cx="171" cy="169" rx="11" ry="2.6" fill="#d29559" /></>}
    {(scene === 1 || (scene === 0 && walked)) && <path d="M51 168c-12-15 15-22 20-9 8 18-35 8-22 24 5 6 16 4 22 2" fill="none" stroke="#a34836" strokeWidth="4" strokeLinecap="round" />}
  </svg>;
}
