'use client';

import { useCallback, useEffect, useState } from 'react';
import { isAdmin, type AdminReportRecord, type ContentReportStatus, type Page } from '@proot/shared';
import { RequireRole } from '../../components/AdminShell';
import { relative } from '../../lib/format';
import { api, useApiError } from '../../lib/session';
import { FlashMessage, Pager, TableState, type Flash } from '../../lib/ui';

const STATUSES: ContentReportStatus[] = ['PENDING', 'REVIEWED', 'ACTIONED', 'DISMISSED'];
const TONE: Record<ContentReportStatus, string> = {
  PENDING: 'warn',
  REVIEWED: 'brand',
  ACTIONED: 'good',
  DISMISSED: '',
};

export default function ReportsPage() {
  return <RequireRole allowed={isAdmin}><Reports /></RequireRole>;
}

function Reports() {
  const describe = useApiError();
  const [status, setStatus] = useState<ContentReportStatus | ''>('PENDING');
  const [page, setPage] = useState<Page<AdminReportRecord>>();
  const [items, setItems] = useState<AdminReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(0);
  const limit = 50;
  const [pending, setPending] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash>(null);

  const load = useCallback(() => {
    setLoading(true);
    api.adminReports({ ...(status ? { status } : {}), limit, offset })
      .then((result) => {
        setPage(result);
        setItems(result.items);
        setError('');
      })
      .catch((err) => setError(describe(err)))
      .finally(() => setLoading(false));
  }, [describe, limit, offset, status]);

  useEffect(load, [load]);

  async function resolve(report: AdminReportRecord, next: 'REVIEWED' | 'ACTIONED' | 'DISMISSED') {
    const label = next === 'DISMISSED' ? 'dismiss' : next.toLowerCase();
    if (!window.confirm(`${label[0].toUpperCase()}${label.slice(1)} this ${report.targetType.toLowerCase()} report?`)) return;
    setPending(report.id);
    setFlash(null);
    try {
      const saved = await api.resolveReport(report.id, next);
      setItems((rows) => rows.map((row) => (row.id === report.id ? saved : row)));
      setFlash({ tone: 'good', text: `Report ${label === 'dismiss' ? 'dismissed' : `marked ${label}`}.` });
      if (status) load();
    } catch (err) {
      setFlash({ tone: 'error', text: describe(err) });
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <header className="header-row">
        <div>
          <p className="eyebrow">Moderation</p>
          <h1>UGC reports</h1>
        </div>
      </header>

      <div className="toolbar">
        <select
          value={status}
          onChange={(e) => {
            setOffset(0);
            setStatus(e.target.value as ContentReportStatus | '');
          }}
          aria-label="Filter reports"
        >
          <option value="">All statuses</option>
          {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <button className="button ghost" onClick={load} disabled={loading}>Refresh</button>
      </div>

      <FlashMessage flash={flash} />
      {error && items.length > 0 && <p className="alert" role="alert">{error}</p>}

      <div className="panel">
        <div className="panel-head">
          <h2>Reports</h2>
          <span className="count">{page ? `${page.total} total` : 'Loading…'}</span>
        </div>
        <table>
          <thead><tr><th>Reporter</th><th>Target</th><th>Reason</th><th>Status</th><th>Submitted</th><th aria-label="Actions" /></tr></thead>
          <tbody>
            {items.map((report) => (
              <tr key={report.id}>
                <td className="strong">
                  {report.reporterName ?? 'Unknown'}
                  {report.reporterEmail && <small className="sub">{report.reporterEmail}</small>}
                </td>
                <td className="strong">
                  {report.targetType}
                  <small className="sub">{report.targetId}</small>
                </td>
                <td>
                  <strong>{report.reason}</strong>
                  {report.details && <small className="sub">{report.details}</small>}
                  {report.reviewerName && <small className="sub">Reviewed by {report.reviewerName}</small>}
                </td>
                <td><span className={`pill ${TONE[report.status]}`}>{report.status}</span></td>
                <td className="muted" title={new Date(report.createdAt).toLocaleString()}>{relative(report.createdAt)}</td>
                <td className="row-actions">
                  <div className="inline-actions">
                    {report.status !== 'DISMISSED' && (
                      <button className="button ghost" disabled={pending === report.id} onClick={() => resolve(report, 'REVIEWED')}>Review</button>
                    )}
                    {report.status !== 'ACTIONED' && (
                      <button className="button ghost" disabled={pending === report.id} onClick={() => resolve(report, 'ACTIONED')}>Action</button>
                    )}
                    {report.status !== 'DISMISSED' && (
                      <button className="button ghost danger" disabled={pending === report.id} onClick={() => resolve(report, 'DISMISSED')}>Dismiss</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            <TableState cols={6} loading={loading} error={error} hasRows={items.length > 0} empty="No reports match." onRetry={load} />
          </tbody>
        </table>
        {page && <Pager total={page.total} limit={page.limit} offset={page.offset} onChange={setOffset} loading={loading} />}
      </div>
    </>
  );
}
