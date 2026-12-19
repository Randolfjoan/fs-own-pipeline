import mongoose from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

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
  it('GET /healthz and /health answer 200 with security headers and no x-powered-by', async () => {
    const res = await request(app).get('/healthz')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
    expect(res.headers['x-powered-by']).toBeUndefined()
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-frame-options']).toBe('DENY')
    expect(res.headers['referrer-policy']).toBe('no-referrer')

    const healthRes = await request(app).get('/health')
    expect(healthRes.status).toBe(200)
    expect(healthRes.body.status).toBe('ok')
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
    expect(res.body.error).toBe('person not found')
  })

  it('GET /api/persons/:id with a malformatted id answers 400 (3.16)', async () => {
    const res = await request(app).get('/api/persons/not-an-object-id')
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('malformatted id')
  })

  it('DELETE /api/persons/:id deletes the entry (3.4 and 3.15)', async () => {
    const created = await request(app).post('/api/persons').send(arto)
    const res = await request(app).delete('/api/persons/' + created.body.id)
    expect(res.status).toBe(204)

    const list = await request(app).get('/api/persons')
    expect(list.body).toHaveLength(0)
  })

  it('DELETE /api/persons/:id with a non-existent id answers 404', async () => {
    const res = await request(app).delete('/api/persons/5c41c90e84d891c15dfa3431')
    expect(res.status).toBe(404)
    expect(res.body.error).toBe('person not found')
  })

  it('PUT /api/persons/:id updates the number (3.17)', async () => {
    const created = await request(app).post('/api/persons').send(arto)
    const res = await request(app)
      .put('/api/persons/' + created.body.id)
      .send({ name: 'Arto Hellas', number: '040-22334455' })
    expect(res.status).toBe(200)
    expect(res.body.number).toBe('040-22334455')
  })

  it('PUT /api/persons/:id validates missing or invalid fields and returns 404 if absent', async () => {
    const created = await request(app).post('/api/persons').send(arto)

    const missingNum = await request(app)
      .put('/api/persons/' + created.body.id)
      .send({ name: 'Arto Hellas' })
    expect(missingNum.status).toBe(400)

    const badNum = await request(app)
      .put('/api/persons/' + created.body.id)
      .send({ name: 'Arto Hellas', number: 'bad' })
    expect(badNum.status).toBe(400)

    const shortName = await request(app)
      .put('/api/persons/' + created.body.id)
      .send({ name: 'Ar', number: '040-22334455' })
    expect(shortName.status).toBe(400)

    const notFoundRes = await request(app)
      .put('/api/persons/5c41c90e84d891c15dfa3431')
      .send({ name: 'Arto Hellas', number: '040-22334455' })
    expect(notFoundRes.status).toBe(404)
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

  it('POST with a name that already exists answers 409 (3.6)', async () => {
    await request(app).post('/api/persons').send(arto)
    const res = await request(app).post('/api/persons').send(arto)
    expect(res.status).toBe(409)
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

  it('POST rejects non-string fields, non-object bodies, malformed JSON, and oversized payloads', async () => {
    const objectInjection = await request(app)
      .post('/api/persons')
      .send({ name: { $ne: '' }, number: '09-1234567' })
    expect(objectInjection.status).toBe(400)
    expect(objectInjection.body.error).toMatch(/must be a string/i)

    const arrayBody = await request(app).post('/api/persons').send([arto])
    expect(arrayBody.status).toBe(400)

    const malformedJson = await request(app)
      .post('/api/persons')
      .set('Content-Type', 'application/json')
      .send('{"name": "Arto"')
    expect(malformedJson.status).toBe(400)
    expect(malformedJson.body.error).toMatch(/malformed json/i)

    const huge = await request(app)
      .post('/api/persons')
      .send({ name: 'A'.repeat(20000), number: '09-1234567' })
    expect(huge.status).toBe(413)
    expect(huge.body.error).toMatch(/too large/i)
  })

  it('returns 500 JSON without leaking internal details on unexpected errors', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const findSpy = vi.spyOn(Person, 'find').mockRejectedValueOnce(new Error('sensitive db string'))

    const res = await request(app).get('/api/persons')
    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: 'internal server error' })

    findSpy.mockRestore()
    consoleSpy.mockRestore()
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
    expect(res.body).toEqual({ error: 'not found' })
  })
})
