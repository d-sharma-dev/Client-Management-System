import { useEffect, useState } from 'react'
import api from '../api/axios'
import './Customers.css'
import './Shipments.css'

const STATUS_COLORS = {
  Pending:   'badge-pending',
  Shipped:   'badge-shipped',
  Delivered: 'badge-delivered',
}

export default function Shipments() {
  const [shipments, setShipments] = useState([])
  const [loading, setLoading]     = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]     = useState(null)

  const load = () => {
    setLoading(true)
    api.get('/shipments/')
      .then(r => setShipments(r.data.results ?? r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this shipment?')) return
    await api.delete(`/shipments/${id}/`)
    load()
  }

  return (
    <div className="customers-page">
      <div className="page-header">
        <div>
          <h1>Shipments</h1>
          <span className="page-sub">{shipments.length} total</span>
        </div>
        <button className="btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
          + New Shipment
        </button>
      </div>

      <div className="card table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order</th><th>Customer</th><th>Method</th>
              <th>Origin</th><th>Destination</th>
              <th>ETA</th><th>Tracking</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="empty">Loading…</td></tr>
            ) : shipments.length === 0 ? (
              <tr><td colSpan={9} className="empty">No shipments yet</td></tr>
            ) : shipments.map(s => (
              <tr key={s.id}>
                <td><strong style={{color:'var(--gold)'}}>#{s.order}</strong></td>
                <td>{s.order_ref}</td>
                <td>
                  <span className={`method-badge method-${s.method.toLowerCase()}`}>
                    {s.method === 'Air' ? '✈ Air' : '🚢 Sea'}
                  </span>
                </td>
                <td>{s.origin_port}</td>
                <td>{s.destination_port}</td>
                <td style={{color:'var(--text-muted)',fontSize:12}}>
                  {new Date(s.eta).toLocaleDateString()}
                </td>
                <td>
                  {s.tracking_ref
                    ? <code style={{color:'var(--gold)',fontSize:12}}>{s.tracking_ref}</code>
                    : <span style={{color:'var(--text-muted)'}}>—</span>}
                </td>
                <td>
                  <span className={`badge ${STATUS_COLORS[s.status] ?? ''}`}>{s.status}</span>
                </td>
                <td className="actions">
                  <button className="btn-ghost btn-sm"
                    onClick={() => { setEditing(s); setShowModal(true) }}>Edit</button>
                  <button className="btn-danger btn-sm" onClick={() => handleDelete(s.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <ShipmentModal
          shipment={editing}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); load() }}
        />
      )}
    </div>
  )
}

const EMPTY = {
  order: '', method: 'Sea', origin_port: '', destination_port: '',
  eta: '', status: 'Pending', tracking_ref: ''
}

function ShipmentModal({ shipment, onClose, onSaved }) {
  const [orders, setOrders] = useState([])
  const [form, setForm]     = useState(shipment ?? EMPTY)
  const [error, setError]   = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/orders/').then(r => setOrders(r.data.results ?? r.data))
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    setSaving(true); setError('')
    try {
      if (shipment) await api.put(`/shipments/${shipment.id}/`, form)
      else          await api.post('/shipments/', form)
      onSaved()
    } catch (e) {
      setError(JSON.stringify(e.response?.data || 'Error'))
    } finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{shipment ? 'Edit Shipment' : 'New Shipment'}</h2>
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
              <label>Method</label>
              <select value={form.method} onChange={e => set('method', e.target.value)}>
                <option>Sea</option>
                <option>Air</option>
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option>Pending</option>
                <option>Shipped</option>
                <option>Delivered</option>
              </select>
            </div>
            <div className="field">
              <label>Origin Port *</label>
              <input value={form.origin_port} onChange={e => set('origin_port', e.target.value)}
                placeholder="e.g. Mumbai, JNPT" />
            </div>
            <div className="field">
              <label>Destination Port *</label>
              <input value={form.destination_port}
                onChange={e => set('destination_port', e.target.value)}
                placeholder="e.g. Hamburg, Germany" />
            </div>
            <div className="field">
              <label>ETA *</label>
              <input type="date" value={form.eta} onChange={e => set('eta', e.target.value)} />
            </div>
            <div className="field">
              <label>Tracking Reference</label>
              <input value={form.tracking_ref} onChange={e => set('tracking_ref', e.target.value)}
                placeholder="e.g. MAEU1234567" />
            </div>
          </div>
          {error && <div className="form-error">{error}</div>}
        </div>
        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : shipment ? 'Save Changes' : 'Create Shipment'}
          </button>
        </div>
      </div>
    </div>
  )
}