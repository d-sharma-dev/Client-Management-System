import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import './Invoice.css'

export default function Invoice() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)

  useEffect(() => {
    api.get(`/orders/${id}/`).then(r => setOrder(r.data))
  }, [id])

  if (!order) return <div className="invoice-loading">Loading invoice…</div>

  const subtotal = order.items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0)
  const paid     = order.payments
    ?.filter(p => p.status === 'confirmed')
    .reduce((s, p) => s + Number(p.amount), 0) ?? 0
  const due = subtotal - paid

  return (
    <div className="invoice-page">
      <div className="invoice-actions no-print">
        <button className="btn-ghost" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn-primary" onClick={() => window.print()}>🖨 Print / Save PDF</button>
      </div>

      <div className="invoice">
        {/* Header */}
        <div className="inv-header">
          <div className="inv-brand">
            <div className="inv-logo">⬡</div>
            <div>
              <h1>Shyam Exporters</h1>
              <p>Export Trading Company</p>
              <p>Mumbai, Maharashtra, India</p>
              <p>GST: 27XXXXX0000X1Z5</p>
            </div>
          </div>
          <div className="inv-meta">
            <h2>INVOICE</h2>
            <table className="inv-meta-table">
              <tbody>
                <tr><td>Invoice No.</td><td><strong>#INV-{String(order.id).padStart(4,'0')}</strong></td></tr>
                <tr><td>Order Ref.</td><td>#ORD-{order.id}</td></tr>
                <tr><td>Date</td><td>{new Date(order.created_at).toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'})}</td></tr>
                <tr><td>Incoterm</td><td>{order.incoterm}</td></tr>
                <tr><td>Currency</td><td>{order.currency}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="inv-divider" />

        {/* Bill To */}
        <div className="inv-parties">
          <div className="inv-party">
            <div className="inv-party-label">Bill To</div>
            <div className="inv-party-name">{order.customer_name}</div>
            {order.customer_shipping_address && (
              <div className="inv-party-addr">{order.customer_shipping_address}</div>
            )}
          </div>
          <div className="inv-party">
            <div className="inv-party-label">Ship From</div>
            <div className="inv-party-name">Shyam Exporters</div>
            <div className="inv-party-addr">JNPT, Nhava Sheva<br/>Navi Mumbai 400707</div>
          </div>
          <div className="inv-party">
            <div className="inv-party-label">Status</div>
            <div className={`inv-status-badge status-${order.status.toLowerCase()}`}>
              {order.status}
            </div>
          </div>
        </div>

        <div className="inv-divider" />

        {/* Items */}
        <table className="inv-items">
          <thead>
            <tr>
              <th>#</th>
              <th>Product</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, i) => (
              <tr key={item.id}>
                <td>{i + 1}</td>
                <td>{item.product_name}</td>
                <td>{item.quantity}</td>
                <td>{order.currency} {Number(item.unit_price).toLocaleString()}</td>
                <td>{order.currency} {(Number(item.quantity) * Number(item.unit_price)).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="inv-totals">
          <div className="inv-totals-inner">
            <div className="inv-total-row">
              <span>Subtotal</span>
              <span>{order.currency} {subtotal.toLocaleString()}</span>
            </div>
            <div className="inv-total-row">
              <span>Amount Paid</span>
              <span className="inv-paid">− {order.currency} {paid.toLocaleString()}</span>
            </div>
            <div className="inv-divider" />
            <div className="inv-total-row inv-grand">
              <span>Balance Due</span>
              <span>{order.currency} {due.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {order.notes && (
          <div className="inv-notes">
            <strong>Notes:</strong> {order.notes}
          </div>
        )}

        {/* Footer */}
        <div className="inv-footer">
          <div className="inv-footer-bank">
            <strong>Bank Details</strong>
            <p>Bank: State Bank of India</p>
            <p>Account: XXXX XXXX XXXX 4521</p>
            <p>IFSC: SBIN0001234 · SWIFT: SBININBB</p>
          </div>
          <div className="inv-footer-sign">
            <div className="inv-sign-line" />
            <p>Authorised Signatory</p>
            <p>Shyam Exporters</p>
          </div>
        </div>
      </div>
    </div>
  )
}