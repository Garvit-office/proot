'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { canOfferCare, isAdmin, type Booking, type VetProfile } from '@proot/shared';
import { RequireRole } from '../../../components/AdminShell';
import { api, useApiError } from '../../../lib/session';
import { FlashMessage, TableState, type Flash } from '../../../lib/ui';

export default function VetPartnerPage() {
  return <RequireRole allowed={(role) => isAdmin(role) || canOfferCare(role)}><VetPartner /></RequireRole>;
}

function VetPartner() {
  const describe = useApiError();
  const [profile, setProfile] = useState<VetProfile | null>(null);
  const [appointments, setAppointments] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<Flash>(null);

  const load = () => {
    setLoading(true);
    Promise.all([api.getVetProfile(), api.listProviderBookings()])
      .then(([vet, bookings]) => {
        setProfile(vet);
        setAppointments(bookings.filter((booking) => booking.service.category === 'Vet'));
      })
      .catch((err) => setFlash({ tone: 'error', text: describe(err) }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [describe]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFlash(null);
    try {
      const saved = await api.upsertVetProfile({
        clinicName: String(form.get('clinicName') ?? ''),
        description: String(form.get('description') ?? ''),
        qualifications: String(form.get('qualifications') ?? ''),
        licenseNumber: String(form.get('licenseNumber') ?? ''),
        city: String(form.get('city') ?? ''),
        phone: String(form.get('phone') ?? ''),
      });
      setProfile(saved);
      setFlash({ tone: 'good', text: 'Vet profile submitted for approval.' });
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    }
  }

  async function updateStatus(id: string, status: 'CONFIRMED' | 'COMPLETED' | 'DECLINED') {
    setFlash(null);
    try {
      await api.setBookingStatus(id, status);
      setFlash({ tone: 'good', text: `Appointment ${status.toLowerCase()}.` });
      load();
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    }
  }

  return (
    <>
      <header className="header-row"><div><p className="eyebrow">Vet partner</p><h1>Profile & appointments</h1></div></header>
      <FlashMessage flash={flash} />
      <form className="panel form-panel" onSubmit={submit}>
        <div className="panel-head"><h2>Vet doctor profile</h2>{profile && <span className={`pill ${profile.approvalStatus === 'APPROVED' ? 'good' : profile.approvalStatus === 'REJECTED' ? 'bad' : 'warn'}`}>{profile.approvalStatus}</span>}</div>
        <div className="form-grid">
          <label className="field wide-2">Clinic name<input name="clinicName" required defaultValue={profile?.clinicName ?? ''} maxLength={120} /></label>
          <label className="field">License number<input name="licenseNumber" required defaultValue={profile?.licenseNumber ?? ''} maxLength={80} /></label>
          <label className="field">Phone<input name="phone" defaultValue={profile?.phone ?? ''} maxLength={20} /></label>
          <label className="field">City<input name="city" defaultValue={profile?.city ?? ''} maxLength={80} /></label>
          <label className="field wide-2">Qualifications<textarea name="qualifications" rows={3} defaultValue={profile?.qualifications ?? ''} maxLength={500} /></label>
          <label className="field wide">Description<textarea name="description" rows={4} defaultValue={profile?.description ?? ''} maxLength={2000} /></label>
        </div>
        <div className="form-actions"><button className="button" disabled={loading}>Submit for approval</button></div>
      </form>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head"><h2>Incoming appointments</h2></div>
        <table><thead><tr><th>Appointment</th><th>Customer</th><th>When</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>
          {appointments.map((item) => <tr key={item.id}>
            <td className="strong">{item.service.title}<small className="sub">{item.pet?.name ?? 'No pet selected'}</small></td>
            <td>{item.customer.name}</td><td>{new Date(item.startsAt).toLocaleString()}</td><td>{item.status}</td>
            <td className="row-actions"><div className="inline-actions">
              {item.status === 'REQUESTED' && <><button className="button ghost" onClick={() => updateStatus(item.id, 'CONFIRMED')}>Confirm</button><button className="button ghost danger" onClick={() => updateStatus(item.id, 'DECLINED')}>Decline</button></>}
              {item.status === 'CONFIRMED' && <button className="button ghost" onClick={() => updateStatus(item.id, 'COMPLETED')}>Complete</button>}
            </div></td>
          </tr>)}
          <TableState cols={5} loading={loading} error="" hasRows={appointments.length > 0} empty="No incoming appointments." onRetry={load} />
        </tbody></table>
      </div>
    </>
  );
}
