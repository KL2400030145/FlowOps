import { useEffect, useMemo, useState } from 'react'
import {
  LayoutDashboard, Package, Bell, ArrowLeftRight, Building2, ShoppingCart,
  FlaskConical, FileBarChart, Plus, Search, RefreshCw, Download, Edit3,
  Trash2, CheckCircle2, AlertTriangle, X, Menu, LogOut, Users
} from 'lucide-react'
import AuthScreen from './AuthScreen'
import DemoWorkspace from './DemoWorkspace'
import { DEMO_ROLE_KEY, type DemoRole } from './demoData'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:8090/api').replace(/\/$/, '')

type Role = 'ADMIN'|'INVENTORY_MANAGER'|'PROCUREMENT_STAFF'|'VIEWER'
type User = {id:number;email:string;displayName:string;role:Role;active:boolean;createdAt:string}
type Inventory = { id:number; sku:string; productName:string; warehouse:string; quantity:number; reorderLevel:number; unitCost:number }
type Supplier = { id:number; name:string; email:string; phone:string; address:string; leadTimeDays:number }
type Movement = { id:number; inventory:Inventory; type:'IN'|'OUT'|'ADJUSTMENT'; quantity:number; previousQuantity:number; updatedQuantity:number; reason:string; createdAt:string }
type Alert = { id:number; inventory:Inventory; alertType:'LOW_STOCK'|'OUT_OF_STOCK'; status:'NEW'|'ACKNOWLEDGED'|'RESOLVED'; recommendedReorderQuantity:number }
type PO = { id:number; supplier:Supplier; orderDate:string; expectedDeliveryDate:string; status:'DRAFT'|'PENDING'|'ORDERED'|'RECEIVED'|'CANCELLED'; items:{id:number;inventory:Inventory;quantity:number}[] }

const nav = [
  ['Dashboard', LayoutDashboard], ['Inventory', Package], ['Stock Alerts', Bell],
  ['Stock Movements', ArrowLeftRight], ['Suppliers', Building2], ['Purchase Orders', ShoppingCart],
  ['What-if Lab', FlaskConical], ['Reports', FileBarChart]
] as const

export default function App(){
  const [demoRole,setDemoRole]=useState<DemoRole|null>(()=>{
    const saved=sessionStorage.getItem(DEMO_ROLE_KEY)
    return saved==='ADMIN'||saved==='INVENTORY_MANAGER'||saved==='PROCUREMENT_STAFF'||saved==='VIEWER'?saved:null
  })
  const [token,setToken]=useState(()=>sessionStorage.getItem('flowops.accessToken')||'')
  const [user,setUser]=useState<User|null>(null)
  const [authReady,setAuthReady]=useState(false)
  const [page,setPage]=useState('Dashboard')
  const [menu,setMenu]=useState(false)
  const [loading,setLoading]=useState(true)
  const [toast,setToast]=useState('')
  const [error,setError]=useState('')
  const [inventory,setInventory]=useState<Inventory[]>([])
  const [suppliers,setSuppliers]=useState<Supplier[]>([])
  const [movements,setMovements]=useState<Movement[]>([])
  const [alerts,setAlerts]=useState<Alert[]>([])
  const [orders,setOrders]=useState<PO[]>([])
  const [analytics,setAnalytics]=useState<any>(null)

  async function api(path:string, options?:RequestInit){
    const controller=new AbortController()
    const timeout=window.setTimeout(()=>controller.abort(),15000)
    let res:Response
    try { res=await fetch(API+path,{...options,signal:options?.signal||controller.signal,headers:{...(options?.headers||{}),...(token?{Authorization:`Bearer ${token}`}:{})}}) }
    catch(e){if(e instanceof DOMException&&e.name==='AbortError')throw new Error('Request timed out. Check the connection and try again.');throw new Error('Could not reach the FlowOps API. Check the API URL and network connection.')}
    finally {window.clearTimeout(timeout)}
    if(!res.ok){
      let message='Request failed'
      try { const body=await res.json(); message=body.error||body.message||message } catch{}
      if(res.status===401&&path!=='/auth/login'&&path!=='/auth/register'){
        sessionStorage.removeItem('flowops.accessToken');setToken('');setUser(null);setError('Your session expired. Please sign in again.')
      }
      throw new Error(message)
    }
    if(res.status===204) return null
    const text=await res.text()
    return text?JSON.parse(text):null
  }
  async function loadAll(forRole?:Role){
    setLoading(true); setError('')
    try{
      const currentRole=forRole||user?.role
      const canReadProcurement=currentRole==='ADMIN'||currentRole==='PROCUREMENT_STAFF'||currentRole==='VIEWER'
      const canReadInventory=currentRole==='ADMIN'||currentRole==='INVENTORY_MANAGER'||currentRole==='VIEWER'
      const [a,b,c,d,e,f]=await Promise.all([
        api('/inventory'), canReadProcurement?api('/suppliers'):Promise.resolve([]),
        canReadInventory?api('/movements'):Promise.resolve([]),canReadInventory?api('/alerts'):Promise.resolve([]),
        canReadProcurement?api('/purchase-orders'):Promise.resolve([]),api('/analytics')
      ])
      setInventory(a);setSuppliers(b);setMovements(c);setAlerts(d);setOrders(e);setAnalytics(f)
    }catch(e:any){setError(e.message||'Could not reach the backend')}
    finally{setLoading(false)}
  }
  useEffect(()=>{
    let alive=true
    if(!token){setAuthReady(true);setLoading(false);return}
    setAuthReady(false)
    api('/auth/me').then((current:User)=>{if(alive){setUser(current);setAuthReady(true);return loadAll(current.role)}})
      .catch(()=>{if(alive){sessionStorage.removeItem('flowops.accessToken');setToken('');setUser(null);setAuthReady(true);setLoading(false)}})
    return()=>{alive=false}
  },[token])
  useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(''),3000);return()=>clearTimeout(t)}},[toast])

  async function authenticate(path:string,body:object){
    const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),15000)
    try{
      const response=await fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
      const result=await response.json()
      if(!response.ok)throw new Error(result.error||'Unable to sign in')
      sessionStorage.setItem('flowops.accessToken',result.accessToken);setToken(result.accessToken)
    }catch(e){
      if(e instanceof DOMException&&e.name==='AbortError')throw new Error('The FlowOps service timed out. Please retry.')
      if(e instanceof TypeError)throw new Error('FlowOps service is unavailable right now. Check that the backend is running, then retry.')
      throw e
    }
    finally{window.clearTimeout(timeout)}
  }
  async function download(path:string){
    try{
      const response=await fetch(API+path,{headers:token?{Authorization:`Bearer ${token}`}:{},signal:AbortSignal.timeout(15000)})
      if(response.status===401){sessionStorage.removeItem('flowops.accessToken');setToken('');setUser(null);throw new Error('Your session expired. Please sign in again.')}
      if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.error||'Export failed')}
      const blob=await response.blob(),url=URL.createObjectURL(blob),link=document.createElement('a')
      link.href=url;link.download=response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/i)?.[1]||path.split('/').pop()||'flowops-export.csv';link.click();URL.revokeObjectURL(url)
    }catch(e:any){setError(e.message||'Could not download report')}
  }
  async function signOut(){
    try{await api('/auth/logout',{method:'POST'})}catch{}
    sessionStorage.removeItem('flowops.accessToken');setToken('');setUser(null);setAnalytics(null);setInventory([]);setSuppliers([]);setMovements([]);setAlerts([]);setOrders([])
  }
  const isAdmin=user?.role==='ADMIN',canInventory=user?.role==='ADMIN'||user?.role==='INVENTORY_MANAGER'
  const canProcurement=user?.role==='ADMIN'||user?.role==='PROCUREMENT_STAFF'
  const canReport=user?.role==='ADMIN'||user?.role==='INVENTORY_MANAGER'||user?.role==='PROCUREMENT_STAFF'
  const visibleNav=nav.filter(([label])=>label!=='What-if Lab'||canInventory).filter(([label])=>label!=='Reports'||canReport)
  function enterDemo(role:DemoRole){sessionStorage.setItem(DEMO_ROLE_KEY,role);setDemoRole(role)}
  function exitDemo(){sessionStorage.removeItem(DEMO_ROLE_KEY);setDemoRole(null)}
  if(demoRole)return <DemoWorkspace role={demoRole} onExit={exitDemo}/>
  if(!authReady)return <div className="auth-loading">Loading your secure workspace…</div>
  if(!user)return <AuthScreen
    onLogin={(email,password)=>authenticate('/auth/login',{email,password})}
    onRegister={(displayName,email,password)=>authenticate('/auth/register',{displayName,email,password})}
    onForgot={async()=>{
      try{
        const response=await fetch(API+'/auth/forgot-password',{method:'POST',headers:{'Content-Type':'application/json'}})
        if(!response.ok)throw new Error('Password assistance is unavailable right now.')
        const result=await response.json()
        return result.message
      }catch{
        throw new Error('FlowOps service is unavailable right now. Try the demo workspace or retry later.')
      }
    }}
    onDemo={enterDemo}
  />
  function notify(message:string){setToast(message)}
  function statusFor(i:Inventory){return i.quantity===0?'Out of stock':i.quantity<=i.reorderLevel?'Low stock':'Healthy'}

  return <div className="app-shell">
    <aside className={`sidebar ${menu?'open':''}`}>
      <div className="brand"><div className="brand-mark">F</div><div><strong>FlowOps</strong><span>Supply Intelligence</span></div></div>
      <nav>{visibleNav.map(([label,Icon])=><button key={label} className={page===label?'active':''} onClick={()=>{setPage(label);setMenu(false)}}><Icon size={18}/><span>{label}</span></button>)}{isAdmin&&<button className={page==='User Administration'?'active':''} onClick={()=>{setPage('User Administration');setMenu(false)}}><Users size={18}/><span>User Administration</span></button>}</nav>
      <div className="sidebar-foot"><span className="live-dot"/>API <b>8090</b></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <button className="icon-button menu-button" onClick={()=>setMenu(!menu)}><Menu size={20}/></button>
        <div><span className="breadcrumb">FLOWOPS / OPERATIONS</span><h1>{page}</h1></div>
        <div className="account-actions"><span>{user.displayName} · {user.role.replace(/_/g,' ')}</span><button className="icon-button" title="Refresh data" onClick={()=>loadAll()}><RefreshCw size={18}/></button><button className="icon-button" title="Sign out" onClick={signOut}><LogOut size={18}/></button></div>
      </header>
      {error&&<div className="alert-banner"><AlertTriangle size={17}/>{error}</div>}
      {loading?<div className="loading">Loading FlowOps data...</div>:<>
        {page==='Dashboard'&&<Dashboard analytics={analytics} inventory={inventory} movements={movements} onNavigate={setPage} canWrite={canInventory}/>}
        {page==='Inventory'&&<InventoryPage inventory={inventory} suppliers={suppliers} api={api} reload={loadAll} notify={notify} statusFor={statusFor} canWrite={canInventory} canExport={canInventory}/>}
        {page==='Stock Alerts'&&<AlertsPage alerts={alerts} api={api} reload={loadAll} notify={notify} canWrite={canInventory}/>}
        {page==='Stock Movements'&&<MovementsPage inventory={inventory} movements={movements} api={api} reload={loadAll} notify={notify} canWrite={canInventory}/>}
        {page==='Suppliers'&&<SuppliersPage suppliers={suppliers} inventory={inventory} api={api} reload={loadAll} notify={notify} canWrite={canProcurement}/>}
        {page==='Purchase Orders'&&<OrdersPage orders={orders} suppliers={suppliers} inventory={inventory} api={api} reload={loadAll} notify={notify} canWrite={canProcurement}/>}
        {page==='What-if Lab'&&canInventory&&<SimulationPage inventory={inventory} api={api}/>}
        {page==='Reports'&&canReport&&<ReportsPage download={download} inventory={inventory} role={user.role}/>}
        {page==='User Administration'&&isAdmin&&<UserAdminPage api={api}/>}
      </>}
    </main>
    {toast&&<div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
  </div>
}

function Dashboard({analytics,inventory,movements,onNavigate,canWrite}:{analytics:any;inventory:Inventory[];movements:Movement[];onNavigate:(p:string)=>void;canWrite:boolean}){
  const a=analytics||{}
  const cards=[
    ['Total SKUs',a.totalSkus??0,'Tracked products'],['Stock units',a.totalUnits??0,'Units on hand'],
    ['Warehouses',a.totalWarehouses??0,'Active locations'],['Low stock',a.lowStock??0,'Below reorder'],
    ['Out of stock',a.outOfStock??0,'Requires immediate action'],['Inventory value',`₹${Number(a.inventoryValue||0).toLocaleString('en-IN',{maximumFractionDigits:2})}`,'At unit cost']
  ]
  const wh=a.warehouseDistribution||{}
  const maxWh=Math.max(1,...Object.values(wh).map(Number))
  const status=a.stockStatus||{}
  const trend=a.movementTrend||{}
  const trendVals=Object.values(trend).map(Number)
  const trendMax=Math.max(1,...trendVals.map(v=>Math.abs(v)))
  return <div className="content">
    <div className="page-heading"><div><h2>Operations overview</h2><p>Live inventory health and stock movement.</p></div>{canWrite&&<button className="secondary" onClick={()=>onNavigate('Inventory')}><Plus size={16}/>Add inventory</button>}</div>
    <div className="metric-grid">{cards.map(([title,value,note])=><div className="metric-card" key={String(title)}><span>{title}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
    <div className="chart-grid">
      <ChartCard title="Stock distribution" subtitle="Units by warehouse">
        {Object.entries(wh).map(([name,value])=><div className="bar-row" key={name}><div><span>{name}</span><b>{Number(value)}</b></div><div className="bar-track"><div style={{width:`${Number(value)/maxWh*100}%`}}/></div></div>)}
        {!Object.keys(wh).length&&<Empty label="No warehouse data"/>}
      </ChartCard>
      <ChartCard title="Stock health" subtitle="Healthy vs at-risk inventory">
        <Donut status={status}/>
      </ChartCard>
      <ChartCard title="Top products" subtitle="Highest quantity on hand">
        {(a.topProducts||[]).map((p:any)=><div className="rank-row" key={p.sku}><span>{p.sku}</span><b>{p.quantity}</b></div>)}
        {!(a.topProducts||[]).length&&<Empty label="No products"/>}
      </ChartCard>
      <ChartCard title="Movement trend" subtitle="14-day net quantity movement">
        <div className="line-bars">{Object.entries(trend).map(([day,value])=><div key={day} title={`${day}: ${value}`}><i style={{height:`${Math.max(8,Math.abs(Number(value))/trendMax*100)}%`}} className={Number(value)<0?'negative':''}/><small>{day.slice(5)}</small></div>)}</div>
      </ChartCard>
    </div>
  </div>
}

function ChartCard({title,subtitle,children}:{title:string;subtitle:string;children:any}){return <section className="chart-card"><div className="card-heading"><div><h3>{title}</h3><p>{subtitle}</p></div></div>{children}</section>}
function Donut({status}:{status:any}){
  const total=(status.healthy||0)+(status.low||0)+(status.out||0)||1
  const h=(status.healthy||0)/total*360,l=(status.low||0)/total*360
  return <div className="donut-wrap"><div className="donut" style={{background:`conic-gradient(#3e8064 0 ${h}deg,#d59a43 ${h}deg ${h+l}deg,#cf6654 ${h+l}deg 360deg)`}}><b>{total}</b><small>Total</small></div><div className="legend"><span><i className="green"/>Healthy <b>{status.healthy||0}</b></span><span><i className="amber"/>Low <b>{status.low||0}</b></span><span><i className="red"/>Out <b>{status.out||0}</b></span></div></div>
}
function Empty({label}:{label:string}){return <div className="empty-state">{label}</div>}

function InventoryPage({inventory,suppliers,api,reload,notify,statusFor,canWrite,canExport}:{inventory:Inventory[];suppliers:Supplier[];api:(p:string,o?:RequestInit)=>Promise<any>;reload():Promise<void>;notify:(s:string)=>void;statusFor:(i:Inventory)=>string;canWrite:boolean;canExport:boolean}){
  const [search,setSearch]=useState(''),[warehouse,setWarehouse]=useState(''),[stock,setStock]=useState('')
  const [sort,setSort]=useState('sku'),[page,setPage]=useState(1),[editing,setEditing]=useState<Inventory|null>(null)
  const [modal,setModal]=useState(false)
  const warehouses=useMemo(()=>[...new Set(inventory.map(i=>i.warehouse))],[inventory])
  const filtered=useMemo(()=>inventory.filter(i=>(!search||i.sku.toLowerCase().includes(search.toLowerCase())||i.productName.toLowerCase().includes(search.toLowerCase()))&&(!warehouse||i.warehouse===warehouse)&&(!stock||(stock==='out'?i.quantity===0:stock==='low'?i.quantity>0&&i.quantity<=i.reorderLevel:i.quantity>i.reorderLevel))).sort((a,b)=>sort==='quantity'?b.quantity-a.quantity:String(a[sort as keyof Inventory]).localeCompare(String(b[sort as keyof Inventory]))),[inventory,search,warehouse,stock,sort])
  const pageCount=Math.max(1,Math.ceil(filtered.length/8));const slice=filtered.slice((page-1)*8,page*8)
  async function remove(id:number){if(!window.confirm('Delete this inventory record?'))return;try{await api(`/inventory/${id}`,{method:'DELETE'});notify('Inventory record deleted');reload()}catch(e:any){notify(e.message)}}
  return <div className="content">
    <div className="page-heading"><div><h2>Inventory</h2><p>{filtered.length} of {inventory.length} records</p></div>{canWrite&&<button className="primary" onClick={()=>{setEditing(null);setModal(true)}}><Plus size={16}/>Add item</button>}</div>
    <div className="toolbar"><label className="search-box"><Search size={16}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Search SKU or product"/></label><select value={warehouse} onChange={e=>{setWarehouse(e.target.value);setPage(1)}}><option value="">All warehouses</option>{warehouses.map(w=><option key={w}>{w}</option>)}</select><select value={stock} onChange={e=>{setStock(e.target.value);setPage(1)}}><option value="">All stock status</option><option value="healthy">Healthy</option><option value="low">Low stock</option><option value="out">Out of stock</option></select><select value={sort} onChange={e=>setSort(e.target.value)}><option value="sku">Sort: SKU</option><option value="productName">Sort: Product</option><option value="quantity">Sort: Quantity</option></select>{canExport&&<button className="icon-button" title="Export inventory" onClick={()=>window.open(`${API}/reports/inventory/export?warehouse=${encodeURIComponent(warehouse)}&status=${stock==='low'?'LOW_STOCK':stock==='out'?'OUT_OF_STOCK':stock==='healthy'?'HEALTHY':''}`,'_blank')}><Download size={17}/></button>}</div>
    <div className="table-card"><div className="table-wrap"><table><thead><tr><th>SKU / Product</th><th>Warehouse</th><th>On hand</th><th>Reorder level</th><th>Unit cost</th><th>Status</th><th/></tr></thead><tbody>{slice.map(i=><tr key={i.id}><td><b>{i.sku}</b><small>{i.productName}</small></td><td>{i.warehouse}</td><td><strong>{i.quantity}</strong></td><td>{i.reorderLevel}</td><td>₹{Number(i.unitCost||0).toLocaleString('en-IN')}</td><td><span className={`pill ${i.quantity===0?'out':i.quantity<=i.reorderLevel?'low':'healthy'}`}>{statusFor(i)}</span></td><td>{canWrite&&<div className="row-actions"><button title="Edit" onClick={()=>{setEditing(i);setModal(true)}}><Edit3 size={15}/></button><button title="Delete" onClick={()=>remove(i.id)}><Trash2 size={15}/></button></div>}</td></tr>)}</tbody></table>{!slice.length&&<Empty label="No inventory matches these filters"/>}</div><div className="pagination"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} of {pageCount}</span><button disabled={page===pageCount} onClick={()=>setPage(page+1)}>Next</button></div></div>
    {modal&&<InventoryModal item={editing} onClose={()=>setModal(false)} onSave={async value=>{try{await api(editing?`/inventory/${editing.id}`:'/inventory',{method:editing?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});setModal(false);notify(editing?'Inventory updated':'Inventory created');await reload()}catch(e:any){throw e}}}/>}
  </div>
}

function InventoryModal({item,onClose,onSave}:{item:Inventory|null;onClose():void;onSave:(v:any)=>Promise<void>}){
  const [v,setV]=useState({sku:item?.sku||'',productName:item?.productName||'',warehouse:item?.warehouse||'',quantity:item?.quantity||0,reorderLevel:item?.reorderLevel||0,unitCost:item?.unitCost||0})
  const [error,setError]=useState('')
  async function submit(e:any){e.preventDefault();if(!v.sku.trim()||!v.productName.trim()||!v.warehouse.trim()||v.quantity<0||v.reorderLevel<0||v.unitCost<0){setError('Complete all fields with valid non-negative values');return}try{await onSave(v)}catch(e:any){setError(e.message)}}
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-head"><h3>{item?'Edit inventory':'Add inventory'}</h3><button type="button" onClick={onClose}><X size={18}/></button></div>{error&&<div className="form-error">{error}</div>}<div className="form-grid"><label>SKU<input value={v.sku} onChange={e=>setV({...v,sku:e.target.value})}/></label><label>Product name<input value={v.productName} onChange={e=>setV({...v,productName:e.target.value})}/></label><label>Warehouse<input value={v.warehouse} onChange={e=>setV({...v,warehouse:e.target.value})}/></label><label>Quantity<input type="number" min="0" value={v.quantity} onChange={e=>setV({...v,quantity:Number(e.target.value)})}/></label><label>Reorder level<input type="number" min="0" value={v.reorderLevel} onChange={e=>setV({...v,reorderLevel:Number(e.target.value)})}/></label><label>Unit cost<input type="number" min="0" step="0.01" value={v.unitCost} onChange={e=>setV({...v,unitCost:Number(e.target.value)})}/></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" type="submit">Save item</button></div></form></div>
}

function AlertsPage({alerts,api,reload,notify,canWrite}:{alerts:Alert[];api:(p:string,o?:RequestInit)=>Promise<any>;reload():Promise<void>;notify:(s:string)=>void;canWrite:boolean}){
  const [status,setStatus]=useState('')
  const visible=alerts.filter(a=>!status||a.status===status)
  async function update(a:Alert,status:Alert['status']){try{await api(`/alerts/${a.id}/status?status=${status}`,{method:'PATCH'});notify(`Alert ${status.toLowerCase()}`);await reload()}catch(e:any){notify(e.message)}}
  return <div className="content"><div className="page-heading"><div><h2>Stock alerts</h2><p>Calculated from current inventory quantities.</p></div><div className="metric-inline"><span>New <b>{alerts.filter(a=>a.status==='NEW').length}</b></span><span>Active <b>{alerts.filter(a=>a.status!=='RESOLVED').length}</b></span></div></div><div className="toolbar"><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option>NEW</option><option>ACKNOWLEDGED</option><option>RESOLVED</option></select></div><div className="table-card"><div className="table-wrap"><table><thead><tr><th>SKU / Product</th><th>Warehouse</th><th>Quantity</th><th>Type</th><th>Recommended reorder</th><th>Status</th><th/></tr></thead><tbody>{visible.map(a=><tr key={a.id}><td><b>{a.inventory.sku}</b><small>{a.inventory.productName}</small></td><td>{a.inventory.warehouse}</td><td>{a.inventory.quantity}</td><td><span className={`pill ${a.alertType==='OUT_OF_STOCK'?'out':'low'}`}>{a.alertType.replace('_',' ')}</span></td><td>{a.recommendedReorderQuantity}</td><td>{a.status}</td><td>{canWrite&&<select className="status-select" value={a.status} onChange={e=>update(a,e.target.value as Alert['status'])}><option>NEW</option><option>ACKNOWLEDGED</option><option>RESOLVED</option></select>}</td></tr>)}</tbody></table>{!visible.length&&<Empty label="No alerts match this status"/>}</div></div></div>
}

function MovementsPage({inventory,movements,api,reload,notify,canWrite}:{inventory:Inventory[];movements:Movement[];api:(p:string,o?:RequestInit)=>Promise<any>;reload():Promise<void>;notify:(s:string)=>void;canWrite:boolean}){
  const [modal,setModal]=useState(false),[warehouse,setWarehouse]=useState(''),[dateFrom,setDateFrom]=useState(''),[dateTo,setDateTo]=useState('')
  const visible=movements.filter(m=>(!warehouse||m.inventory.warehouse===warehouse)&&(!dateFrom||m.createdAt.slice(0,10)>=dateFrom)&&(!dateTo||m.createdAt.slice(0,10)<=dateTo))
  return <div className="content"><div className="page-heading"><div><h2>Stock movements</h2><p>Complete transaction history.</p></div>{canWrite&&<button className="primary" onClick={()=>setModal(true)}><Plus size={16}/>Record movement</button>}</div><div className="toolbar"><select value={warehouse} onChange={e=>setWarehouse(e.target.value)}><option value="">All warehouses</option>{[...new Set(inventory.map(i=>i.warehouse))].map(w=><option key={w}>{w}</option>)}</select><label>Date from<input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/></label><label>Date to<input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)}/></label><button className="icon-button" title="Export movements" onClick={()=>window.open(`${API}/reports/movements/export?warehouse=${encodeURIComponent(warehouse)}&dateFrom=${dateFrom}&dateTo=${dateTo}`,'_blank')}><Download size={17}/></button></div><div className="table-card"><div className="table-wrap"><table><thead><tr><th>Date / Time</th><th>SKU / Product</th><th>Warehouse</th><th>Type</th><th>Quantity</th><th>Stock change</th><th>Reason</th></tr></thead><tbody>{visible.map(m=><tr key={m.id}><td>{new Date(m.createdAt).toLocaleString()}</td><td><b>{m.inventory.sku}</b><small>{m.inventory.productName}</small></td><td>{m.inventory.warehouse}</td><td><span className={`pill ${m.type==='OUT'?'out':m.type==='IN'?'healthy':'low'}`}>{m.type}</span></td><td>{m.quantity}</td><td>{m.previousQuantity} → {m.updatedQuantity}</td><td>{m.reason||'—'}</td></tr>)}</tbody></table>{!visible.length&&<Empty label="No movements for these filters"/>}</div></div>{modal&&<MovementModal inventory={inventory} onClose={()=>setModal(false)} onSave={async(v)=>{try{await api('/movements',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(v)});setModal(false);notify('Stock movement recorded');await reload()}catch(e:any){throw e}}}/>}</div>
}

function MovementModal({inventory,onClose,onSave}:{inventory:Inventory[];onClose():void;onSave:(v:any)=>Promise<void>}){
  const [v,setV]=useState({inventoryId:inventory[0]?.id||0,type:'IN',quantity:1,reason:''}),[error,setError]=useState('')
  async function submit(e:any){e.preventDefault();if(!v.inventoryId||v.quantity<=0){setError('Select an item and enter a positive quantity');return}try{await onSave(v)}catch(e:any){setError(e.message)}}
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-head"><h3>Record stock movement</h3><button type="button" onClick={onClose}><X size={18}/></button></div>{error&&<div className="form-error">{error}</div>}<div className="form-grid"><label>Inventory item<select value={v.inventoryId} onChange={e=>setV({...v,inventoryId:Number(e.target.value)})}><option value={0}>Select item</option>{inventory.map(i=><option key={i.id} value={i.id}>{i.sku} — {i.productName}</option>)}</select></label><label>Type<select value={v.type} onChange={e=>setV({...v,type:e.target.value})}><option value="IN">Stock IN</option><option value="OUT">Stock OUT</option><option value="ADJUSTMENT">Adjustment</option></select></label><label>Quantity<input type="number" min="1" value={v.quantity} onChange={e=>setV({...v,quantity:Number(e.target.value)})}/></label><label>Reason / description<input value={v.reason} onChange={e=>setV({...v,reason:e.target.value})}/></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" type="submit">Record movement</button></div></form></div>
}

function SuppliersPage({suppliers,inventory,api,reload,notify,canWrite}:{suppliers:Supplier[];inventory:Inventory[];api:(p:string,o?:RequestInit)=>Promise<any>;reload():Promise<void>;notify:(s:string)=>void;canWrite:boolean}){
  const [search,setSearch]=useState(''),[modal,setModal]=useState(false),[editing,setEditing]=useState<Supplier|null>(null),[details,setDetails]=useState<any>(null)
  const visible=suppliers.filter(s=>!search||s.name.toLowerCase().includes(search.toLowerCase())||s.email.toLowerCase().includes(search.toLowerCase()))
  async function remove(id:number){if(!window.confirm('Delete this supplier?'))return;try{await api(`/suppliers/${id}`,{method:'DELETE'});notify('Supplier deleted');await reload()}catch(e:any){notify(e.message)}}
  async function openDetails(s:Supplier){try{setDetails(await api(`/suppliers/${s.id}`))}catch(e:any){notify(e.message)}}
  return <div className="content"><div className="page-heading"><div><h2>Suppliers</h2><p>{visible.length} supplier records</p></div>{canWrite&&<button className="primary" onClick={()=>{setEditing(null);setModal(true)}}><Plus size={16}/>Add supplier</button>}</div><div className="toolbar"><label className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search supplier or email"/></label><button className="icon-button" title="Export suppliers" onClick={()=>window.open(`${API}/reports/suppliers/export`,'_blank')}><Download size={17}/></button></div><div className="supplier-grid">{visible.map(s=><article className="supplier-card" key={s.id}><div className="supplier-avatar">{s.name.slice(0,1)}</div><div className="supplier-info"><button className="link" onClick={()=>openDetails(s)}>{s.name}</button><small>{s.email}</small><span>{s.phone}</span></div><div className="supplier-meta"><b>{s.leadTimeDays} days</b><small>Lead time</small></div>{canWrite&&<div className="row-actions"><button title="Edit" onClick={()=>{setEditing(s);setModal(true)}}><Edit3 size={15}/></button><button title="Delete" onClick={()=>remove(s.id)}><Trash2 size={15}/></button></div>}</article>)}</div>{!visible.length&&<Empty label="No suppliers found"/>}{modal&&<SupplierModal supplier={editing} inventory={inventory} api={api} onClose={()=>setModal(false)} onSaved={async()=>{setModal(false);notify(editing?'Supplier updated':'Supplier created');await reload()}}/>}{details&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><h3>{details.supplier.name}</h3><button onClick={()=>setDetails(null)}><X size={18}/></button></div><p>{details.supplier.address}</p><p><b>Email:</b> {details.supplier.email}</p><p><b>Phone:</b> {details.supplier.phone}</p><p><b>Lead time:</b> {details.supplier.leadTimeDays} days</p><h4>Mapped products</h4>{details.products.length?<ul>{details.products.map((p:any)=><li key={p.id}>{p.inventory.sku} — {p.inventory.productName}</li>)}</ul>:<Empty label="No mapped products"/>}<div className="modal-actions"><button className="secondary" onClick={()=>setDetails(null)}>Close</button></div></div></div>}</div>
}

function SupplierModal({supplier,inventory,api,onClose,onSaved}:{supplier:Supplier|null;inventory:Inventory[];api:(p:string,o?:RequestInit)=>Promise<any>;onClose():void;onSaved():Promise<void>}){
  const [v,setV]=useState({name:supplier?.name||'',email:supplier?.email||'',phone:supplier?.phone||'',address:supplier?.address||'',leadTimeDays:supplier?.leadTimeDays||1})
  const [ids,setIds]=useState<number[]>([]),[error,setError]=useState('')
  useEffect(()=>{if(supplier)api(`/suppliers/${supplier.id}`).then(d=>setIds(d.products.map((p:any)=>p.inventory.id))).catch(()=>{})},[supplier])
  async function submit(e:any){e.preventDefault();if(!v.name.trim()||!/.+@.+\..+/.test(v.email)||!v.phone.trim()||!v.address.trim()||v.leadTimeDays<0){setError('Enter valid supplier details and an email address');return}try{let saved:any=await api(supplier?`/suppliers/${supplier.id}`:'/suppliers',{method:supplier?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(v)});await api(`/suppliers/${saved.id}/products`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(ids)});await onSaved()}catch(e:any){setError(e.message)}}
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-head"><h3>{supplier?'Edit supplier':'Add supplier'}</h3><button type="button" onClick={onClose}><X size={18}/></button></div>{error&&<div className="form-error">{error}</div>}<div className="form-grid"><label>Supplier name<input value={v.name} onChange={e=>setV({...v,name:e.target.value})}/></label><label>Email<input type="email" value={v.email} onChange={e=>setV({...v,email:e.target.value})}/></label><label>Phone<input value={v.phone} onChange={e=>setV({...v,phone:e.target.value})}/></label><label>Address<input value={v.address} onChange={e=>setV({...v,address:e.target.value})}/></label><label>Lead time (days)<input type="number" min="0" value={v.leadTimeDays} onChange={e=>setV({...v,leadTimeDays:Number(e.target.value)})}/></label></div><label className="product-map">Supplier-product mapping<div>{inventory.map(i=><label key={i.id}><input type="checkbox" checked={ids.includes(i.id)} onChange={e=>setIds(e.target.checked?[...ids,i.id]:ids.filter(id=>id!==i.id))}/>{i.sku} — {i.productName}</label>)}</div></label><div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" type="submit">Save supplier</button></div></form></div>
}

function OrdersPage({orders,suppliers,inventory,api,reload,notify,canWrite}:{orders:PO[];suppliers:Supplier[];inventory:Inventory[];api:(p:string,o?:RequestInit)=>Promise<any>;reload():Promise<void>;notify:(s:string)=>void;canWrite:boolean}){
  const [modal,setModal]=useState(false),[status,setStatus]=useState('')
  const visible=orders.filter(o=>!status||o.status===status)
  async function setOrderStatus(o:PO,status:PO['status']){try{await api(`/purchase-orders/${o.id}/status?status=${status}`,{method:'PATCH'});notify(status==='RECEIVED'?'Order received; stock updated':'Purchase order status updated');await reload()}catch(e:any){notify(e.message)}}
  async function remove(o:PO){if(!window.confirm('Delete this purchase order?'))return;try{await api(`/purchase-orders/${o.id}`,{method:'DELETE'});notify('Purchase order deleted');await reload()}catch(e:any){notify(e.message)}}
  return <div className="content"><div className="page-heading"><div><h2>Purchase orders</h2><p>{visible.length} orders</p></div>{canWrite&&<button className="primary" onClick={()=>setModal(true)}><Plus size={16}/>Create order</button>}</div><div className="toolbar"><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{['DRAFT','PENDING','ORDERED','RECEIVED','CANCELLED'].map(s=><option key={s}>{s}</option>)}</select><button className="icon-button" title="Export purchase orders" onClick={()=>window.open(`${API}/reports/purchase-orders/export`,'_blank')}><Download size={17}/></button></div><div className="table-card"><div className="table-wrap"><table><thead><tr><th>PO</th><th>Supplier</th><th>Order date</th><th>Expected</th><th>Lines</th><th>Status</th><th/></tr></thead><tbody>{visible.map(o=><tr key={o.id}><td><b>PO-{String(o.id).padStart(4,'0')}</b></td><td>{o.supplier.name}</td><td>{o.orderDate}</td><td>{o.expectedDeliveryDate||'—'}</td><td>{o.items.length}</td><td><span className={`pill ${o.status==='RECEIVED'?'healthy':o.status==='CANCELLED'?'out':'low'}`}>{o.status}</span></td><td>{canWrite&&<div className="row-actions"><select className="status-select" disabled={o.status==='RECEIVED'} value={o.status} onChange={e=>setOrderStatus(o,e.target.value as PO['status'])}>{['DRAFT','PENDING','ORDERED','RECEIVED','CANCELLED'].map(s=><option key={s}>{s}</option>)}</select>{o.status!=='RECEIVED'&&<button title="Delete" onClick={()=>remove(o)}><Trash2 size={15}/></button>}</div>}</td></tr>)}</tbody></table>{!visible.length&&<Empty label="No purchase orders"/>}</div></div>{modal&&<OrderModal suppliers={suppliers} inventory={inventory} onClose={()=>setModal(false)} onSave={async(v)=>{try{await api('/purchase-orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(v)});setModal(false);notify('Purchase order created');await reload()}catch(e:any){throw e}}}/>}</div>
}

function OrderModal({suppliers,inventory,onClose,onSave}:{suppliers:Supplier[];inventory:Inventory[];onClose():void;onSave:(v:any)=>Promise<void>}){
  const [v,setV]=useState({supplierId:suppliers[0]?.id||0,orderDate:new Date().toISOString().slice(0,10),expectedDeliveryDate:'',status:'DRAFT',items:[{inventoryId:inventory[0]?.id||0,quantity:1}]}),[error,setError]=useState('')
  async function submit(e:any){e.preventDefault();try{if(!v.supplierId||v.items.some(i=>!i.inventoryId||i.quantity<=0))throw new Error('Select a supplier and valid products');await onSave(v)}catch(e:any){setError(e.message)}}
  return <div className="modal-backdrop"><form className="modal wide" onSubmit={submit}><div className="modal-head"><h3>Create purchase order</h3><button type="button" onClick={onClose}><X size={18}/></button></div>{error&&<div className="form-error">{error}</div>}<div className="form-grid"><label>Supplier<select value={v.supplierId} onChange={e=>setV({...v,supplierId:Number(e.target.value)})}>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Order date<input type="date" value={v.orderDate} onChange={e=>setV({...v,orderDate:e.target.value})}/></label><label>Expected delivery<input type="date" value={v.expectedDeliveryDate} onChange={e=>setV({...v,expectedDeliveryDate:e.target.value})}/></label><label>Status<select value={v.status} onChange={e=>setV({...v,status:e.target.value})}>{['DRAFT','PENDING','ORDERED','RECEIVED','CANCELLED'].map(s=><option key={s}>{s}</option>)}</select></label></div><div className="line-editor"><h4>Products</h4>{v.items.map((line,index)=><div className="line-row" key={index}><select value={line.inventoryId} onChange={e=>setV({...v,items:v.items.map((l,i)=>i===index?{...l,inventoryId:Number(e.target.value)}:l)})}>{inventory.map(i=><option key={i.id} value={i.id}>{i.sku} — {i.productName}</option>)}</select><input type="number" min="1" value={line.quantity} onChange={e=>setV({...v,items:v.items.map((l,i)=>i===index?{...l,quantity:Number(e.target.value)}:l)})}/><button type="button" disabled={v.items.length===1} onClick={()=>setV({...v,items:v.items.filter((_,i)=>i!==index)})}><Trash2 size={15}/></button></div>)}<button type="button" className="secondary" onClick={()=>setV({...v,items:[...v.items,{inventoryId:inventory[0]?.id||0,quantity:1}]})}><Plus size={15}/>Add line</button></div><div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" type="submit">Create order</button></div></form></div>
}

function SimulationPage({inventory,api}:{inventory:Inventory[];api:(p:string,o?:RequestInit)=>Promise<any>}){
  const [selected,setSelected]=useState(inventory[0]?.id||0),[delay,setDelay]=useState(7),[increase,setIncrease]=useState(20),[result,setResult]=useState<any>(null),[error,setError]=useState('')
  async function run(){setError('');try{setResult(await api('/simulations/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({inventoryId:selected,delayDays:delay,demandIncreasePercent:increase})}))}catch(e:any){setError(e.message)}}
  const item=inventory.find(i=>i.id===selected)
  return <div className="content"><div className="page-heading"><div><h2>What-if disruption lab</h2><p>Estimate stock impact under supplier delay and demand change.</p></div></div><div className="simulation-layout"><section className="chart-card controls-card"><h3>Scenario inputs</h3><label>Inventory item<select value={selected} onChange={e=>{setSelected(Number(e.target.value));setResult(null)}}>{inventory.map(i=><option key={i.id} value={i.id}>{i.sku} — {i.productName}</option>)}</select></label><label>Supplier delay <b>{delay} days</b><input type="range" min="0" max="60" value={delay} onChange={e=>setDelay(Number(e.target.value))}/></label><label>Demand increase <b>{increase}%</b><input type="range" min="0" max="150" step="5" value={increase} onChange={e=>setIncrease(Number(e.target.value))}/></label><button className="primary" disabled={!selected} onClick={run}><FlaskConical size={16}/>Run simulation</button>{error&&<div className="form-error">{error}</div>}</section><section className="chart-card simulation-result"><h3>Projected outcome</h3>{result?<><div className={`risk-banner ${result.riskLevel.toLowerCase()} `}><AlertTriangle size={18}/><div><span>Stockout risk</span><strong>{result.riskLevel}</strong></div></div><div className="result-metrics"><div><span>Current stock</span><b>{result.currentStock}</b></div><div><span>Stock after delay</span><b>{result.stockAfterDelay}</b></div><div><span>Days of cover</span><b>{result.estimatedDaysOfCover}</b></div><div><span>Estimated daily demand</span><b>{result.estimatedDailyDemand}</b></div></div><div className="simulation-note"><b>{result.illustrativeBaseline?'Illustrative baseline':'History-based estimate'}</b><p>{result.explanation}</p></div><div className="recommendation"><span>Recommended action</span><strong>{result.recommendedAction}</strong><small>Reorder quantity: {result.recommendedReorderQuantity} units</small></div></>:<Empty label={item?'Choose inputs and run a scenario':'Add inventory before running a scenario'}/>}</section></div></div>
}

function ReportsPage({download,inventory,role}:{download:(p:string)=>void;inventory:Inventory[];role:Role}){
  const [warehouse,setWarehouse]=useState(''),[status,setStatus]=useState(''),[dateFrom,setDateFrom]=useState(''),[dateTo,setDateTo]=useState('')
  const warehouses=[...new Set(inventory.map(i=>i.warehouse))]
  const reports=[
    ['Inventory report','All SKU quantities and stock health',`/reports/inventory/export?warehouse=${encodeURIComponent(warehouse)}&status=${status}`],
    ['Low-stock report','Items at or below reorder level',`/reports/low-stock/export?warehouse=${encodeURIComponent(warehouse)}`],
    ['Stock movement report','Transactions filtered by date and warehouse',`/reports/movements/export?warehouse=${encodeURIComponent(warehouse)}&dateFrom=${dateFrom}&dateTo=${dateTo}`],
    ['Supplier report','Supplier details and lead times','/reports/suppliers/export'],
    ['Purchase order report','Order status and line summary','/reports/purchase-orders/export']
  ]
  return <div className="content"><div className="page-heading"><div><h2>Reports & exports</h2><p>CSV exports that match the selected filters.</p></div></div><div className="toolbar report-filters"><select value={warehouse} onChange={e=>setWarehouse(e.target.value)}><option value="">All warehouses</option>{warehouses.map(w=><option key={w}>{w}</option>)}</select><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All stock statuses</option><option value="HEALTHY">Healthy</option><option value="LOW_STOCK">Low stock</option><option value="OUT_OF_STOCK">Out of stock</option></select><label>Date from<input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/></label><label>Date to<input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)}/></label></div><div className="report-grid">{reports.map(([title,desc,path])=><article className="report-card" key={title}><div className="report-icon"><FileBarChart size={21}/></div><div><h3>{title}</h3><p>{desc}</p></div><button className="secondary" onClick={()=>download(path)}><Download size={16}/>Export CSV</button></article>)}</div></div>
}

function UserAdminPage({api}:{api:(p:string,o?:RequestInit)=>Promise<any>}){
  const [users,setUsers]=useState<User[]>([])
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)

  async function reload(){
    setError('')
    try{setUsers(await api('/admin/users'))}catch(e:any){setError(e.message||'Could not load users')}
  }

  useEffect(()=>{reload()},[])

  async function update(id:number,role:Role,active:boolean){
    setBusy(true);setError('')
    try{const updated=await api(`/admin/users/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({role,active})});setUsers(current=>current.map(user=>user.id===id?updated:user))}catch(e:any){setError(e.message||'Could not update user')}
    finally{setBusy(false)}
  }

  return <div className="content">
    <div className="page-heading"><div><h2>User administration</h2><p>Manage account roles and access.</p></div><button className="secondary" disabled={busy} onClick={reload}><RefreshCw size={16}/>Refresh</button></div>
    {error&&<div className="form-error">{error}</div>}
    <div className="table-card"><div className="table-wrap"><table><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Created</th></tr></thead><tbody>{users.map(user=><tr key={user.id}><td><b>{user.displayName}</b><small>{user.email}</small></td><td><select className="status-select" disabled={busy} value={user.role} onChange={e=>update(user.id,e.target.value as Role,user.active)}>{(['ADMIN','INVENTORY_MANAGER','PROCUREMENT_STAFF','VIEWER'] as Role[]).map(role=><option key={role} value={role}>{role.replace(/_/g,' ')}</option>)}</select></td><td><label style={{display:'inline-flex',alignItems:'center',gap:'7px'}}><input type="checkbox" disabled={busy} checked={user.active} onChange={e=>update(user.id,user.role,e.target.checked)}/>Active</label></td><td>{user.createdAt?new Date(user.createdAt).toLocaleDateString():''}</td></tr>)}</tbody></table>{!users.length&&!error&&<Empty label="No users found"/>}</div></div>
  </div>
}

