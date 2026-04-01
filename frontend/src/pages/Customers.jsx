import { useEffect, useState } from 'react'
import api from '../api/axios'
import './Customers.css'
import { downloadCSV } from '../api/csv'

export default function Customers() {
    const [customers, setCustomers] = useState([])
    const [loading, setLoading]     = useState(true)
    const [search, setSearch]       = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editing, setEditing]     = useState(null)
    
    // handler
      const handleExport = () => {
          downloadCSV('customers.csv', customers, [
          { key: 'company_name', label: 'Company' },
          { key: 'contact_name', label: 'Contact' },
          { key: 'email',        label: 'Email' },
          { key: 'country',      label: 'Country' },
          { key: 'currency',     label: 'Currency' },
          { key: 'total_orders', label: 'Orders' },
          { key: 'total_value',  label: 'Total Value' },
          ])
      }

      
    const load = (q = '') => {
    setLoading(true)
    api.get(`/customers/${q ? `?q=${q}` : ''}`)
      .then(r => setCustomers(r.data.results ?? r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleSearch = (e) => {
    setSearch(e.target.value)
    load(e.target.value)
  }

  const openAdd  = () => { setEditing(null); setShowModal(true) }
  const openEdit = (c) => { setEditing(c);   setShowModal(true) }
  const onSaved  = () => { setShowModal(false); load(search) }

  const handleDelete = async (id) => {
    if (!confirm('Delete this customer?')) return
    await api.delete(`/customers/${id}/`)
    load(search)
  }

  return (
    <div className="customers-page">
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <span className="page-sub">{customers.length} total</span>
        </div>
        {/* Button next to + Add Customer */}
        <div style={{display:'flex', gap:10}}>
            <button className="btn-ghost" onClick={handleExport}>↓ Export CSV</button>
            <button className="btn-primary" onClick={openAdd}>+ Add Customer</button>
        </div>
      </div>

      <div className="toolbar">
        <input
          placeholder="Search by company, contact or email…"
          value={search}
          onChange={handleSearch}
          className="search-input"
        />
      </div>

      <div className="card table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Company</th>
              <th>Contact</th>
              <th>Email</th>
              <th>Country</th>
              <th>Currency</th>
              <th>Orders</th>
              <th>Total Value</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="empty">Loading…</td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan={8} className="empty">No customers found</td></tr>
            ) : customers.map(c => (
              <tr key={c.id}>
                <td><strong>{c.company_name}</strong></td>
                <td>{c.contact_name}</td>
                <td>{c.email}</td>
                <td>{c.country}</td>
                <td><span className="badge badge-currency">{c.currency}</span></td>
                <td>{c.total_orders}</td>
                <td>${Number(c.total_value).toLocaleString()}</td>
                <td className="actions">
                  <button className="btn-ghost btn-sm" onClick={() => openEdit(c)}>Edit</button>
                  <button className="btn-danger btn-sm" onClick={() => handleDelete(c.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <CustomerModal
          customer={editing}
          onClose={() => setShowModal(false)}
          onSaved={onSaved}
        />
      )}
    </div>
  )
}

const EMPTY = { company_name:'', contact_name:'', email:'', phone:'', country:'', currency:'USD', shipping_address:'' }

function CustomerModal({ customer, onClose, onSaved }) {
  const [form, setForm]   = useState(customer ?? EMPTY)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    setSaving(true); setError('')
    try {
      if (customer) await api.put(`/customers/${customer.id}/`, form)
      else          await api.post('/customers/', form)
      onSaved()
    } catch (e) {
      setError(JSON.stringify(e.response?.data || 'Error'))
    } finally { setSaving(false) }
  }


  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{customer ? 'Edit Customer' : 'Add Customer'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="field">
              <label>Company Name *</label>
              <input value={form.company_name} onChange={e => set('company_name', e.target.value)} />
            </div>
            <div className="field">
              <label>Contact Name *</label>
              <input value={form.contact_name} onChange={e => set('contact_name', e.target.value)} />
            </div>
            <div className="field">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} />
            </div>
            <div className="field">
              <label>Country *</label>
              <input value={form.country} onChange={e => set('country', e.target.value)} />
            </div>
            <div className="field">
              <label>Currency</label>
              <select value={form.currency} onChange={e => set('currency', e.target.value)}>
                {['USD','EUR','GBP','AED','SAR'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="field full">
              <label>Shipping Address</label>
              <textarea rows={3} value={form.shipping_address} onChange={e => set('shipping_address', e.target.value)} />
            </div>
          </div>
          {error && <div className="form-error">{error}</div>}
        </div>
        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : customer ? 'Save Changes' : 'Add Customer'}
          </button>
        </div>
      </div>
    </div>
  )
}