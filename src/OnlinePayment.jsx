import { useState } from 'react'
import { createOnlineCode } from './api'

export default function OnlinePayment({ onBack }) {
  const [form, setForm] = useState({ website: '', limit: '', frequency: 'ONCE_OFF' })
  const [result, setResult] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const create = async (event) => {
    event.preventDefault(); setBusy(true); setMessage('')
    try { setResult((await createOnlineCode(form)).data) } catch (error) { setMessage(error.response?.data?.error || 'Could not create payment code') } finally { setBusy(false) }
  }
  return <main className="shell"><header className="header"><div><p className="eyebrow">ESWATINI NEOBANK</p><h1>Online payment</h1></div><button onClick={onBack}>Back to account</button></header><section className="card"><h2>Create payment code</h2><p className="muted">Create a bank-authorised code for paying on websites. The default is once-off and uses the bank’s default limit.</p><form onSubmit={create}><input type="url" placeholder="Website restriction (optional)" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} /><input type="number" min="0.01" step="0.01" placeholder="Limit (optional)" value={form.limit} onChange={e => setForm({ ...form, limit: e.target.value })} /><select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}><option value="ONCE_OFF">Once-off payment</option><option value="MONTHLY">Monthly subscription</option></select><button className="primary" disabled={busy}>Create payment code</button></form>{message && <p className="error">{message}</p>}{result && <div className="notice"><b>Payment code created</b><p className="session">{result.code}</p><p>Limit: E{result.limit} · {result.frequency === 'MONTHLY' ? 'Monthly' : 'Once-off'}</p><p className="muted">Copy this code into the seller’s payment page. It is shown only now.</p></div>}</section></main>
}
