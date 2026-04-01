import { useEffect, useState } from 'react'
import api from '../api/axios'
import './Customers.css'

const METHOD_LABELS = { TT: 'Telegraphic Transfer', LC: 'Letter of Credit' }

export default function Payments() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading]   = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]   = useState(null)

  const load = () => {
    setLoading(true)
    api.get('/payments/')
      .then(r => setPayments(r.data.results ?? r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this payment?')) return
    await api.delete(`/payments/${id}/`)
    load()
  }

  const totalConfirmed = payments
    .filter(p => p.status === 'confirmed')
    .reduce((s, p) => s + Number(p.amount), 0)

  return (
    <div className="customers-page">
      <div className="page-header">
        <div>
          <h1>Payments</h1>
          <span className="page-sub">
            {payments.length} total ·{' '}
            <span style={{color:'var(--success)'}}>
              ${totalConfirmed.toLocaleString()} confirmed
            </span>
          </span>
        </div>
        <button className="btn-primary"
          onClick={() => { setEditing(null); setShowModal(true) }}>
          + Record Payment
        </button>
      </div>

      <div className="card table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th><th>Order</th><th>Amount</th>
              <th>Method</th><th>Type</th><th>Status</th>
              <th>Date</th><th>Notes</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="empty">Loading…</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={9} className="empty">No payments yet</td></tr>
            ) : payments.map(p => (
              <tr key={p.id}>
                <td style={{color:'var(--text-muted)'}}>{p.id}</td>
                <td><strong style={{color:'var(--gold)'}}>#{p.order}</strong></td>
                <td><strong>${Number(p.amount).toLocaleString()}</strong></td>
                <td style={{fontSize:12,color:'var(--text-muted)'}}>
                  {METHOD_LABELS[p.method] ?? p.method}
                </td>
                <td><span className="badge badge-currency">{p.type}</span></td>
                <td><StatusBadge status={p.status} /></td>
                <td style={{color:'var(--text-muted)',fontSize:12}}>
                  {new Date(p.created_at).toLocaleDateString()}
                </td>
                <td style={{color:'var(--text-muted)',fontSize:12,maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                  {p.notes || '—'}
                </td>
                <td className="actions">
                  <button className="btn-ghost btn-sm"
                    onClick={() => { setEditing(p); setShowModal(true) }}>Edit</button>
                  <button className="btn-danger btn-sm"
                    onClick={() => handleDelete(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <PaymentModal
          payment={editing}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); load() }}
        />
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const map = {
    confirmed: 'badge-delivered',
    pending:   'badge-pending',
    failed:    'badge-cancelled',
  }
  return <span className={`badge ${map[status] ?? ''}`}>{status}</span>
}

const EMPTY = { order:'', amount:'', method:'TT', type:'Full', status:'pending', notes:'' }

function PaymentModal({ payment, onClose, onSaved }) {
  const [orders, setOrders] = useState([])
  const [form, setForm]     = useState(payment ?? EMPTY)
  const [error, setError]   = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/orders/').then(r => setOrders(r.data.results ?? r.data))
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    setSaving(true); setError('')
    try {
      if (payment) await api.put(`/payments/${payment.id}/`, form)
      else         await api.post('/payments/', form)
      onSaved()
    } catch (e) {
      setError(JSON.stringify(e.response?.data || 'Error'))
    } finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{payment ? 'Edit Payment' : 'Record Payment'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="field full">
              <label>Order *</label>
              <select value={form.order} onChange={e => set('order', e.target.value)}>
                <option value="">— select order —</option>
                {orders.map(o => (
                  <option key={o.id} value={o.id}>
                    #{o.id} — {o.customer_name} (${Number(o.total_amount).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Amount *</label>
              <input type="number" step="0.01" value={form.amount}
                onChange={e => set('amount', e.target.value)} placeholder="0.00" />
            </div>
            <div className="field">
              <label>Method</label>
              <select value={form.method} onChange={e => set('method', e.target.value)}>
                <option value="TT">Telegraphic Transfer</option>
                <option value="LC">Letter of Credit</option>
              </select>
            </div>
            <div className="field">
              <label>Type</label>
              <select value={form.type} onChange={e => set('type', e.target.value)}>
                <option>Full</option>
                <option>Partial</option>
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
            <div className="field full">
              <label>Notes</label>
              <textarea rows={2} value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder="Reference number, bank details, etc." />
            </div>
          </div>
          {error && <div className="form-error">{error}</div>}
        </div>
        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : payment ? 'Save Changes' : 'Record Payment'}
          </button>
        </div>
      </div>
    </div>
  )
}