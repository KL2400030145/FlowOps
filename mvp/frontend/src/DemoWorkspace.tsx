import { useEffect, useMemo, useState, FormEvent } from 'react'
import {
  LayoutDashboard, Package, Building2, ShoppingCart, FileBarChart, Bell, UserCircle,
  Settings, Users, Search, Plus, Edit3, Trash2, Download, RefreshCw, LogOut,
  Menu, X, CheckCircle2, AlertTriangle, PackageCheck, Clock3, ShieldCheck
} from 'lucide-react'
import {
  DemoData, DemoInventory, DemoSupplier, DemoOrder, DemoRole, DEMO_ROLE_KEY,
  loadDemoData, saveDemoData, resetDemoData
} from './demoData'
import { allowedPages, canAccessPage, canWrite, type DemoPage } from './demoPermissions'

type Props = { role: DemoRole; onExit: () => void }

const roleNames: Record<DemoRole,string> = {
  ADMIN:'Administrator', INVENTORY_MANAGER:'Inventory Manager',
  PROCUREMENT_STAFF:'Procurement Staff', VIEWER:'Viewer'
}

const pageLabels: Record<DemoPage,string> = {
  Dashboard:'Dashboard', Inventory:'Inventory', Suppliers:'Suppliers',
  'Purchase Orders':'Purchase Orders', Analytics:'Analytics',
  Notifications:'Notifications', Profile:'Profile', Settings:'Settings',
  'User Administration':'User Administration'
}

const icons: Record<DemoPage, typeof LayoutDashboard> = {
  Dashboard:LayoutDashboard, Inventory:Package, Suppliers:Building2,
  'Purchase Orders':ShoppingCart, Analytics:FileBarChart, Notifications:Bell,
  Profile:UserCircle, Settings:Settings, 'User Administration':Users
}

export default function DemoWorkspace({ role, onExit }: Props) {
  const [data,setData]=useState<DemoData>(loadDemoData)
  const [menu,setMenu]=useState(false)
  const [toast,setToast]=useState('')
  const [page,setPage]=useState<DemoPage>(()=>{const hash=decodeURIComponent(location.hash.replace(/^#demo\/?/,'').replace(/-/g,' ')).trim();const match=allowedPages(role).find(p=>p.toLowerCase()===hash.toLowerCase());return match||'Dashboard'})

  useEffect(()=>{
    const handler=()=>{const hash=decodeURIComponent(location.hash.replace(/^#demo\/?/,'').replace(/-/g,' ')).trim();const match=allowedPages(role).find(p=>p.toLowerCase()===hash.toLowerCase());setPage(match&&canAccessPage(role,match)?match:'Dashboard')}
    window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)
  },[role])

  useEffect(()=>{
    if(location.hash!==`#demo/${page.toLowerCase().replace(/ /g,'-')}`) history.replaceState(null,'',`#demo/${page.toLowerCase().replace(/ /g,'-')}`)
  },[page])

  useEffect(()=>{saveDemoData(data)},[data])
  useEffect(()=>{if(toast){const timer=setTimeout(()=>setToast(''),3000);return()=>clearTimeout(timer)}},[toast])

  function navigate(next:DemoPage){if(canAccessPage(role,next)){setPage(next);setMenu(false)}}
  function reset(){setData(resetDemoData());setToast('Demo data restored')}
  function exit(){sessionStorage.removeItem(DEMO_ROLE_KEY);history.replaceState(null,'',location.pathname+location.search);onExit()}

  return <div className="app-shell demo-shell">
    <aside className={`sidebar ${menu?'open':''}`}>
      <div className="brand"><div className="brand-mark">F</div><div><strong>FlowOps</strong><span>Supply Intelligence</span></div></div>
      <div className="demo-mode-label"><span/>DEMO WORKSPACE</div>
      <nav>{allowedPages(role).filter(p=>p==='Dashboard'||p==='Inventory'||p==='Suppliers'||p==='Purchase Orders'||p==='Analytics'||p==='Notifications'||p==='User Administration'||p==='Settings'||p==='Profile').map(p=>{const Icon=icons[p];return <button key={p} className={page===p?'active':''} onClick={()=>navigate(p)}><Icon size={18}/><span>{pageLabels[p]}</span></button>})}</nav>
      <div className="sidebar-foot"><span className="live-dot demo-live"/>Sample data <b>{roleNames[role]}</b></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <button className="icon-button menu-button" onClick={()=>setMenu(value=>!value)}><Menu size={20}/></button>
        <div><span className="breadcrumb">DEMO WORKSPACE / {pageLabels[page].toUpperCase()}</span><h1>{pageLabels[page]}</h1></div>
        <div className="account-actions"><span>{roleNames[role]} · Demo</span><button className="icon-button" title="Reset demo data" onClick={reset}><RefreshCw size={18}/></button><button className="icon-button exit-demo" title="Exit demo" onClick={exit}><LogOut size={18}/></button></div>
      </header>
      {page==='Dashboard'&&<DemoDashboard data={data} role={role} navigate={navigate}/>}
      {page==='Inventory'&&<DemoInventoryPage data={data} setData={setData} role={role} notify={setToast}/>}
      {page==='Suppliers'&&<DemoSuppliersPage data={data} setData={setData} role={role} notify={setToast}/>}
      {page==='Purchase Orders'&&<DemoOrdersPage data={data} setData={setData} role={role} notify={setToast}/>}
      {page==='Analytics'&&<DemoAnalytics data={data}/>}
      {page==='Notifications'&&<DemoNotifications data={data} setData={setData}/>}
      {page==='Profile'&&<DemoProfile role={role}/>}
      {page==='Settings'&&<DemoSettings role={role} reset={reset}/>}
      {page==='User Administration'&&role==='ADMIN'&&<DemoUsers role={role}/>}
    </main>
    {toast&&<div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
  </div>
}

function DemoDashboard({data,role,navigate}:{data:DemoData;role:DemoRole;navigate:(p:DemoPage)=>void}){
  const inventoryValue=data.inventory.reduce((sum,item)=>sum+item.quantity*item.unitCost,0)
  const low=data.inventory.filter(item=>item.quantity<=item.reorderLevel).length
  const pending=data.orders.filter(order=>order.status==='PENDING'||order.status==='ORDERED').length
  const cards=[
    ['Inventory value',`₹${(inventoryValue/100000).toFixed(2)}L`,`All warehouses`],
    ['Products',String(data.inventory.length),'Active SKUs'],
    ['Low stock',String(low),'Needs attention'],
    ['Pending POs',String(pending),'Open orders'],
    ['Suppliers',String(data.suppliers.length),'Active partners']
  ]
  return <div className="content">
    <div className="page-heading"><div><h2>Operations overview</h2><p>Live sample workspace · {roleNames[role]}</p></div>{canWrite(role,'inventory')&&<button className="secondary" onClick={()=>navigate('Inventory')}><Plus size={16}/>Manage inventory</button>}</div>
    <div className="metric-grid">{cards.map(([title,value,note])=><div className="metric-card" key={title}><span>{title}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
    <div className="chart-grid">
      <section className="chart-card"><div className="card-heading"><h3>Warehouse stock</h3><p>Units by location</p></div>{['Mumbai Central','Pune West','Bengaluru South'].map(name=>{const value=data.inventory.filter(i=>i.warehouse===name).reduce((sum,i)=>sum+i.quantity,0);return <div className="bar-row" key={name}><div><span>{name}</span><b>{value}</b></div><div className="bar-track"><div style={{width:`${Math.min(100,value/3)}%`}}/></div></div>})}</section>
      <section className="chart-card"><div className="card-heading"><h3>Stock health</h3><p>Availability by status</p></div><div className="health-list">{[['Healthy',data.inventory.filter(i=>i.quantity>i.reorderLevel).length,'green'],['Low stock',data.inventory.filter(i=>i.quantity>0&&i.quantity<=i.reorderLevel).length,'amber'],['Out of stock',data.inventory.filter(i=>i.quantity===0).length,'red']].map(([label,value,color])=><div key={String(label)}><i className={String(color)}/><span>{label}</span><b>{value}</b></div>)}</div></section>
      <section className="chart-card"><div className="card-heading"><h3>Recent activity</h3><p>Latest movement records</p></div>{data.movements.slice(0,4).map(m=>{const item=data.inventory.find(i=>i.id===m.inventoryId);return <div className="rank-row" key={m.id}><span>{item?.sku||'Unknown'} · {m.type}</span><b>{m.quantity}</b></div>})}</section>
      <section className="chart-card chart-wide"><div className="card-heading"><h3>Movement trend</h3><p>Four latest sample movements</p></div><div className="demo-bars">{[55,72,46,84,64,91,68].map((height,index)=><div key={index}><i style={{height:`${height}%`}}/><small>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index]}</small></div>)}</div></section>
    </div>
  </div>
}

function DemoInventoryPage({data,setData,role,notify}:{data:DemoData;setData:(v:DemoData)=>void;role:DemoRole;notify:(v:string)=>void}){
  const [search,setSearch]=useState('')
  const [status,setStatus]=useState('')
  const [modal,setModal]=useState(false)
  const [editing,setEditing]=useState<DemoInventory|null>(null)
  const writable=canWrite(role,'inventory')
  const visible=data.inventory.filter(i=>(!search||`${i.sku} ${i.productName} ${i.warehouse}`.toLowerCase().includes(search.toLowerCase()))&&(!status||(status==='out'?i.quantity===0:status==='low'?i.quantity>0&&i.quantity<=i.reorderLevel:i.quantity>i.reorderLevel)))
  function remove(id:number){if(!confirm('Delete this demo inventory record?'))return;setData({...data,inventory:data.inventory.filter(i=>i.id!==id)});notify('Demo inventory record deleted')}
  return <div className="content"><div className="page-heading"><div><h2>Inventory</h2><p>{visible.length} of {data.inventory.length} sample records</p></div>{writable&&<button className="primary" onClick={()=>{setEditing(null);setModal(true)}}><Plus size={16}/>Add product</button>}</div>
    <div className="toolbar"><label className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search SKU, product or warehouse"/></label><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All stock status</option><option value="healthy">Healthy</option><option value="low">Low stock</option><option value="out">Out of stock</option></select></div>
    <div className="table-card"><div className="table-wrap"><table><thead><tr><th>SKU / Product</th><th>Warehouse</th><th>On hand</th><th>Reorder</th><th>Unit cost</th><th>Status</th>{writable&&<th/>}</tr></thead><tbody>{visible.map(i=><tr key={i.id}><td><b>{i.sku}</b><small>{i.productName}</small></td><td>{i.warehouse}</td><td><strong>{i.quantity}</strong></td><td>{i.reorderLevel}</td><td>₹{i.unitCost.toLocaleString('en-IN')}</td><td><span className={`pill ${i.quantity===0?'out':i.quantity<=i.reorderLevel?'low':'healthy'}`}>{i.quantity===0?'Out of stock':i.quantity<=i.reorderLevel?'Low stock':'Healthy'}</span></td>{writable&&<td><div className="row-actions"><button title="Edit" onClick={()=>{setEditing(i);setModal(true)}}><Edit3 size={15}/></button><button title="Delete" onClick={()=>remove(i.id)}><Trash2 size={15}/></button></div></td>}</tr>)}</tbody></table>{!visible.length&&<div className="empty-state">No sample inventory matches these filters</div>}</div></div>
    {modal&&<InventoryModal item={editing} onClose={()=>setModal(false)} onSave={item=>{const inventory=editing?data.inventory.map(i=>i.id===editing.id?{...item,id:i.id}:i):[...data.inventory,{...item,id:Math.max(0,...data.inventory.map(i=>i.id))+1}];setData({...data,inventory});setModal(false);notify(editing?'Demo inventory updated':'Demo product added')}}/>}
  </div>
}

function InventoryModal({item,onClose,onSave}:{item:DemoInventory|null;onClose():void;onSave:(v:Omit<DemoInventory,'id'>)=>void}){
  const [v,setV]=useState({sku:item?.sku||'',productName:item?.productName||'',warehouse:item?.warehouse||'',quantity:item?.quantity||0,reorderLevel:item?.reorderLevel||0,unitCost:item?.unitCost||0})
  const [error,setError]=useState('')
  function submit(e:FormEvent){e.preventDefault();if(!v.sku.trim()||!v.productName.trim()||!v.warehouse.trim()||v.quantity<0||v.reorderLevel<0||v.unitCost<0){setError('Complete all fields with valid non-negative values');return}onSave(v)}
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-head"><h3>{item?'Edit demo product':'Add demo product'}</h3><button type="button" onClick={onClose}><X size={18}/></button></div>{error&&<div className="form-error">{error}</div>}<div className="form-grid">{[
    ['SKU','sku','text'],['Product name','productName','text'],['Warehouse','warehouse','text'],['Quantity','quantity','number'],['Reorder level','reorderLevel','number'],['Unit cost','unitCost','number']
  ].map(([label,key,type])=><label key={key}>{label}<input type={type} min={type==='number'?0:undefined} value={String(v[key as keyof typeof v])} onChange={e=>setV({...v,[key]:type==='number'?Number(e.target.value):e.target.value})}/></label>)}</div><div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save product</button></div></form></div>
}

function DemoSuppliersPage({data,setData,role,notify}:{data:DemoData;setData:(v:DemoData)=>void;role:DemoRole;notify:(v:string)=>void}){
  const [search,setSearch]=useState('')
  const [editing,setEditing]=useState<DemoSupplier|null>(null)
  const [modal,setModal]=useState(false)
  const writable=canWrite(role,'suppliers')
  const visible=data.suppliers.filter(s=>`${s.name} ${s.email} ${s.address}`.toLowerCase().includes(search.toLowerCase()))
  function remove(id:number){if(!confirm('Delete this demo supplier?'))return;setData({...data,suppliers:data.suppliers.filter(s=>s.id!==id),orders:data.orders.filter(o=>o.supplierId!==id)});notify('Demo supplier deleted')}
  return <div className="content"><div className="page-heading"><div><h2>Suppliers</h2><p>{visible.length} active sample partners</p></div>{writable&&<button className="primary" onClick={()=>{setEditing(null);setModal(true)}}><Plus size={16}/>Add supplier</button>}</div><div className="toolbar"><label className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search supplier or email"/></label></div><div className="supplier-grid">{visible.map(s=><article className="supplier-card" key={s.id}><div className="supplier-avatar">{s.name.slice(0,1)}</div><div className="supplier-info"><b>{s.name}</b><small>{s.email}</small><span>{s.phone}</span><span className={`pill ${s.status==='ACTIVE'?'healthy':'low'}`}>{s.status}</span></div><div className="supplier-meta"><b>{s.leadTimeDays} days</b><small>Lead time</small></div>{writable&&<div className="row-actions"><button title="Edit" onClick={()=>{setEditing(s);setModal(true)}}><Edit3 size={15}/></button><button title="Delete" onClick={()=>remove(s.id)}><Trash2 size={15}/></button></div>}</article>)}</div>{!visible.length&&<div className="empty-state">No sample suppliers match this search</div>}
    {modal&&<SupplierModal item={editing} onClose={()=>setModal(false)} onSave={supplier=>{const suppliers=editing?data.suppliers.map(s=>s.id===editing.id?{...supplier,id:s.id}:s):[...data.suppliers,{...supplier,id:Math.max(0,...data.suppliers.map(s=>s.id))+1}];setData({...data,suppliers});setModal(false);notify(editing?'Demo supplier updated':'Demo supplier added')}}/>}
  </div>
}

function SupplierModal({item,onClose,onSave}:{item:DemoSupplier|null;onClose():void;onSave:(v:Omit<DemoSupplier,'id'>)=>void}){
  const [v,setV]=useState({name:item?.name||'',email:item?.email||'',phone:item?.phone||'',address:item?.address||'',leadTimeDays:item?.leadTimeDays||7,status:item?.status||'ACTIVE' as DemoSupplier['status']})
  const [error,setError]=useState('')
  function submit(e:FormEvent){e.preventDefault();if(!v.name.trim()||!/.+@.+\..+/.test(v.email)||!v.phone.trim()||!v.address.trim()){setError('Enter complete supplier details and a valid email');return}onSave(v)}
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-head"><h3>{item?'Edit demo supplier':'Add demo supplier'}</h3><button type="button" onClick={onClose}><X size={18}/></button></div>{error&&<div className="form-error">{error}</div>}<div className="form-grid"><label>Supplier name<input value={v.name} onChange={e=>setV({...v,name:e.target.value})}/></label><label>Email<input type="email" value={v.email} onChange={e=>setV({...v,email:e.target.value})}/></label><label>Phone<input value={v.phone} onChange={e=>setV({...v,phone:e.target.value})}/></label><label>Address<input value={v.address} onChange={e=>setV({...v,address:e.target.value})}/></label><label>Lead time (days)<input type="number" min="0" value={v.leadTimeDays} onChange={e=>setV({...v,leadTimeDays:Number(e.target.value)})}/></label><label>Status<select value={v.status} onChange={e=>setV({...v,status:e.target.value as DemoSupplier['status']})}><option>ACTIVE</option><option>ON_HOLD</option></select></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save supplier</button></div></form></div>
}

function DemoOrdersPage({data,setData,role,notify}:{data:DemoData;setData:(v:DemoData)=>void;role:DemoRole;notify:(v:string)=>void}){
  const [status,setStatus]=useState('')
  const [modal,setModal]=useState(false)
  const [editing,setEditing]=useState<DemoOrder|null>(null)
  const writable=canWrite(role,'procurement')
  const visible=data.orders.filter(o=>!status||o.status===status)
  function remove(id:number){if(!confirm('Delete this demo purchase order?'))return;setData({...data,orders:data.orders.filter(o=>o.id!==id)});notify('Demo purchase order deleted')}
  function updateStatus(order:DemoOrder,status:DemoOrder['status']){setData({...data,orders:data.orders.map(o=>o.id===order.id?{...o,status}:o)});notify(`Demo order ${status.toLowerCase()}`)}
  return <div className="content"><div className="page-heading"><div><h2>Purchase orders</h2><p>{visible.length} sample orders</p></div>{writable&&<button className="primary" onClick={()=>{setEditing(null);setModal(true)}}><Plus size={16}/>Create order</button>}</div><div className="toolbar"><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{['DRAFT','PENDING','ORDERED','RECEIVED','CANCELLED'].map(s=><option key={s}>{s}</option>)}</select></div><div className="table-card"><div className="table-wrap"><table><thead><tr><th>PO</th><th>Supplier</th><th>Order date</th><th>Expected</th><th>Lines</th><th>Status</th>{writable&&<th/>}</tr></thead><tbody>{visible.map(o=>{const supplier=data.suppliers.find(s=>s.id===o.supplierId);return <tr key={o.id}><td><b>PO-{String(o.id).padStart(4,'0')}</b></td><td>{supplier?.name||'Unknown supplier'}</td><td>{o.orderDate}</td><td>{o.expectedDeliveryDate||'—'}</td><td>{o.items.length}</td><td><span className={`pill ${o.status==='RECEIVED'?'healthy':o.status==='CANCELLED'?'out':'low'}`}>{o.status}</span></td>{writable&&<td><div className="row-actions"><select className="status-select" value={o.status} onChange={e=>updateStatus(o,e.target.value as DemoOrder['status'])}>{['DRAFT','PENDING','ORDERED','RECEIVED','CANCELLED'].map(s=><option key={s}>{s}</option>)}</select><button title="Edit" onClick={()=>{setEditing(o);setModal(true)}}><Edit3 size={15}/></button><button title="Delete" onClick={()=>remove(o.id)}><Trash2 size={15}/></button></div></td>}</tr>})}</tbody></table>{!visible.length&&<div className="empty-state">No sample purchase orders match this filter</div>}</div></div>
    {modal&&<OrderModal data={data} item={editing} onClose={()=>setModal(false)} onSave={order=>{const orders=editing?data.orders.map(o=>o.id===editing.id?{...order,id:o.id}:o):[...data.orders,{...order,id:Math.max(1000,...data.orders.map(o=>o.id))+1}];setData({...data,orders});setModal(false);notify(editing?'Demo order updated':'Demo purchase order created')}}/>}
  </div>
}

function OrderModal({data,item,onClose,onSave}:{data:DemoData;item:DemoOrder|null;onClose():void;onSave:(v:Omit<DemoOrder,'id'>)=>void}){
  const [v,setV]=useState({supplierId:item?.supplierId||data.suppliers[0]?.id||0,orderDate:item?.orderDate||new Date().toISOString().slice(0,10),expectedDeliveryDate:item?.expectedDeliveryDate||'',status:item?.status||'DRAFT' as DemoOrder['status'],items:item?.items||[{inventoryId:data.inventory[0]?.id||0,quantity:1}]})
  const [error,setError]=useState('')
  function submit(e:FormEvent){e.preventDefault();if(!v.supplierId||v.items.some(i=>!i.inventoryId||i.quantity<=0)){setError('Select a supplier and valid products');return}onSave(v)}
  return <div className="modal-backdrop"><form className="modal wide" onSubmit={submit}><div className="modal-head"><h3>{item?'Edit demo purchase order':'Create demo purchase order'}</h3><button type="button" onClick={onClose}><X size={18}/></button></div>{error&&<div className="form-error">{error}</div>}<div className="form-grid"><label>Supplier<select value={v.supplierId} onChange={e=>setV({...v,supplierId:Number(e.target.value)})}>{data.suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Order date<input type="date" value={v.orderDate} onChange={e=>setV({...v,orderDate:e.target.value})}/></label><label>Expected delivery<input type="date" value={v.expectedDeliveryDate} onChange={e=>setV({...v,expectedDeliveryDate:e.target.value})}/></label><label>Status<select value={v.status} onChange={e=>setV({...v,status:e.target.value as DemoOrder['status']})}>{['DRAFT','PENDING','ORDERED','RECEIVED','CANCELLED'].map(s=><option key={s}>{s}</option>)}</select></label></div><div className="line-editor"><h4>Products</h4>{v.items.map((line,index)=><div className="line-row" key={index}><select value={line.inventoryId} onChange={e=>setV({...v,items:v.items.map((l,i)=>i===index?{...l,inventoryId:Number(e.target.value)}:l)})}>{data.inventory.map(i=><option key={i.id} value={i.id}>{i.sku} — {i.productName}</option>)}</select><input type="number" min="1" value={line.quantity} onChange={e=>setV({...v,items:v.items.map((l,i)=>i===index?{...l,quantity:Number(e.target.value)}:l)})}/><button type="button" disabled={v.items.length===1} onClick={()=>setV({...v,items:v.items.filter((_,i)=>i!==index)})}><Trash2 size={15}/></button></div>)}<button type="button" className="secondary" onClick={()=>setV({...v,items:[...v.items,{inventoryId:data.inventory[0]?.id||0,quantity:1}]})}><Plus size={15}/>Add line</button></div><div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save order</button></div></form></div>
}

function DemoAnalytics({data}:{data:DemoData}){
  const [range,setRange]=useState('30')
  const inventoryValue=data.inventory.reduce((sum,i)=>sum+i.quantity*i.unitCost,0)
  return <div className="content"><div className="page-heading"><div><h2>Analytics & reports</h2><p>Sample operational trends and procurement performance</p></div><select className="status-select" value={range} onChange={e=>setRange(e.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></div><div className="metric-grid"><div className="metric-card"><span>Inventory value</span><strong>₹{(inventoryValue/100000).toFixed(2)}L</strong><small>At unit cost</small></div><div className="metric-card"><span>Open POs</span><strong>{data.orders.filter(o=>o.status==='PENDING'||o.status==='ORDERED').length}</strong><small>Current range</small></div><div className="metric-card"><span>Supplier partners</span><strong>{data.suppliers.filter(s=>s.status==='ACTIVE').length}</strong><small>Active</small></div><div className="metric-card"><span>Stock movements</span><strong>{data.movements.length}</strong><small>Selected period</small></div></div><div className="chart-grid"><section className="chart-card chart-wide"><div className="card-heading"><h3>Inventory trend</h3><p>{range}-day sample movement</p></div><div className="demo-bars">{[42,58,51,68,64,77,72,88,81,92,86,96].map((height,index)=><div key={index}><i style={{height:`${height}%`}}/><small>{index%2===0?`${index+1}`:''}</small></div>)}</div></section><section className="chart-card"><div className="card-heading"><h3>Purchase order status</h3><p>Current distribution</p></div>{['PENDING','ORDERED','RECEIVED','CANCELLED'].map(status=>{const count=data.orders.filter(o=>o.status===status).length;return <div className="bar-row" key={status}><div><span>{status}</span><b>{count}</b></div><div className="bar-track"><div style={{width:`${count?count/data.orders.length*100:4}%`}}/></div></div>})}</section><section className="chart-card"><div className="card-heading"><h3>Supplier performance</h3><p>Lead-time profile</p></div>{data.suppliers.map(s=><div className="rank-row" key={s.id}><span>{s.name}</span><b>{s.leadTimeDays}d</b></div>)}</section></div></div>
}

function DemoNotifications({data,setData}:{data:DemoData;setData:(v:DemoData)=>void}){
  const unread=data.notifications.filter(n=>!n.read).length
  return <div className="content"><div className="page-heading"><div><h2>Notifications</h2><p>{unread} unread sample alerts</p></div><button className="secondary" onClick={()=>setData({...data,notifications:data.notifications.map(n=>({...n,read:true}))})}><CheckCircle2 size={16}/>Mark all read</button></div><div className="notification-list">{data.notifications.map(n=><article className={`notification-card ${n.read?'read':''}`} key={n.id}><div className={`notification-icon ${n.tone}`}>{n.tone==='warning'?<AlertTriangle size={18}/>:n.tone==='success'?<PackageCheck size={18}/>:<Clock3 size={18}/>}</div><div><h3>{n.title}</h3><p>{n.message}</p><small>{n.time}</small></div>{!n.read?<button className="secondary" onClick={()=>setData({...data,notifications:data.notifications.map(item=>item.id===n.id?{...item,read:true}:item)})}>Mark read</button>:<CheckCircle2 className="read-check" size={18}/>}</article>)}</div>{data.notifications.length>0&&<button className="secondary clear-notifications" onClick={()=>setData({...data,notifications:[]})}><Trash2 size={16}/>Clear notifications</button>}</div>
}

function DemoProfile({role}:{role:DemoRole}){
  return <div className="content"><div className="page-heading"><div><h2>Demo profile</h2><p>Sample account information</p></div></div><div className="profile-layout"><section className="chart-card"><div className="profile-avatar">{roleNames[role].slice(0,1)}</div><h3>{roleNames[role]}</h3><p>demo@flowops.local</p><span className="demo-profile-pill">DEMO WORKSPACE</span></section><section className="chart-card"><h3>Account details</h3><div className="detail-grid"><div><span>Current role</span><b>{roleNames[role]}</b></div><div><span>Workspace mode</span><b>Frontend demo</b></div><div><span>Authentication</span><b>No real credentials</b></div><div><span>Data storage</span><b>Browser localStorage</b></div></div></section></div></div>
}

function DemoSettings({role,reset}:{role:DemoRole;reset:()=>void}){
  const [compact,setCompact]=useState(false)
  const [alerts,setAlerts]=useState(true)
  return <div className="content"><div className="page-heading"><div><h2>Demo settings</h2><p>Preferences for this browser session</p></div></div><div className="settings-grid"><section className="chart-card"><h3>Application preferences</h3><label className="setting-row"><span><b>Compact tables</b><small>Reduce table row spacing</small></span><input type="checkbox" checked={compact} onChange={e=>setCompact(e.target.checked)}/></label><label className="setting-row"><span><b>Sample notifications</b><small>Show notification activity</small></span><input type="checkbox" checked={alerts} onChange={e=>setAlerts(e.target.checked)}/></label></section><section className="chart-card"><h3>Demo data</h3><p>Restore the original sample inventory, suppliers, purchase orders and notifications.</p><button className="secondary" onClick={reset}><RefreshCw size={16}/>Reset Demo Data</button></section><section className="chart-card"><h3>Role access</h3><p>Your current demo role is <b>{roleNames[role]}</b>. Navigation and actions are limited by the role permission configuration.</p></section></div></div>
}

function DemoUsers({role}:{role:DemoRole}){
  const users=[
    {name:'Demo Administrator',email:'demo@flowops.local',role:'ADMIN',active:true},
    {name:'Demo Inventory Manager',email:'inventory@flowops.local',role:'INVENTORY_MANAGER',active:true},
    {name:'Demo Procurement Staff',email:'procurement@flowops.local',role:'PROCUREMENT_STAFF',active:true},
    {name:'Demo Viewer',email:'viewer@flowops.local',role:'VIEWER',active:true}
  ]
  return <div className="content"><div className="page-heading"><div><h2>User administration</h2><p>Four-role demo account directory</p></div></div><div className="table-card"><div className="table-wrap"><table><thead><tr><th>User</th><th>Role</th><th>Status</th></tr></thead><tbody>{users.map(user=><tr key={user.email}><td><b>{user.name}</b><small>{user.email}</small></td><td>{user.role.replace(/_/g,' ')}</td><td><span className="pill healthy">ACTIVE</span></td></tr>)}</tbody></table></div></div>{role!== 'ADMIN'&&<div className="empty-state">Administrator access required</div>}</div>
}
