import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MiloFace } from './MiloWorld';

const input = 'mt-2 min-h-12 w-full rounded-xl border border-[#c9d7d5] bg-white px-4 text-sm text-[#153640] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b4958]';
const primary = 'min-h-12 w-full rounded-full bg-[#1b4958] px-5 text-sm font-semibold text-white hover:bg-[#153640] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b4958]';
const secondary = 'min-h-11 rounded-lg px-2 text-sm font-semibold text-[#1b4958] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2';
const titles = ['Sign in to Proot', 'Verify your mobile', 'Add your email', 'Verify your email', 'Tell us about your pet', 'You’re ready to explore'];
const demoCode = '123456';

export default function Onboarding({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pet, setPet] = useState('');
  const [species, setSpecies] = useState('Dog');
  const [birthday, setBirthday] = useState('');
  const [more, setMore] = useState(false);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const otp = step === 1 || step === 3;
  useEffect(() => { title.current?.focus(); }, [step]);
  const move = (next: number) => { setStep(next); setCode(''); setError(false); setMessage(''); };
  const advance = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otp && code !== demoCode) { setError(true); setMessage('That code doesn’t match. Try 123456.'); return; }
    if (step === 4 && !pet.trim()) { setError(true); setMessage('Enter your pet’s name, or choose Set up later.'); return; }
    move(step + 1);
  };
  const phase = step < 2 ? 0 : step < 4 ? 1 : 2;
  return <main className="min-h-dvh bg-[#fcf5eb] px-5 pb-8 pt-3 font-sans text-[#153640] sm:pb-12 sm:pt-6">
    <div className="mx-auto max-w-[480px]">
      <div className="flex items-center justify-between gap-2"><button type="button" onClick={() => step ? move(step - 1) : onExit()} className={secondary}>{step ? '← Back' : '← Back to Proot'}</button><span className="rounded-full border border-[#e5d8c8] bg-[#fffdf8] px-3 py-1 text-xs font-semibold">Demo</span></div>
      <div className="grid min-h-[138px] place-items-center py-2">
        {logoFailed ? <p className="text-center text-4xl font-bold tracking-wide text-[#1b4958]">PROOT<span className="mt-2 block text-sm tracking-[.2em] text-[#964621]">PET CARE</span></p> : <img src={`${import.meta.env.BASE_URL}proot-logo.png`} alt="Proot Pet Care" width={320} height={160} className="h-auto w-64 max-w-full object-contain sm:w-80" onError={() => setLogoFailed(true)} />}
      </div>
      <div className="rounded-[28px] border border-[#e9ddd0] bg-[#fffdf8] px-5 py-6 shadow-[0_16px_45px_rgba(27,73,88,.08)] sm:p-8">
        <ol aria-label="Onboarding progress" className="mb-6 grid grid-cols-3 gap-1.5">{['Mobile', 'Email', 'Pet profile'].map((label, i) => <li key={label} aria-current={i === phase ? 'step' : undefined} className={`rounded-xl px-2 py-2 text-center text-xs font-semibold ${i === phase ? 'bg-[#1b4958] text-white' : 'bg-[#eaf1ed] text-[#43636b]'}`}>{i < phase || step === 5 ? '✓ ' : ''}{label}</li>)}</ol>
        <h1 tabIndex={-1} ref={title} className="text-3xl font-semibold tracking-tight">{titles[step]}</h1>
        <p className="mt-2 wrap-break-word text-sm leading-6 text-[#43636b]">{['Start with your mobile number. You’ll confirm it before adding your email.', `Enter the verification code for +91 ${phone}.`, 'Next, add the email address you want to use with Proot.', `Enter the verification code for ${email}.`, 'Give your pet a name to start. You can add the rest later.', pet.trim() ? `${pet.trim()}’s setup preview is complete.` : 'You can set up a pet profile later.'][step]}</p>
        {step < 5 ? <form key={step} onSubmit={advance} className="mt-6 space-y-4">
          {step === 0 && <label className="block text-sm font-semibold">Mobile number <span className="text-[#43636b]">(+91)</span><input className={input} required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={phone} onChange={event => setPhone(event.target.value.replace(/\D/g, ''))} placeholder="10-digit sample number" /></label>}
          {step === 2 && <label className="block text-sm font-semibold">Email address<input className={input} required type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></label>}
          {otp && <><label className="block text-sm font-semibold">Six-digit code<input className={`${input} tracking-[.2em]`} required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} aria-invalid={error} aria-describedby="demo-otp-help" onChange={event => { setCode(event.target.value.replace(/\D/g, '')); setError(false); setMessage(''); }} /></label><p id="demo-otp-help" className="rounded-xl bg-[#e7efeb] p-3 text-sm">Use <strong>{demoCode}</strong> for this preview. No code was sent.</p><button type="button" className={secondary} onClick={() => { setCode(''); setError(false); setMessage('Demo code refreshed: 123456. Nothing was sent.'); }}>Resend demo code</button></>}
          {step === 4 && <div className="space-y-3 rounded-[24px] border border-[#e0e8df] bg-[#edf3eb] p-4"><MiloFace className="size-12" /><label className="block text-sm font-semibold">Pet’s name<input className={input} value={pet} maxLength={40} onChange={event => { setPet(event.target.value); setError(false); setMessage(''); }} placeholder="e.g. Milo" /></label><button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={secondary}>{more ? 'Hide optional details' : 'Set up more profile details'}</button>{more && <div className="grid gap-3 sm:grid-cols-2"><label className="min-w-0 text-sm font-semibold">Pet type<select className={input} value={species} onChange={event => setSpecies(event.target.value)}><option>Dog</option><option>Cat</option><option>Other</option></select></label><label className="min-w-0 text-sm font-semibold">Birthday (optional)<input type="date" className={input} max={new Date().toISOString().slice(0, 10)} value={birthday} onChange={event => setBirthday(event.target.value)} /></label></div>}</div>}
          {message && <p role={error ? 'alert' : 'status'} className={`text-sm ${error ? 'text-[#9c3328]' : 'text-[#315849]'}`}>{message}</p>}
          <button className={primary}>{otp ? 'Verify code' : step === 4 ? 'Finish setup' : step === 0 ? 'Continue with mobile' : 'Continue with email'}</button>
          {step === 4 && <button type="button" className={`${secondary} w-full`} onClick={() => { setPet(''); move(5); }}>Set up later</button>}
        </form> : <button type="button" onClick={onExit} className={`${primary} mt-6`}>Open Tracker</button>}
      </div>
      <p className="mx-auto mt-4 max-w-sm text-center text-sm text-[#43636b]">Preview only. No codes are sent and no account is created.</p>
    </div>
  </main>;
}
