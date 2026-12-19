// 3.9 and 3.17: the frontend talks to the backend.
//
// The base URL comes from VITE_API_URL: in development the Vite proxy
// forwards it to http://127.0.0.1:3001, and in production the same origin
// serves the frontend and the API.
import axios from 'axios'

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || '' })

export const getAll = (signal) =>
  client.get('/api/persons', signal ? { signal } : undefined).then((res) => res.data)

export const create = (person) => client.post('/api/persons', person).then((res) => res.data)

export const update = (id, person) => client.put(`/api/persons/${id}`, person).then((res) => res.data)

export const remove = (id) => client.delete(`/api/persons/${id}`).then(() => undefined)
