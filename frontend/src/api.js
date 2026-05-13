const BASE = 'http://localhost:8000/api'

const token = () => localStorage.getItem('authToken')

const req = async (method, path, body) => {
  const t = token()
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Token ${t}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401) {
    localStorage.removeItem('authToken')
    window.dispatchEvent(new Event('auth:expired'))
    throw new Error('Session expirée')
  }
  if (res.status === 204) return null
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`${method} ${path} → ${res.status}: ${text}`)
  }
  return res.json()
}

export const api = {
  login: async (username, password) => {
    const res = await fetch(`${BASE}/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (!res.ok) throw new Error('Identifiants incorrects')
    const data = await res.json()
    localStorage.setItem('authToken', data.token)
    return data
  },
  logout: () => { localStorage.removeItem('authToken') },
  me:       ()     => req('GET',   '/users/me/'),
  updateMe: data   => req('PATCH', '/users/me/', data),

  // Stage catalog
  getStageEntries:  ()        => req('GET',    '/stage-entries/?limit=1000'),
  createStageEntry: data      => req('POST',   '/stage-entries/', data),
  updateStageEntry: (id, d)   => req('PATCH',  `/stage-entries/${id}/`, d),
  deleteStageEntry: id        => req('DELETE', `/stage-entries/${id}/`),

  // Fiches (insertion sheets)
  getFiches:   ()   => req('GET',    '/fiches/?limit=1000'),
  createFiche: data => req('POST',   '/fiches/', data),
  deleteFiche: id   => req('DELETE', `/fiches/${id}/`),

  // Archives
  getArchives:   ()   => req('GET',    '/archives-db/?limit=1000'),
  createArchive: data => req('POST',   '/archives-db/', data),
  deleteArchive: id   => req('DELETE', `/archives-db/${id}/`),

  // Saved averages
  getAverages:   ()   => req('GET',    '/averages/?limit=1000'),
  createAverage: data => req('POST',   '/averages/', data),
  deleteAverage: id   => req('DELETE', `/averages/${id}/`),

  // Scheduled exams
  getScheduledExams:   ()   => req('GET',    '/exams-schedule/?limit=1000'),
  createScheduledExam: data => req('POST',   '/exams-schedule/', data),
  updateScheduledExam: (id, data) => req('PATCH', `/exams-schedule/${id}/`, data),
  deleteScheduledExam: id   => req('DELETE', `/exams-schedule/${id}/`),
}
