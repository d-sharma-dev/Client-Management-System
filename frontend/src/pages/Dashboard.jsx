import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../api/axios'
import './Dashboard.css'

export default function Dashboard() {
  const [kpis, setKpis]       = useState(null)
  const [orders, setOrders]   = useState([])
  const [customers, setCustomers] = useState([])
  const [products, setProducts]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/kpis/'),
      api.get('/orders/'),
      api.get('/customers/'),
      api.get('/products/'),
    ]).then(([kpiRes, ordRes, custRes, prodRes]) => {
      setKpis(kpiRes.data)
      setOrders(ordRes.data.results ?? ordRes.data)
      setCustomers(custRes.data.results ?? custRes.data)
      setProducts(prodRes.data.results ?? prodRes.data)
    }).finally(() => setLoading(false))
  }, [])

  const fmt = (v) => {
    if (v >= 100000) return '$' + (v/100000).toFixed(1) + 'L'
    if (v >= 1000)   return '$' + (v/1000).toFixed(1) + 'K'
    return '$' + Number(v).toFixed(0)
  }

  const totalRevenue = kpis?.total_revenue ?? 0
  const collected    = kpis?.total_revenue ?? 0
  const collectPct   = totalRevenue > 0 ? Math.min(100, Math.round(collected / totalRevenue * 100)) : 72

  // Orders by country
  const byCountry = {}
  orders.forEach(o => {
    const cust = customers.find(c => c.id === o.customer)
    if (cust) byCountry[cust.country] = (byCountry[cust.country] || 0) + 1
  })
  const maxCountry = Math.max(...Object.values(byCountry), 1)
  const colorCycle = ['var(--gold)','var(--orange)','var(--teal)','var(--green)','#A78BFA','#60A5FA']

  // Stock
  const maxStock = Math.max(...products.map(p => p.stock), 1)

  return (
    <div className="dashboard anim-fade">
      {/* KPI Grid */}
      <div className="kpi-grid">
        <div className="kpi-card primary">
          <div className="kpi-header">
            <span className="kpi-label">Total Revenue</span>
            <div className="kpi-icon-wrap gold">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                <path d="M10 2v16M5 6h7.5a2.5 2.5 0 010 5H7a2.5 2.5 0 000 5H15" stroke="#E8C840" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : fmt(totalRevenue)}</div>
          <div className="kpi-sub">Collected: {loading ? '—' : fmt(collected)}</div>
          <div className="kpi-bar"><div className="kpi-bar-fill gold" style={{width: collectPct + '%'}} /></div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Orders</span>
            <div className="kpi-icon-wrap orange">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="2" width="14" height="16" rx="2" stroke="#E8450A" strokeWidth="1.5"/>
                <path d="M7 7h6M7 10h4" stroke="#E8450A" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : orders.length}</div>
          <div className="kpi-sub">Export orders placed</div>
          <div className="kpi-bar"><div className="kpi-bar-fill orange" style={{width:'55%'}} /></div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Active Shipments</span>
            <div className="kpi-icon-wrap teal">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                <path d="M2 13h10V6H2v7z" stroke="#3BBFA3" strokeWidth="1.5"/>
                <path d="M12 9h3l3 3v1h-6V9z" stroke="#3BBFA3" strokeWidth="1.5"/>
              </svg>
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : kpis?.pending_shipments ?? 0}</div>
          <div className="kpi-sub">Pending + In transit</div>
          <div className="kpi-bar"><div className="kpi-bar-fill teal" style={{width:'40%'}} /></div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Customers</span>
            <div className="kpi-icon-wrap green">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                <circle cx="8" cy="7" r="3.5" stroke="#5ADC7A" strokeWidth="1.5"/>
                <path d="M2 17c0-3.314 2.686-6 6-6" stroke="#5ADC7A" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M14.5 12v5M12 14.5h5" stroke="#5ADC7A" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : customers.length}</div>
          <div className="kpi-sub">Active export clients</div>
          <div className="kpi-bar"><div className="kpi-bar-fill green" style={{width:'60%'}} /></div>
        </div>
      </div>

      {/* Mid Grid */}
      <div className="mid-grid">
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <div className="card-title">Orders by Country</div>
              <div className="card-sub">Distribution across markets</div>
            </div>
          </div>
          <div className="chart-body">
            {Object.entries(byCountry).sort((a,b) => b[1]-a[1]).map(([country, count], i) => (
              <div className="country-row" key={country}>
                <span className="country-name">{country}</span>
                <div className="country-track">
                  <div className="country-fill" style={{width: Math.round(count/maxCountry*100)+'%', background: colorCycle[i%colorCycle.length]}} />
                </div>
                <span className="country-count">{count}</span>
              </div>
            ))}
            {Object.keys(byCountry).length === 0 && !loading && (
              <div style={{color:'var(--text-muted)',fontSize:13,padding:'20px 0'}}>No data yet</div>
            )}
          </div>
        </div>

        <div className="card status-card">
          <div className="card-header">
            <div>
              <div className="card-title">Monthly Revenue</div>
              <div className="card-sub">Last 6 months</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={kpis?.monthly_chart ?? []} margin={{top:4,right:4,bottom:4,left:0}}>
              <XAxis dataKey="month" tick={{fill:'#505050',fontSize:10}} axisLine={false} tickLine={false}
                tickFormatter={m => { const [y,mo]=m.split('-'); return new Date(y,mo-1).toLocaleString('default',{month:'short'}) }} />
              <YAxis tick={{fill:'#505050',fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`$${v}`} width={40}/>
              <Tooltip cursor={{fill:'transparent'}}
                contentStyle={{background:'#1A1A1A',border:'1px solid #242424',borderRadius:8,fontSize:12}}
                formatter={v => [`$${Number(v).toLocaleString()}`, 'Revenue']} />
              <Bar dataKey="revenue" fill="#E8C840" radius={[3,3,0,0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="bottom-grid">
        <div className="card table-card">
          <div className="card-header">
            <div>
              <div className="card-title">Recent Orders</div>
              <div className="card-sub">Latest export activity</div>
            </div>
            <a href="/orders" className="card-action">View all →</a>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Country</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {orders.slice(0,5).map(o => {
                  const cust = customers.find(c => c.id === o.customer)
                  return (
                    <tr key={o.id}>
                      <td className="td-strong">#{o.id}</td>
                      <td>{o.customer_name}</td>
                      <td style={{color:'var(--text-muted)'}}>{cust?.country ?? '—'}</td>
                      <td className="td-strong">${Number(o.total_amount).toLocaleString()}</td>
                      <td><span className={`chip chip-${o.status.toLowerCase()}`}><span className="chip-dot"/>{o.status}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card products-card">
          <div className="card-header">
            <div>
              <div className="card-title">Product Stock</div>
              <div className="card-sub">Inventory levels</div>
            </div>
          </div>
          <div className="product-list">
            {products.sort((a,b) => b.stock - a.stock).slice(0,6).map(p => {
              const pct = Math.round(p.stock / maxStock * 100)
              const cls = pct < 20 ? 'stock-low' : pct < 60 ? 'stock-ok' : 'stock-high'
              return (
                <div className="product-row" key={p.id}>
                  <div className="product-row-top">
                    <div>
                      <div className="product-sku">{p.sku}</div>
                      <div className="product-pname">{p.name}</div>
                    </div>
                    <span className="product-stock">{p.stock} {p.unit}</span>
                  </div>
                  <div className="stock-track">
                    <div className={`stock-fill ${cls}`} style={{width: pct+'%'}} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}