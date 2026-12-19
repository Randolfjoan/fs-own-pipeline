// 3.1 to 3.8 (memory) and 3.13 to 3.20 (MongoDB) on the same routes.
//
// The final version reads and writes in MongoDB; the validations live in
// the model (3.19 and 3.20) and the error handling in the middleware (3.16).
import { Router } from 'express'

import { createHttpError } from '../middleware/errorHandler.js'
import Person from '../models/person.js'

function parsePersonPayload(body, { requireNumber = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createHttpError(400, 'request body must be a JSON object')
  }

  const { name, number } = body
  if (name !== undefined && typeof name !== 'string') {
    throw createHttpError(400, 'name must be a string')
  }
  if (number !== undefined && typeof number !== 'string') {
    throw createHttpError(400, 'number must be a string')
  }

  const trimmedName = typeof name === 'string' ? name.trim() : undefined
  const trimmedNumber = typeof number === 'string' ? number.trim() : undefined

  if (requireNumber && !trimmedNumber) {
    throw createHttpError(400, 'The number is required')
  }

  const payload = {}
  if (trimmedName !== undefined) payload.name = trimmedName
  if (trimmedNumber !== undefined) payload.number = trimmedNumber
  return payload
}

export function createPersonsRouter() {
  const router = Router()

  // 3.1 and 3.13: the complete list.
  router.get('/', async (req, res, next) => {
    try {
      const persons = await Person.find({})
      res.json(persons)
    } catch (err) {
      next(err)
    }
  })

  // 3.3 and 3.18: one entry by its identifier. 404 if it does not exist.
  router.get('/:id', async (req, res, next) => {
    try {
      const person = await Person.findById(req.params.id)
      if (!person) {
        return next(createHttpError(404, 'person not found'))
      }
      return res.json(person)
    } catch (err) {
      return next(err)
    }
  })

  // 3.4 and 3.15: delete an entry.
  router.delete('/:id', async (req, res, next) => {
    try {
      const person = await Person.findByIdAndDelete(req.params.id)
      if (!person) {
        return next(createHttpError(404, 'person not found'))
      }
      return res.status(204).end()
    } catch (err) {
      return next(err)
    }
  })

  // 3.5, 3.6, 3.14 and 3.19: create an entry. The validation is done by
  // the model; the duplicated name is detected by the unique index.
  router.post('/', async (req, res, next) => {
    try {
      const payload = parsePersonPayload(req.body)
      const person = await Person.create(payload)
      return res.status(201).json(person)
    } catch (err) {
      return next(err)
    }
  })

  // 3.17: update the number of an existing entry. The validators are
  // enabled on the update (3.19 asks for it explicitly).
  router.put('/:id', async (req, res, next) => {
    try {
      const payload = parsePersonPayload(req.body, { requireNumber: true })
      const person = await Person.findByIdAndUpdate(
        req.params.id,
        payload,
        { new: true, runValidators: true, context: 'query' }
      )
      if (!person) {
        return next(createHttpError(404, 'person not found'))
      }
      return res.json(person)
    } catch (err) {
      return next(err)
    }
  })

  return router
}
