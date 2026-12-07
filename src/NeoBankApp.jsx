import { useEffect, useRef, useState } from 'react'
import { BrowserQRCodeReader } from '@zxing/browser'
import { QRCodeCanvas } from 'qrcode.react'
import { consumeSession, createReceiveSession, login, register, sendTransfer, verifySession, wallet } from './api'
import OnlinePayment from './OnlinePayment'

const blank = { username: '', password: '', alias: '', display_name: '' }
const errorText = (e, fallback) => e.response?.data?.detail || JSON.stringify(e.response?.data || fallback)
const getSessionId = (value) => { try { return JSON.parse(value).session_id } catch { return value.trim().split('/').filter(Boolean).pop() } }

export default function NeoBankApp() {
  const [screen, setScreen] = useState('wallet'); const [token, setToken] = useState(() => localStorage.getItem('neobank_token'))
  const [data, setData] = useState(null)
  const [form, setForm] = useState(blank)
  const [mode, setMode] = useState('login')
  const [method, setMethod] = useState('alias')
  const [sendForm, setSendForm] = useState({ destination_alias: '', amount: '' })
  const [receive, setReceive] = useState({ amount: '', session_type: 'DYNAMIC' })
  const [receiveSession, setReceiveSession] = useState(null)
  const [scanned, setScanned] = useState('')
  const [verified, setVerified] = useState(null)
  const [payAmount, setPayAmount] = useState('')
  const [scanning, setScanning] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const video = useRef(null)
  const controls = useRef(null)
  const staticQrRef = useRef(null)

  const logout = () => { localStorage.removeItem('neobank_token'); setToken(null); setData(null) }
  const refresh = async () => { try { setData((await wallet()).data) } catch { logout() } }
  useEffect(() => { if (!token) return undefined; refresh(); const timer = setInterval(refresh, 5000); return () => clearInterval(timer) }, [token])
  useEffect(() => () => controls.current?.stop(), [])
  const auth = async (e) => { e.preventDefault(); setBusy(true); try { const r = mode === 'login' ? await login({ username: form.username, password: form.password }) : await register(form); localStorage.setItem('neobank_token', r.data.token); setToken(r.data.token); setForm(blank) } catch (x) { setMessage(errorText(x, 'Unable to authenticate')) } finally { setBusy(false) } }
  const send = async (e) => { e.preventDefault(); setBusy(true); try { await sendTransfer(sendForm); setSendForm({ destination_alias: '', amount: '' }); await refresh(); setMessage('Payment submitted.') } catch (x) { setMessage(errorText(x, 'Payment failed')) } finally { setBusy(false) } }
  const scan = () => setScanning(true)
  useEffect(() => { if (!scanning || !video.current) return undefined; const reader = new BrowserQRCodeReader(); reader.decodeFromVideoDevice(undefined, video.current, (result) => { if (result) { const id = getSessionId(result.getText()); setScanned(id); setScanning(false); controls.current?.stop(); verifySessionId(id) } }).then(activeControls => { controls.current = activeControls }); return () => controls.current?.stop() }, [scanning])
  const verifySessionId = async (id) => { setBusy(true); setPayAmount(''); try { setVerified((await verifySession({ session_id: id, discovery_method: 'QR' })).data) } catch (x) { setMessage(errorText(x, 'Could not verify this payment')) } finally { setBusy(false) } }
  const verify = () => verifySessionId(scanned)
  const payQr = async () => { const amount = verified?.amount ?? payAmount; if (!amount || Number(amount) <= 0) { setMessage(verified?.session_type === 'STATIC' ? 'Enter the amount you are paying.' : 'Payment amount is unavailable.'); return } setBusy(true); try { await consumeSession({ session_id: verified.session_id, discovery_method: 'QR', amount }); setVerified(null); setScanned(''); setPayAmount(''); await refresh(); setMessage('Payment completed.') } catch (x) { setMessage(errorText(x, 'QR payment failed')) } finally { setBusy(false) } }
  const createQr = async (e) => { e.preventDefault(); if (receive.session_type === 'DYNAMIC' && (!receive.amount || Number(receive.amount) <= 0)) { setMessage('Enter the amount for the dynamic QR.'); return } if (receive.session_type === 'STATIC' && receive.amount !== '' && Number(receive.amount) <= 0) { setMessage('Enter a valid fixed price, or leave it blank.'); return } setBusy(true); try { setReceiveSession((await createReceiveSession(receive)).data); setMessage('QR payment request created.') } catch (x) { setMessage(errorText(x, 'Could not create QR request')) } finally { setBusy(false) } }
  const downloadStaticQr = () => { const canvas = staticQrRef.current; if (!canvas) { setMessage('Create a static QR first.'); return } const label = (data?.alias || 'neobank').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase(); const link = document.createElement('a'); link.download = `neobank-static-qr-${label}.png`; link.href = canvas.toDataURL('image/png'); link.click() }
  const printStaticQr = () => { const canvas = staticQrRef.current; if (!canvas) { setMessage('Create a static QR first.'); return } const image = canvas.toDataURL('image/png'); const win = window.open('', '_blank'); if (!win) { setMessage('Allow pop-ups to print the QR.'); return } win.document.write(`<title>NeoBank static QR</title><img src="${image}" onload="window.print();window.close()" />`); win.document.close() }
  if (screen === 'online') return <OnlinePayment onBack={() => setScreen('wallet')} />
  if (!token) return <main className="shell auth"><section className="card"><p className="eyebrow">ESWATINI NEOBANK</p><h1>Modern banking, connected.</h1><p className="muted">A participant bank connected securely to payment infrastructure.</p><div className="tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Sign in</button><button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Create account</button></div><form onSubmit={auth}><input required placeholder="Username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} /><input required type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />{mode === 'register' && <><input required placeholder="Phone-number alias" value={form.alias} onChange={e => setForm({ ...form, alias: e.target.value })} /><input required placeholder="Display name" value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} /></>}<button className="primary" disabled={busy}>{mode === 'login' ? 'Open account' : 'Create account'}</button></form>{message && <p className="error">{message}</p>}</section></main>
  return <main className="shell"><header className="header"><div><p className="eyebrow">ESWATINI NEOBANK</p><h1>Welcome {data?.display_name || data?.alias}</h1></div><div><button onClick={() => setScreen('online')}>Online payment</button><button onClick={logout}>Sign out</button></div></header>{message && <p className="notice">{message}</p>}<section className="balance"><span>Available balance</span><strong>E{data?.balance || '0.00'}</strong><p>Participant: {data?.participant_id}</p></section><section className="card"><h2>Pay</h2><p className="muted">Choose a payment method. Phone number and alias payments are sent securely.</p><div className="tabs"><button className={method === 'alias' ? 'active' : ''} onClick={() => setMethod('alias')}>Phone number / Alias</button><button className={method === 'qr' ? 'active' : ''} onClick={() => setMethod('qr')}>QR code</button><button disabled title="NFC will be implemented later">NFC (soon)</button></div>{method === 'alias' && <form onSubmit={send}><input required placeholder="Recipient phone number / alias" value={sendForm.destination_alias} onChange={e => setSendForm({ ...sendForm, destination_alias: e.target.value })} /><input required type="number" min="0.01" step="0.01" placeholder="Amount (E)" value={sendForm.amount} onChange={e => setSendForm({ ...sendForm, amount: e.target.value })} /><button className="primary" disabled={busy}>Pay by alias</button></form>}{method === 'qr' && <div><p className="muted">Scan a secure payment QR.</p>{scanning && <video className="scanner" ref={video} autoPlay muted playsInline />}<button className="primary" onClick={scan} disabled={scanning}>{scanning ? 'Scanning...' : 'Scan QR code'}</button>{verified && <div className="verified"><b>Payment</b>{verified.session_type === 'STATIC' && !verified.amount ? <><p>Pay {verified.recipient_display_name || verified.recipient_alias}</p><input required type="number" min="0.01" step="0.01" placeholder="Amount you are paying (E)" value={payAmount} onChange={e => setPayAmount(e.target.value)} /><button className="primary" onClick={payQr} disabled={busy || !payAmount || Number(payAmount) <= 0}>Pay E{payAmount || '0.00'} to {verified.recipient_display_name || verified.recipient_alias}</button></> : <><p>E{verified.amount} to {verified.recipient_display_name || verified.recipient_alias}</p><button className="primary" onClick={payQr} disabled={busy}>Pay E{verified.amount} to {verified.recipient_display_name || verified.recipient_alias}</button></>}</div>}</div>}</section><div className="grid"><section className="card"><h2>Receive by QR</h2><p className="muted">Create a payment request. The QR contains only a secure payment reference.</p><form onSubmit={createQr}><select value={receive.session_type} onChange={e => setReceive({ ...receive, session_type: e.target.value })}><option value="DYNAMIC">Dynamic QR (expires)</option><option value="STATIC">Static QR (does not expire)</option></select><input required={receive.session_type === 'DYNAMIC'} type="number" min="0.01" step="0.01" placeholder={receive.session_type === 'DYNAMIC' ? 'Amount (E)' : 'Fixed price (optional)'} value={receive.amount} onChange={e => setReceive({ ...receive, amount: e.target.value })} /><p className="muted">{receive.session_type === 'DYNAMIC' ? 'The customer pays this exact amount.' : 'Leave blank so the customer enters the amount, or set a fixed price such as a bus fare.'}</p><button className="primary" disabled={busy}>Create QR</button></form>{receiveSession && <div className="verified"><b>{receiveSession.session_type} QR created</b><QRCodeCanvas ref={receiveSession.session_type === 'STATIC' ? staticQrRef : null} value={receiveSession.session_id} size={220} marginSize={4} /><p>Show this QR to the paying participant.</p>{receiveSession.session_type === 'STATIC' && <div style={{ display: 'flex', gap: 8 }}><button className="primary" onClick={downloadStaticQr}>Download QR</button><button onClick={printStaticQr}>Print QR</button></div>}</div>}</section><section className="card"><h2>Recent activity</h2>{data?.entries?.length ? data.entries.map(entry => <div className="entry" key={entry.id}><span>{entry.description || entry.reference}</span><b className={entry.direction === 'credit' ? 'credit' : 'debit'}>{entry.direction === 'credit' ? '+' : '-'}E{entry.amount}</b></div>) : <p className="muted">No activity yet.</p>}</section></div></main>
}









