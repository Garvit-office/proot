'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { canOfferCare, isAdmin, rupees, type Booking, type CareService, type Order, type Product } from '@proot/shared';
import { RequireRole } from '../../../components/AdminShell';
import { api, useApiError } from '../../../lib/session';
import { FlashMessage, Segmented, TableState, Thumb, type Flash } from '../../../lib/ui';

type Tab = 'products' | 'services' | 'orders' | 'bookings';

export default function PartnerCommercePage() {
  return <RequireRole allowed={(role) => isAdmin(role) || canOfferCare(role)}><PartnerCommerce /></RequireRole>;
}

function PartnerCommerce() {
  const describe = useApiError();
  const [tab, setTab] = useState<Tab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<CareService[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState<Flash>(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.listProducts({ mine: true, limit: 100 }),
      api.listServices({ mine: true }),
      api.listSellingOrders(),
      api.listProviderBookings(),
    ]).then(([p, s, o, b]) => {
      setProducts(p.items);
      setServices(s);
      setOrders(o);
      setBookings(b);
    }).catch((err) => setFlash({ tone: 'error', text: describe(err) })).finally(() => setLoading(false));
  };
  useEffect(load, [describe]);

  async function submitProductEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFlash(null);
    try {
      await api.createProduct({
        title: String(form.get('title') ?? ''),
        description: String(form.get('description') ?? ''),
        category: form.get('category') as 'Food',
        condition: 'New',
        pricePaise: Number(form.get('price')) * 100,
        stock: Number(form.get('stock') || 1),
        status: 'ACTIVE',
        images: [],
        city: String(form.get('city') ?? ''),
      });
      setFlash({ tone: 'good', text: 'Product submitted for approval.' });
      event.currentTarget.reset();
      load();
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    }
  }

  async function submitService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFlash(null);
    try {
      await api.createService({
        title: String(form.get('title') ?? ''),
        description: String(form.get('description') ?? ''),
        category: form.get('category') as 'Walk',
        pricePaise: Number(form.get('price')) * 100,
        durationMin: Number(form.get('duration') || 60),
        isActive: true,
      });
      setFlash({ tone: 'good', text: 'Care service submitted for approval.' });
      event.currentTarget.reset();
      load();
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    }
  }

  async function updateBooking(id: string, status: 'CONFIRMED' | 'DECLINED' | 'COMPLETED') {
    setFlash(null);
    try {
      await api.setBookingStatus(id, status);
      setFlash({ tone: 'good', text: `Booking ${status.toLowerCase()}.` });
      load();
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    }
  }

  async function updateOrder(id: string, status: 'SHIPPED' | 'DELIVERED' | 'CANCELLED') {
    setFlash(null);
    try {
      await api.setOrderStatus(id, status);
      setFlash({ tone: 'good', text: `Order ${status.toLowerCase()}.` });
      load();
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    }
  }

  return (
    <>
      <header className="header-row"><div><p className="eyebrow">Partner workspace</p><h1>Commerce & care</h1></div></header>
      <Segmented<Tab> label="Partner section" value={tab} onChange={setTab} options={[
        { value: 'products', label: 'Products' }, { value: 'services', label: 'Care services' },
        { value: 'orders', label: 'Orders' }, { value: 'bookings', label: 'Bookings' },
      ]} />
      <FlashMessage flash={flash} />

      {tab === 'products' && (
        <>
          <form className="panel form-panel" onSubmit={submitProductEvent}>
            <div className="panel-head"><h2>New product</h2></div>
            <div className="form-grid">
              <label className="field wide-2">Title<input name="title" required minLength={2} maxLength={120} /></label>
              <label className="field">Category<select name="category"><option>Food</option><option>Toys</option><option>Care</option><option>Home</option><option>Accessories</option><option>Health</option></select></label>
              <label className="field">Price (₹)<input name="price" type="number" min="1" step="0.01" required /></label>
              <label className="field">Stock<input name="stock" type="number" min="0" defaultValue="1" required /></label>
              <label className="field">City<input name="city" maxLength={80} /></label>
              <label className="field wide-2">Description<textarea name="description" rows={3} maxLength={4000} /></label>
            </div>
            <div className="form-actions"><button className="button" disabled={loading}>Submit for approval</button></div>
          </form>
          <div className="panel"><div className="panel-head"><h2>My products</h2></div><table><thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead><tbody>
            {products.map((item) => <tr key={item.id}><td className="strong"><Thumb src={item.images[0]} alt={item.title} /> {item.title}</td><td>{rupees(item.pricePaise)}</td><td>{item.stock}</td><td><span className={`pill ${item.approvalStatus === 'APPROVED' ? 'good' : item.approvalStatus === 'REJECTED' ? 'bad' : 'warn'}`}>{item.approvalStatus ?? 'PENDING'}</span></td></tr>)}
            <TableState cols={4} loading={loading} error="" hasRows={products.length > 0} empty="No products yet." onRetry={load} />
          </tbody></table></div>
        </>
      )}
      {tab === 'services' && (
        <>
          <form className="panel form-panel" onSubmit={submitService}>
            <div className="panel-head"><h2>New care service</h2></div>
            <div className="form-grid">
              <label className="field wide-2">Title<input name="title" required minLength={2} maxLength={120} /></label>
              <label className="field">Category<select name="category"><option>Walk</option><option>Groom</option><option>Vet</option><option>Train</option><option>Sit</option></select></label>
              <label className="field">Price (₹)<input name="price" type="number" min="1" step="0.01" required /></label>
              <label className="field">Duration (minutes)<input name="duration" type="number" min="10" max="1440" defaultValue="60" required /></label>
              <label className="field wide-2">Description<textarea name="description" rows={3} maxLength={4000} /></label>
            </div>
            <div className="form-actions"><button className="button" disabled={loading}>Submit for approval</button></div>
          </form>
          <div className="panel"><div className="panel-head"><h2>My care services</h2></div><table><thead><tr><th>Service</th><th>Category</th><th>Price</th><th>Status</th></tr></thead><tbody>
            {services.map((item) => <tr key={item.id}><td className="strong">{item.title}</td><td>{item.category}</td><td>{rupees(item.pricePaise)}</td><td><span className={`pill ${item.approvalStatus === 'APPROVED' ? 'good' : item.approvalStatus === 'REJECTED' ? 'bad' : 'warn'}`}>{item.approvalStatus ?? 'PENDING'}</span></td></tr>)}
            <TableState cols={4} loading={loading} error="" hasRows={services.length > 0} empty="No care services yet." onRetry={load} />
          </tbody></table></div>
        </>
      )}
      {tab === 'orders' && <div className="panel"><div className="panel-head"><h2>Incoming orders</h2></div><table><thead><tr><th>Order</th><th>Buyer</th><th>Total</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>
        {orders.map((order) => <tr key={order.id}><td className="strong">{order.id.slice(0, 8)}</td><td>{order.buyer.name}</td><td>{rupees(order.totalPaise)}</td><td>{order.status}</td><td className="row-actions"><div className="inline-actions">
          {order.status === 'PAID' && <button className="button ghost" onClick={() => updateOrder(order.id, 'SHIPPED')}>Mark shipped</button>}
          {(order.status === 'PAID' || order.status === 'SHIPPED') && <button className="button ghost" onClick={() => updateOrder(order.id, 'DELIVERED')}>Mark delivered</button>}
          {(order.status === 'PAID' || order.status === 'PENDING_PAYMENT') && <button className="button ghost danger" onClick={() => updateOrder(order.id, 'CANCELLED')}>Cancel</button>}
        </div></td></tr>)}
        <TableState cols={5} loading={loading} error="" hasRows={orders.length > 0} empty="No incoming orders." onRetry={load} />
      </tbody></table></div>}
      {tab === 'bookings' && <div className="panel"><div className="panel-head"><h2>Incoming bookings</h2></div><table><thead><tr><th>Service</th><th>Customer</th><th>When</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>
        {bookings.map((item) => <tr key={item.id}><td className="strong">{item.service.title}</td><td>{item.customer.name}</td><td>{new Date(item.startsAt).toLocaleString()}</td><td>{item.status}</td><td className="row-actions"><div className="inline-actions">
          {item.status === 'REQUESTED' && <><button className="button ghost" onClick={() => updateBooking(item.id, 'CONFIRMED')}>Confirm</button><button className="button ghost danger" onClick={() => updateBooking(item.id, 'DECLINED')}>Decline</button></>}
          {item.status === 'CONFIRMED' && <button className="button ghost" onClick={() => updateBooking(item.id, 'COMPLETED')}>Complete</button>}
        </div></td></tr>)}
        <TableState cols={5} loading={loading} error="" hasRows={bookings.length > 0} empty="No incoming bookings." onRetry={load} />
      </tbody></table></div>}
    </>
  );
}
