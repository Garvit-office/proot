import { useEffect, useRef } from 'react';
import PetAvatar from './PetAvatar';
import { FaceEditor, MiloWorld } from './MiloWorld';

const fields = [
  { key: 'name', label: 'Full name', type: 'text', auto: 'name' },
  { key: 'email', label: 'Email address', type: 'email', auto: 'email' },
  { key: 'phone', label: 'Phone number', type: 'tel', auto: 'tel' },
  { key: 'location', label: 'Location', type: 'text', auto: 'address-level2' },
  { key: 'contact', label: 'Preferred contact', type: 'select', auto: '' },
  { key: 'bio', label: 'Bio', type: 'textarea', auto: '' },
] as const;
type Detail = (typeof fields)[number]['key'];
export type ProfileInfo = Record<Detail, string>;
export const defaultProfile: ProfileInfo = {
  name: 'Aarav Sharma', email: 'aarav@example.com', phone: '+91 90000 00000',
  location: 'Indiranagar, Bengaluru', contact: 'Email', bio: 'Milo’s human. Always up for a long walk and a good coffee.',
};
const card = 'rounded-[28px] border border-white bg-white/70 p-5 shadow-[0_12px_32px_rgba(45,79,62,.09)] sm:p-6';
const action = 'min-h-11 rounded-full bg-[#315849] px-5 text-sm font-semibold text-white hover:bg-[#214535] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]';
const input = 'mt-2 min-h-12 w-full rounded-xl border border-[#d6ddd2] bg-[#fffdf8] px-4 text-sm text-[#29392f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]';
const link = 'min-h-11 rounded-lg text-sm font-semibold text-[#315849] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315849]';

export default function Profile({ info, avatar, onAvatar, edit, target, onEdit, onSave, onBack, onSettings, walked, fed }: {
  info: ProfileInfo; avatar: number; onAvatar: (look: number) => boolean;
  edit: boolean; target: string; onEdit: (field?: Detail) => void;
  onSave: (data: ProfileInfo) => void; onBack: () => void; onSettings: (item: string) => void;
  walked: boolean; fed: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const selected = edit && target ? document.getElementById(`profile-${target}`) : null;
    (selected || heading.current)?.focus({ preventScroll: !selected });
  }, [edit, target]);
  return <section className="mx-auto max-w-[960px]" aria-labelledby="profile-heading">
    <button type="button" onClick={onBack} className={link}>{edit ? '← Back to profile' : '← Back to home'}</button>
    <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#496653]">My account</p><h1 ref={heading} tabIndex={-1} id="profile-heading" className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{edit ? 'Edit profile' : 'Profile'}</h1><p className="mt-2 text-sm text-stone-600">{edit ? 'Update your personal details in one place.' : 'Your personal details and Milo’s avatar.'}</p></div>
      {!edit && <button type="button" className={action} onClick={() => onEdit()}>Edit profile</button>}
    </div>
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="grid gap-4">
        {edit ? <div className="overflow-hidden rounded-[28px] border border-white bg-white/70"><div className="grid place-items-center bg-[#172622]"><MiloWorld scene={avatar} walked={walked} fed={fed} className="w-full max-w-[244px]" /></div><p className="p-4 text-sm font-semibold">Milo’s saved scene</p></div> : <PetAvatar saved={avatar} onSave={onAvatar} walked={walked} fed={fed} />}
        <div className={card}><h2 className="font-semibold">About Milo</h2><p className="mt-1 text-sm text-stone-600">Golden retriever · 2 years · 28 kg</p></div>
        {!edit && <div className={card}><h2 className="font-semibold">Milo’s look</h2><FaceEditor /></div>}
      </div>
      {edit ? <form className={`${card} grid gap-4 sm:grid-cols-2`} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const next = { ...info };
        fields.forEach(({ key }) => { next[key] = String(data.get(key) ?? '').trim(); });
        if (!next.name) { document.getElementById('profile-name')?.focus(); return; }
        onSave(next);
      }}>
        <h2 className="text-xl font-semibold sm:col-span-2">Personal details</h2>
        {fields.map(({ key, label, type, auto }) => <label key={key} className={`block min-w-0 text-sm font-semibold ${key === 'bio' ? 'sm:col-span-2' : ''}`}>
          {label}
          {type === 'textarea' ? <textarea id={`profile-${key}`} name={key} defaultValue={info[key]} maxLength={300} rows={3} className={`${input} py-3`} /> : type === 'select' ? <select id={`profile-${key}`} name={key} defaultValue={info[key]} className={input}><option>Email</option><option>Phone</option><option>No preference</option></select> : <input id={`profile-${key}`} name={key} type={type} autoComplete={auto} required={key === 'name' || key === 'email' || key === 'phone'} defaultValue={info[key]} maxLength={key === 'phone' ? 25 : 120} className={input} />}
        </label>)}
        <p className="text-sm text-stone-600 sm:col-span-2">Changes are saved in this browser only. They don’t update sign-in or verification details.</p>
        <div className="flex flex-wrap gap-4 sm:col-span-2"><button className={action}>Save changes</button><button type="button" onClick={onBack} className={`${link} px-3`}>Cancel</button></div>
      </form> : <div className="grid gap-4">
        <div className={card}><h2 className="text-xl font-semibold">Personal details</h2>
          <dl className="mt-2 divide-y divide-[#e0e6dc]">{fields.map(({ key, label }) => <div key={key} className="flex items-center justify-between gap-3 py-2"><div className="min-w-0"><dt className="text-sm font-medium text-[#496653]">{label}</dt><dd className="mt-1 text-sm wrap-break-word">{info[key] || 'Not provided'}</dd></div><button type="button" onClick={() => onEdit(key)} aria-label={`Edit ${label.toLowerCase()}`} className={`${link} shrink-0 px-2`}>Edit</button></div>)}</dl>
        </div>
        <div className={card}><h2 className="text-lg font-semibold">Account settings</h2>{['Addresses', 'Orders & bookings', 'Seller dashboard', 'Provider dashboard', 'Notifications', 'Sign in / Onboarding'].map(item => <button key={item} onClick={() => onSettings(item)} className={`${link} flex w-full items-center justify-between border-b border-[#e0e6dc] text-left`}>{item}<span aria-hidden="true">→</span></button>)}</div>
      </div>}
    </div>
  </section>;
}
