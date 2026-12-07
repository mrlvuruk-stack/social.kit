'use client';

import { useState } from 'react';
import type { Inquiry, InquiryStatus } from '@/lib/db/types';

export function AdminInquiriesTable({ initialInquiries }: { initialInquiries: Inquiry[] }) {
  const [inquiries, setInquiries] = useState(initialInquiries);

  async function updateStatus(id: string, status: InquiryStatus) {
    const res = await fetch('/api/admin/inquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      <div>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Project Inquiries</h1>
        <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-2xs)' }}>
          Incoming client briefs submitted through the public SOLVARK portfolio form.
        </p>
      </div>

      {inquiries.length === 0 ? (
        <div className="panel">
          <p style={{ color: 'var(--color-ink-2)' }}>No project inquiries recorded yet.</p>
        </div>
      ) : (
        <div className="panel data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Contact</th>
                <th>Track &amp; Budget</th>
                <th>Brief</th>
                <th>Status</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {inquiries.map((inq) => (
                <tr key={inq.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{inq.name}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)' }}>{inq.email}</div>
                    {inq.company && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>{inq.company}</div>}
                  </td>
                  <td>
                    <div>{inq.project_type}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>{inq.budget_range || 'Unspecified'}</div>
                  </td>
                  <td style={{ maxWidth: 360 }}>{inq.message}</td>
                  <td>
                    <select
                      aria-label={`Status for inquiry from ${inq.name}`}
                      className="field__select"
                      style={{ minHeight: 34, fontSize: 'var(--text-xs)' }}
                      value={inq.status}
                      onChange={(e) => updateStatus(inq.id, e.target.value as InquiryStatus)}
                    >
                      <option value="NEW">New</option>
                      <option value="REVIEWED">Reviewed</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </td>
                  <td className="num" style={{ color: 'var(--color-muted)', fontSize: 'var(--text-xs)' }}>{inq.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
