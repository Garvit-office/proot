'use client';

import { useEffect, useState } from 'react';
import { isAdmin, type ApprovalStatus, type CareService, type EventRecord, type Product, type VetProfile } from '@proot/shared';
import { RequireRole } from '../../components/AdminShell';
import { api, useApiError } from '../../lib/session';
import { FlashMessage, Segmented, TableState, Thumb, type Flash } from '../../lib/ui';

type Tab = 'products' | 'services' | 'vets' | 'events';

export default function ApprovalsPage() {
  return <RequireRole allowed={isAdmin}><Approvals /></RequireRole>;
}

function Approvals() {
  const describe = useApiError();
  const [tab, setTab] = useState<Tab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<CareService[]>([]);
  const [vets, setVets] = useState<VetProfile[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash>(null);

  const load = () => {
    setLoading(true);
    api.adminApprovals()
      .then((result) => {
        setProducts(result.products);
        setServices(result.services);
        setVets(result.vets);
        setEvents(result.events);
        setError('');
      })
      .catch((err) => setError(describe(err)))
      .finally(() => setLoading(false));
  };
  useEffect(load, [describe]);

  async function review(kind: 'product' | 'service' | 'vet' | 'event', id: string, name: string, status: ApprovalStatus) {
    if (!window.confirm(`${status === 'APPROVED' ? 'Approve' : 'Reject'} "${name}"?`)) return;
    setPending(id);
    setFlash(null);
    try {
      await api.reviewApproval(kind, id, status);
      if (kind === 'product') setProducts((rows) => rows.filter((row) => row.id !== id));
      if (kind === 'service') setServices((rows) => rows.filter((row) => row.id !== id));
      if (kind === 'vet') setVets((rows) => rows.filter((row) => row.id !== id));
      if (kind === 'event') setEvents((rows) => rows.filter((row) => row.id !== id));
      setFlash({ tone: 'good', text: `${name} ${status === 'APPROVED' ? 'approved' : 'rejected'}.` });
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    } finally {
      setPending(null);
    }
  }

  const labels = { products: 'Products', services: 'Care services', vets: 'Vet doctors', events: 'Events' };

  return (
    <>
      <header className="header-row"><div><p className="eyebrow">Partner operations</p><h1>Approval queue</h1></div></header>
      <Segmented<Tab> label="Approval type" value={tab} onChange={setTab} options={[
        { value: 'products', label: 'Products' }, { value: 'services', label: 'Care services' },
        { value: 'vets', label: 'Vet doctors' }, { value: 'events', label: 'Events' },
      ]} />
      <FlashMessage flash={flash} />
      {error && <p className="alert" role="alert">{error} <button className="button ghost" onClick={load}>Try again</button></p>}

      <div className="panel">
        <div className="panel-head"><h2>{labels[tab]}</h2><button className="button ghost" onClick={load} disabled={loading}>Refresh</button></div>
        {tab === 'products' && (
          <table><thead><tr><th>Product</th><th>Seller</th><th>Price</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>
            {products.map((item) => <tr key={item.id}>
              <td className="strong"><div className="cell-media"><Thumb src={item.images[0]} alt={item.title} /><div>{item.title}<small className="sub">{item.category}</small></div></div></td>
              <td>{item.seller.name}</td><td>{item.pricePaise / 100}</td><td><span className="pill warn">PENDING</span></td>
              <td className="row-actions"><div className="inline-actions">
                <button className="button ghost" disabled={pending === item.id} onClick={() => review('product', item.id, item.title, 'APPROVED')}>Approve</button>
                <button className="button ghost danger" disabled={pending === item.id} onClick={() => review('product', item.id, item.title, 'REJECTED')}>Reject</button>
              </div></td>
            </tr>)}
            <TableState cols={5} loading={loading} error={error} hasRows={products.length > 0} empty="No pending products." onRetry={load} />
          </tbody></table>
        )}
        {tab === 'services' && (
          <table><thead><tr><th>Service</th><th>Provider</th><th>Category</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>
            {services.map((item) => <tr key={item.id}>
              <td className="strong"><div className="cell-media"><Thumb src={item.imageUrl} alt={item.title} /><div>{item.title}</div></div></td>
              <td>{item.provider.name}</td><td>{item.category}</td><td><span className="pill warn">PENDING</span></td>
              <td className="row-actions"><div className="inline-actions">
                <button className="button ghost" disabled={pending === item.id} onClick={() => review('service', item.id, item.title, 'APPROVED')}>Approve</button>
                <button className="button ghost danger" disabled={pending === item.id} onClick={() => review('service', item.id, item.title, 'REJECTED')}>Reject</button>
              </div></td>
            </tr>)}
            <TableState cols={5} loading={loading} error={error} hasRows={services.length > 0} empty="No pending care services." onRetry={load} />
          </tbody></table>
        )}
        {tab === 'vets' && (
          <table><thead><tr><th>Clinic</th><th>Doctor</th><th>License</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>
            {vets.map((item) => <tr key={item.id}>
              <td className="strong">{item.clinicName}<small className="sub">{item.qualifications}</small></td>
              <td>{item.providerId}</td><td>{item.licenseNumber}</td><td><span className="pill warn">PENDING</span></td>
              <td className="row-actions"><div className="inline-actions">
                <button className="button ghost" disabled={pending === item.id} onClick={() => review('vet', item.id, item.clinicName, 'APPROVED')}>Approve</button>
                <button className="button ghost danger" disabled={pending === item.id} onClick={() => review('vet', item.id, item.clinicName, 'REJECTED')}>Reject</button>
              </div></td>
            </tr>)}
            <TableState cols={5} loading={loading} error={error} hasRows={vets.length > 0} empty="No pending vet profiles." onRetry={load} />
          </tbody></table>
        )}
        {tab === 'events' && (
          <table><thead><tr><th>Event</th><th>Manager</th><th>When</th><th>RSVPs</th><th aria-label="Actions" /></tr></thead><tbody>
            {events.map((item) => <tr key={item.id}>
              <td className="strong">{item.title}<small className="sub">{item.location}</small></td>
              <td>{item.managerName ?? '—'}</td><td>{new Date(item.startsAt).toLocaleString()}</td><td>{item.rsvpCount}</td>
              <td className="row-actions"><div className="inline-actions">
                <button className="button ghost" disabled={pending === item.id} onClick={() => review('event', item.id, item.title, 'APPROVED')}>Approve</button>
                <button className="button ghost danger" disabled={pending === item.id} onClick={() => review('event', item.id, item.title, 'REJECTED')}>Reject</button>
              </div></td>
            </tr>)}
            <TableState cols={5} loading={loading} error={error} hasRows={events.length > 0} empty="No pending events." onRetry={load} />
          </tbody></table>
        )}
      </div>
    </>
  );
}
