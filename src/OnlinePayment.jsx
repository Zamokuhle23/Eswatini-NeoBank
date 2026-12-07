import { useEffect, useState } from 'react'
import { createOnlineCode, getOnlineSchedules, cancelOnlineSchedule, getOnlineMandates, revokeOnlineMandate } from './api'

const FREQUENCY_LABELS = {
  ONCE_OFF: 'Once-off',
  REUSABLE: 'Reusable',
  MONTHLY: 'Monthly',
  YEARLY: 'Yearly',
}

export default function OnlinePayment({ onBack }) {
  const [form, setForm] = useState({ website: '', limit: '', frequency: 'ONCE_OFF' })
  const [result, setResult] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [mandates, setMandates] = useState([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const loadSchedules = async () => {
    try { setSchedules((await getOnlineSchedules()).data) } catch { setSchedules([]) }
  }
  const loadMandates = async () => {
    try { setMandates((await getOnlineMandates()).data) } catch { setMandates([]) }
  }

  useEffect(() => { loadSchedules(); loadMandates() }, [])

  const create = async (event) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      setResult((await createOnlineCode(form)).data)
      await loadSchedules()
      await loadMandates()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Could not create payment code')
    } finally {
      setBusy(false)
    }
  }

  const cancel = async (id) => {
    setBusy(true)
    setMessage('')
    try {
      await cancelOnlineSchedule(id)
      await loadSchedules()
      setMessage('Recurring payment cancelled.')
    } catch (error) {
      setMessage(error.response?.data?.error || 'Could not cancel recurring payment')
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (id) => {
    setBusy(true)
    setMessage('')
    try {
      await revokeOnlineMandate(id)
      await loadMandates()
      setMessage('Reusable payment authorisation revoked.')
    } catch (error) {
      setMessage(error.response?.data?.error || 'Could not revoke authorisation')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="shell">
      <header className="header">
        <div><p className="eyebrow">ESWATINI NEOBANK</p><h1>Online payment</h1></div>
        <button onClick={onBack}>Back to account</button>
      </header>

      <section className="card">
        <h2>Create payment code</h2>
        <p className="muted">
          Create a bank-authorised code for paying on websites. The first four characters identify NeoBank.
        </p>
        <form onSubmit={create}>
          <input type="url" placeholder="Website restriction (optional)" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
          <input type="number" min="0.01" step="0.01" placeholder="Limit (optional)" value={form.limit} onChange={e => setForm({ ...form, limit: e.target.value })} />
          <select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}>
            <option value="ONCE_OFF">Once-off payment</option>
            <option value="REUSABLE">Reusable — pay manually again later</option>
            <option value="MONTHLY">Monthly subscription</option>
            <option value="YEARLY">Yearly subscription</option>
          </select>
          <button className="primary" disabled={busy}>Create payment code</button>
        </form>
        {message && <p className="error">{message}</p>}
        {result && <div className="notice">
          <b>Payment code created</b>
          <p className="session">{result.code}</p>
          <p>Limit: E{result.limit} · {FREQUENCY_LABELS[result.frequency] || result.frequency}</p>
          <p className="muted">Copy this code into the seller’s payment page. It is shown only now.</p>
        </div>}
      </section>

      <section className="card">
        <h2>Recurring payments</h2>
        {schedules.length === 0
          ? <p className="muted">No monthly or yearly schedules yet.</p>
          : schedules.map(schedule => <div className="entry" key={schedule.id}>
              <span>
                <strong>E{schedule.amount} {FREQUENCY_LABELS[schedule.frequency] || schedule.frequency}</strong>
                <br /><small style={{ color: '#6d7d8d' }}>To {schedule.seller_alias} · {schedule.status}</small>
              </span>
              {schedule.status === 'ACTIVE' && <button onClick={() => cancel(schedule.id)} disabled={busy}>Cancel</button>}
            </div>)}
      </section>

      <section className="card">
        <h2>Reusable authorisations</h2>
        {mandates.length === 0
          ? <p className="muted">No reusable payment authorisations yet.</p>
          : mandates.map(mandate => <div className="entry" key={mandate.id}>
              <span>
                <strong>E{mandate.limit} limit</strong>
                <br /><small style={{ color: '#6d7d8d' }}>To {mandate.seller_alias} · {mandate.status}</small>
              </span>
              {mandate.status === 'ACTIVE' && <button onClick={() => revoke(mandate.id)} disabled={busy}>Revoke</button>}
            </div>)}
      </section>
    </main>
  )
}
