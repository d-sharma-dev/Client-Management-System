import { useEffect, useState } from 'react'
import api from '../api/axios'
import './Customers.css'
import './Orders.css'
import { useNavigate } from 'react-router-dom'
import { downloadCSV } from '../api/csv'

const STATUSES = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']



export default function Orders() {
  const [orders, setOrders]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [status, setStatus]     = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [viewing, setViewing]   = useState(null)
  const navigate = useNavigate()

  const handleExport = () => {
  downloadCSV('orders.csv', orders, [
    { key: 'id',           label: 'Order #' },
    { key: 'customer_name',label: 'Customer' },
    { key: 'total_amount', label: 'Amount' },
    { key: 'status',       label: 'Status' },
    { key: 'incoterm',     label: 'Incoterm' },
    { key: 'currency',     label: 'Currency' },
    { key: 'created_at',   label: 'Date' },
  ])
}

  const load = (q = '', st = 'All') => {
    setLoading(true)
    const params = []
    if (q)  params.push(`q=${q}`)
    if (st !== 'All') params.push(`status=${st}`)
    api.get(`/orders/${params.length ? '?' + params.join('&') : ''}`)
      .then(r => setOrders(r.data.results ?? r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleSearch = (e) => { setSearch(e.target.value); load(e.target.value, status) }
  const handleStatus = (st) => { setStatus(st); load(search, st) }

  const handleDelete = async (id) => {
    if (!confirm('Delete this order?')) return
    await api.delete(`/orders/${id}/`)
    load(search, status)
  }

  return (
    <div className="customers-page">
      <div className="page-header">
        <div>
          <h1>Orders</h1>
          <span className="page-sub">{orders.length} total</span>
        </div>
        <div style={{display:'flex', gap:10}}>
            <button className="btn-ghost" onClick={handleExport}>↓ Export CSV</button>
            <button className="btn-primary" onClick={() => { setViewing(null); setShowModal(true) }}>
                + New Order
            </button>
        </div>
      </div>

      <div className="toolbar orders-toolbar">
        <input placeholder="Search by order # or customer…" value={search}
          onChange={handleSearch} className="search-input" />
        <div className="status-tabs">
          {STATUSES.map(s => (
            <button key={s}
              className={`status-tab ${status === s ? 'active' : ''}`}
              onClick={() => handleStatus(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="card table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th><th>Customer</th><th>Items</th>
              <th>Amount</th><th>Incoterm</th><th>Status</th>
              <th>Payment</th><th>Date</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="empty">Loading…</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={9} className="empty">No orders found</td></tr>
            ) : orders.map(o => (
              <tr key={o.id}>
                <td><strong style={{color:'var(--gold)'}}>#{o.id}</strong></td>
                <td>{o.customer_name}</td>
                <td style={{color:'var(--text-muted)'}}>{o.items?.length ?? 0} items</td>
                <td>${Number(o.total_amount).toLocaleString()}</td>
                <td><span className="badge badge-currency">{o.incoterm}</span></td>
                <td><span className={`badge badge-${o.status.toLowerCase()}`}>{o.status}</span></td>
                <td><PaymentBadge status={o.payment_status} /></td>
                <td style={{color:'var(--text-muted)',fontSize:12}}>
                  {new Date(o.created_at).toLocaleDateString()}
                </td>
                <td className="actions">
                    <button className="btn-ghost btn-sm"
                        onClick={() => { setViewing(o); setShowModal(true) }}>View</button>
                    <button className="btn-ghost btn-sm" style={{color:'var(--gold)'}}
                        onClick={() => navigate(`/invoice/${o.id}`)}>Invoice</button>
                    <button className="btn-danger btn-sm" onClick={() => handleDelete(o.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <OrderModal
          order={viewing}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); load(search, status) }}
        />
      )}
    </div>
  )
}

function PaymentBadge({ status }) {
  const map = {
    paid:    { cls: 'badge-delivered', label: 'Paid' },
    partial: { cls: 'badge-processing', label: 'Partial' },
    unpaid:  { cls: 'badge-cancelled', label: 'Unpaid' },
  }
  const { cls, label } = map[status] ?? { cls: '', label: status }
  return <span className={`badge ${cls}`}>{label}</span>
}

// ── Order Modal (View + Create) ───────────────────────────────────────────────

function OrderModal({ order, onClose, onSaved }) {
  const [customers, setCustomers] = useState([])
  const [products, setProducts]   = useState([])
  const [form, setForm] = useState({
    customer: order?.customer ?? '',
    status:   order?.status   ?? 'Pending',
    incoterm: order?.incoterm ?? 'FOB',
    currency: order?.currency ?? 'USD',
    notes:    order?.notes    ?? '',
    items:    order?.items    ?? [],
  })
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  useEffect(() => {
    api.get('/customers/').then(r => setCustomers(r.data.results ?? r.data))
    api.get('/products/').then(r => setProducts(r.data.results ?? r.data))
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const addItem = () => setForm(f => ({
    ...f, items: [...f.items, { product: '', quantity: 1, unit_price: '' }]
  }))

  const setItem = (i, k, v) => setForm(f => {
    const items = [...f.items]
    items[i] = { ...items[i], [k]: v }
    if (k === 'product') {
      const p = products.find(p => p.id === Number(v))
      if (p) items[i].unit_price = p.unit_price
    }
    return { ...f, items }
  })

  const removeItem = (i) => setForm(f => ({
    ...f, items: f.items.filter((_, idx) => idx !== i)
  }))

  const total = form.items.reduce((sum, it) =>
    sum + (Number(it.quantity) * Number(it.unit_price) || 0), 0)

  const handleSubmit = async () => {
    setSaving(true); setError('')
    try {
      const payload = { ...form, items: form.items.map(it => ({
        product: Number(it.product), quantity: Number(it.quantity),
        unit_price: Number(it.unit_price)
      }))}
      if (order) await api.put(`/orders/${order.id}/`, payload)
      else       await api.post('/orders/', payload)
      onSaved()
    } catch (e) {
      setError(JSON.stringify(e.response?.data || 'Error'))
    } finally { setSaving(false) }
  }

  const isView = !!order

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isView ? `Order #${order.id} — ${order.customer_name}` : 'New Order'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="field">
              <label>Customer *</label>
              <select value={form.customer} onChange={e => set('customer', e.target.value)}
                disabled={isView}>
                <option value="">— select —</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                {['Pending','Processing','Shipped','Delivered','Cancelled'].map(s =>
                  <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Incoterm</label>
              <select value={form.incoterm} onChange={e => set('incoterm', e.target.value)}
                disabled={isView}>
                {['FOB','CIF','CFR','EXW','DDP'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Currency</label>
              <select value={form.currency} onChange={e => set('currency', e.target.value)}
                disabled={isView}>
                {['USD','EUR','GBP','AED','SAR'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="field full">
              <label>Notes</label>
              <textarea rows={2} value={form.notes} onChange={e => set('notes', e.target.value)}
                disabled={isView} />
            </div>
          </div>

          <div className="items-section">
            <div className="items-header">
              <h3>Order Items</h3>
              {!isView && <button className="btn-ghost btn-sm" onClick={addItem}>+ Add Item</button>}
            </div>
            <table className="data-table">
              <thead>
                <tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Line Total</th>{!isView && <th></th>}</tr>
              </thead>
              <tbody>
                {form.items.map((item, i) => (
                  <tr key={i}>
                    <td>
                      {isView ? (
                        <span>{item.product_name}</span>
                      ) : (
                        <select value={item.product} onChange={e => setItem(i, 'product', e.target.value)}
                          style={{padding:'6px 10px'}}>
                          <option value="">— select —</option>
                          {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      )}
                    </td>
                    <td>
                      {isView ? item.quantity : (
                        <input type="number" value={item.quantity} style={{padding:'6px 10px',width:80}}
                          onChange={e => setItem(i, 'quantity', e.target.value)} />
                      )}
                    </td>
                    <td>
                      {isView ? `$${item.unit_price}` : (
                        <input type="number" value={item.unit_price} style={{padding:'6px 10px',width:100}}
                          onChange={e => setItem(i, 'unit_price', e.target.value)} />
                      )}
                    </td>
                    <td>${(Number(item.quantity) * Number(item.unit_price || item.unit_price)).toLocaleString()}</td>
                    {!isView && (
                      <td><button className="btn-danger btn-sm" onClick={() => removeItem(i)}>✕</button></td>
                    )}
                  </tr>
                ))}
                {form.items.length === 0 && (
                  <tr><td colSpan={5} className="empty">No items</td></tr>
                )}
              </tbody>
            </table>
            <div className="order-total">
              Total: <strong>${total.toLocaleString()}</strong>
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}
        </div>
        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Close</button>
          {!isView && (
            <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving…' : 'Create Order'}
            </button>
          )}
          {isView && (
            <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving…' : 'Update Status'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}