import axios from 'axios'
const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api' })
api.interceptors.request.use((config) => { const token = localStorage.getItem('neobank_token'); if (token) config.headers.Authorization = `Token ${token}`; return config })
export const register = (data) => api.post('/auth/register/', data)
export const login = (data) => api.post('/auth/login/', data)
export const wallet = () => api.get('/wallet/')
export const verifySession = (data) => api.post('/wallet/verify-session/', data)
export const consumeSession = (data) => api.post('/wallet/consume-session/', data)
export const sendTransfer = (data) => api.post('/wallet/send/', data)
