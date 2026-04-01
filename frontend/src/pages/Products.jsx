import { useEffect, useState } from 'react'
import api from '../api/axios'
import './Customers.css' // reuse same table/modal styles

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]   = useState(null)

  const load = (q = '') => {
    setLoading(true)
    api.get(`/products/${q ? `?q=${q}` : ''}`)
      .then(r => setProducts(r.data.results ?? r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleSearch = (e) => { setSearch(e.target.value); load(e.target.value) }
  const openAdd  = () => { setEditing(null); setShowModal(true) }
  const openEdit = (p) => { setEditing(p);   setShowModal(true) }
  const onSaved  = () => { setShowModal(false); load(search) }

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return
    await api.delete(`/products/${id}/`)
    load(search)
  }

  return (
    <div className="customers-page">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <span className="page-sub">{products.length} total</span>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Add Product</button>
      </div>

      <div className="toolbar">
        <input placeholder="Search by name or SKU…" value={search}
          onChange={handleSearch} className="search-input" />
      </div>

      <div className="card table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>SKU</th><th>Name</th><th>Unit Price</th>
              <th>Currency</th><th>Stock</th><th>Unit</th><th>HS Code</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="empty">Loading…</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={8} className="empty">No products found</td></tr>
            ) : products.map(p => (
              <tr key={p.id}>
                <td><code style={{color:'var(--gold)',fontSize:12}}>{p.sku}</code></td>
                <td><strong>{p.name}</strong></td>
                <td>${Number(p.unit_price).toLocaleString()}</td>
                <td><span className="badge badge-currency">{p.currency}</span></td>
                <td style={{color: p.stock < 20 ? 'var(--danger)' : 'var(--success)'}}>
                  {p.stock}
                </td>
                <td>{p.unit}</td>
                <td style={{color:'var(--text-muted)'}}>{p.hs_code || '—'}</td>
                <td className="actions">
                  <button className="btn-ghost btn-sm" onClick={() => openEdit(p)}>Edit</button>
                  <button className="btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <ProductModal product={editing} onClose={() => setShowModal(false)} onSaved={onSaved} />
      )}
    </div>
  )
}

const EMPTY = { sku:'', name:'', description:'', hs_code:'', unit_price:'', currency:'USD', stock:0, unit:'pcs' }

function ProductModal({ product, onClose, onSaved }) {
  const [form, setForm]     = useState(product ?? EMPTY)
  const [error, setError]   = useState('')
  const [saving, setSaving] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    setSaving(true); setError('')
    try {
      if (product) await api.put(`/products/${product.id}/`, form)
      else         await api.post('/products/', form)
      onSaved()
    } catch (e) {
      setError(JSON.stringify(e.response?.data || 'Error'))
    } finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{product ? 'Edit Product' : 'Add Product'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="field">
              <label>SKU *</label>
              <input value={form.sku} onChange={e => set('sku', e.target.value)} />
            </div>
            <div className="field">
              <label>Name *</label>
              <input value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div className="field">
              <label>Unit Price *</label>
              <input type="number" step="0.01" value={form.unit_price}
                onChange={e => set('unit_price', e.target.value)} />
            </div>
            <div className="field">
              <label>Currency</label>
              <select value={form.currency} onChange={e => set('currency', e.target.value)}>
                {['USD','EUR','GBP','AED','SAR'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Stock</label>
              <input type="number" value={form.stock}
                onChange={e => set('stock', e.target.value)} />
            </div>
            <div className="field">
              <label>Unit</label>
              <select value={form.unit} onChange={e => set('unit', e.target.value)}>
                {['kg','g','pcs','box'].map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div className="field">
              <label>HS Code</label>
              <input value={form.hs_code} onChange={e => set('hs_code', e.target.value)} />
            </div>
            <div className="field full">
              <label>Description</label>
              <textarea rows={3} value={form.description}
                onChange={e => set('description', e.target.value)} />
            </div>
          </div>
          {error && <div className="form-error">{error}</div>}
        </div>
        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : product ? 'Save Changes' : 'Add Product'}
          </button>
        </div>
      </div>
    </div>
  )
}