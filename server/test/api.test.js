import mongoose from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createApp } from '../src/app.js'
import Person from '../src/models/person.js'

let app

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI)
  app = createApp()
})

afterAll(async () => {
  await mongoose.connection.close()
})

// Clearing through the model keeps the test independent of how Mongoose
// pluralises the collection name (Person -> people, not persons).
beforeEach(async () => {
  await Person.deleteMany({})
})

const arto = { name: 'Arto Hellas', number: '09-1234567' }

describe('Phonebook API on MongoDB (3.13 to 3.20)', () => {
  it('GET /healthz answers 200 (the health check of the container)', async () => {
    const res = await request(app).get('/healthz')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })

  it('GET /api/persons returns the empty list at the start', async () => {
    const res = await request(app).get('/api/persons')
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })

  it('POST /api/persons creates an entry (3.5 and 3.14)', async () => {
    const res = await request(app).post('/api/persons').send(arto)
    expect(res.status).toBe(201)
    expect(res.body.name).toBe('Arto Hellas')
    expect(res.body.id).toBeTruthy()

    const list = await request(app).get('/api/persons')
    expect(list.body).toHaveLength(1)
  })

  it('GET /api/persons/:id returns the entry (3.3 and 3.18)', async () => {
    const created = await request(app).post('/api/persons').send(arto)
    const res = await request(app).get('/api/persons/' + created.body.id)
    expect(res.status).toBe(200)
    expect(res.body.name).toBe('Arto Hellas')
  })

  it('GET /api/persons/:id with a non-existent id answers 404 (3.14)', async () => {
    const res = await request(app).get('/api/persons/5c41c90e84d891c15dfa3431')
    expect(res.status).toBe(404)
  })

  it('DELETE /api/persons/:id deletes the entry (3.4 and 3.15)', async () => {
    const created = await request(app).post('/api/persons').send(arto)
    const res = await request(app).delete('/api/persons/' + created.body.id)
    expect(res.status).toBe(204)

    const list = await request(app).get('/api/persons')
    expect(list.body).toHaveLength(0)
  })

  it('PUT /api/persons/:id updates the number (3.17)', async () => {
    const created = await request(app).post('/api/persons').send(arto)
    const res = await request(app)
      .put('/api/persons/' + created.body.id)
      .send({ name: 'Arto Hellas', number: '040-22334455' })
    expect(res.status).toBe(200)
    expect(res.body.number).toBe('040-22334455')
  })

  it('POST without a name answers 400 (3.6)', async () => {
    const res = await request(app).post('/api/persons').send({ number: '09-1234567' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/name is required/i)
  })

  it('POST without a number answers 400 (3.6)', async () => {
    const res = await request(app).post('/api/persons').send({ name: 'Arto Hellas' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/number is required/i)
  })

  it('POST with a name that already exists answers 400 (3.6)', async () => {
    await request(app).post('/api/persons').send(arto)
    const res = await request(app).post('/api/persons').send(arto)
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/already exists/i)
  })

  it('POST with a name shorter than three characters answers 400 (3.19)', async () => {
    const res = await request(app).post('/api/persons').send({ name: 'Ar', number: '09-1234567' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/at least 3 characters/i)
  })

  it('POST with an invalid phone number answers 400 (3.20)', async () => {
    const res = await request(app).post('/api/persons').send({ name: 'Arto Hellas', number: '1234556' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/not a valid phone number/i)
  })

  it('GET /info returns the time and the number of entries (3.2)', async () => {
    await request(app).post('/api/persons').send(arto)
    const res = await request(app).get('/info')
    expect(res.status).toBe(200)
    expect(res.text).toMatch(/There are 1 entries in the phonebook/)
  })

  it('a non-existent route answers 404 (3.14)', async () => {
    const res = await request(app).get('/does-not-exist')
    expect(res.status).toBe(404)
  })
})
