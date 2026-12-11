import { FormEvent, useState } from 'react'
import { Eye, EyeOff, LockKeyhole, BarChart3, Boxes, Truck, ShieldCheck, UserCog, ClipboardList, ScanSearch } from 'lucide-react'
import type { DemoRole } from './demoData'

type Props = {
  onLogin: (email: string, password: string) => Promise<void>
  onRegister: (name: string, email: string, password: string) => Promise<void>
  onForgot: (email: string) => Promise<string>
  onDemo: (role: DemoRole) => void
}

export default function AuthScreen({ onLogin, onRegister, onForgot, onDemo }: Props) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
  const [demoOpen, setDemoOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(() => localStorage.getItem('flowops.rememberEmail') === 'true')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      if (mode === 'login') await onLogin(email, password)
      else if (mode === 'register') await onRegister(name, email, password)
      else setMessage(await onForgot(email))
      if (mode === 'login' && remember) localStorage.setItem('flowops.rememberEmail', 'true')
      else if (mode === 'login') localStorage.removeItem('flowops.rememberEmail')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to complete request')
    } finally {
      setBusy(false)
    }
  }

  const roles: { role: DemoRole; name: string; description: string; icon: typeof ShieldCheck }[] = [
    { role: 'ADMIN', name: 'Administrator', description: 'Full operations and user administration.', icon: ShieldCheck },
    { role: 'INVENTORY_MANAGER', name: 'Inventory Manager', description: 'Manage stock, warehouses and movement.', icon: Boxes },
    { role: 'PROCUREMENT_STAFF', name: 'Procurement Staff', description: 'Manage suppliers and purchase orders.', icon: Truck },
    { role: 'VIEWER', name: 'Viewer', description: 'Explore dashboards and reports read-only.', icon: ScanSearch }
  ]

  return <main className="auth-page">
    <section className="auth-brand-panel" aria-label="FlowOps product introduction">
      <div className="auth-brand-lockup"><div className="brand-mark">F</div><div><strong>FlowOps</strong><span>Supply Intelligence</span></div></div>
      <div className="auth-brand-copy">
        <span className="auth-kicker">FLOWOPS 2.0 · OPERATIONS CLOUD</span>
        <h1>Control every movement.<br/><em>Move with confidence.</em></h1>
        <p>Unify inventory, procurement and supply operations in one secure workspace built for decisive teams.</p>
      </div>
      <div className="auth-visual" aria-hidden="true">
        <div className="visual-grid"/>
        <div className="visual-card visual-card-main"><BarChart3/><span><small>Inventory value</small><strong>₹18.42M</strong></span></div>
        <div className="visual-card visual-card-small"><Boxes/><span><small>Stock health</small><strong>92.4%</strong></span></div>
        <div className="visual-route"><i/><i/><i/><i/></div>
      </div>
      <div className="auth-brand-foot"><span>Inventory</span><i/><span>Procurement</span><i/><span>Analytics</span></div>
    </section>

    <section className="auth-access-panel">
      {!demoOpen ? <div className="auth-card">
        <div className="auth-card-heading">
          <span className="auth-kicker">SECURE WORKSPACE</span>
          <h2>{mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : 'Reset password'}</h2>
          <p>{mode === 'login' ? 'Sign in to your FlowOps workspace.' : mode === 'register' ? 'New accounts begin with Viewer access.' : 'Enter your account email for reset guidance.'}</p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && <label><span>Full name</span><input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Your full name"/></label>}
          <label><span>Email address</span><input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@company.com"/></label>
          {mode !== 'forgot' && <label><span>Password</span><div className="password-field"><LockKeyhole size={17}/><input required type={showPassword?'text':'password'} minLength={mode==='register'?12:1} maxLength={128} autoComplete={mode==='register'?'new-password':'current-password'} value={password} onChange={event => setPassword(event.target.value)} placeholder={mode==='register'?'At least 12 characters':'Enter your password'}/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>}
          {mode === 'login' && <div className="auth-form-options"><label><input type="checkbox" checked={remember} onChange={event=>setRemember(event.target.checked)}/><span>Remember me</span></label><button type="button" onClick={()=>{setMode('forgot');setError('');setMessage('')}}>Forgot password?</button></div>}
          {error && <div className="form-error" role="alert">{error}</div>}
          {message && <div className="form-notice" role="status">{message}</div>}
          <button className="auth-primary" disabled={busy}>{busy ? 'Signing in…' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Continue'}</button>
        </form>
        <div className="auth-divider"><span>or</span></div>
        <button className="demo-entry" type="button" onClick={()=>setDemoOpen(true)}><span className="demo-entry-icon"><ClipboardList size={19}/></span><span><strong>Explore Demo Workspace</strong><small>Instant access · No backend required</small></span><span aria-hidden="true">→</span></button>
        <div className="auth-card-footer">
          {mode === 'login' ? <><span>New to FlowOps?</span><button type="button" onClick={()=>{setMode('register');setError('');setMessage('')}}>Create account</button></> : <button type="button" onClick={()=>{setMode('login');setError('');setMessage('')}}>Back to sign in</button>}
        </div>
      </div> : <div className="demo-selector">
        <button className="demo-back" type="button" onClick={()=>setDemoOpen(false)}>← Back to sign in</button>
        <div className="auth-card-heading"><span className="auth-kicker">DEMO WORKSPACE</span><h2>Choose a role</h2><p>Explore realistic operations data without a backend or account.</p></div>
        <div className="demo-role-grid">{roles.map(({role,name,description,icon:Icon})=><article className="demo-role-card" key={role}><div className="demo-role-icon"><Icon size={21}/></div><h3>{name}</h3><p>{description}</p><div className="demo-credentials"><span>Username <b>demo</b></span><span>Password <b>demo</b></span></div><button type="button" onClick={()=>onDemo(role)}>Enter Demo Workspace →</button></article>)}</div>
      </div>}
    </section>
  </main>
}
