'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { canManageEvents, isAdmin, type EventRecord } from '@proot/shared';
import { RequireRole } from '../../../components/AdminShell';
import { api, useApiError } from '../../../lib/session';
import { FlashMessage, TableState, type Flash } from '../../../lib/ui';

export default function PartnerEventsPage() {
  return <RequireRole allowed={(role) => isAdmin(role) || canManageEvents(role)}><PartnerEvents /></RequireRole>;
}

function PartnerEvents() {
  const describe = useApiError();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<Flash>(null);

  const load = () => {
    setLoading(true);
    api.listEvents()
      .then((result) => setEvents(result.manageable))
      .catch((err) => setFlash({ tone: 'error', text: describe(err) }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [describe]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const startsAt = new Date(String(form.get('startsAt') ?? ''));
    setFlash(null);
    try {
      await api.createEvent({
        title: String(form.get('title') ?? ''),
        description: String(form.get('description') ?? ''),
        location: String(form.get('location') ?? ''),
        startsAt: startsAt.toISOString(),
        capacity: Number(form.get('capacity') || 0),
        published: true,
      });
      setFlash({ tone: 'good', text: 'Event submitted for approval.' });
      event.currentTarget.reset();
      load();
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    }
  }

  return (
    <>
      <header className="header-row"><div><p className="eyebrow">Event partner</p><h1>Events & RSVPs</h1></div></header>
      <FlashMessage flash={flash} />
      <form className="panel form-panel" onSubmit={submit}>
        <div className="panel-head"><h2>New event</h2></div>
        <div className="form-grid">
          <label className="field wide-2">Title<input name="title" required minLength={1} maxLength={100} /></label>
          <label className="field">Location<input name="location" required maxLength={160} /></label>
          <label className="field">Starts at<input name="startsAt" type="datetime-local" required /></label>
          <label className="field">Capacity (0 = unlimited)<input name="capacity" type="number" min="0" max="10000" defaultValue="0" /></label>
          <label className="field wide-2">Description<textarea name="description" rows={4} required maxLength={2000} /></label>
        </div>
        <div className="form-actions"><button className="button" disabled={loading}>Submit for approval</button></div>
      </form>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head"><h2>Managed events</h2></div>
        <table><thead><tr><th>Event</th><th>When</th><th>Approval</th><th>RSVPs</th></tr></thead><tbody>
          {events.map((item) => <tr key={item.id}>
            <td className="strong">{item.title}<small className="sub">{item.location}</small></td>
            <td>{new Date(item.startsAt).toLocaleString()}</td>
            <td><span className={`pill ${item.approvalStatus === 'APPROVED' ? 'good' : item.approvalStatus === 'REJECTED' ? 'bad' : 'warn'}`}>{item.approvalStatus ?? 'PENDING'}</span></td>
            <td>{item.rsvpCount}</td>
          </tr>)}
          <TableState cols={4} loading={loading} error="" hasRows={events.length > 0} empty="No managed events." onRetry={load} />
        </tbody></table>
      </div>
    </>
  );
}
