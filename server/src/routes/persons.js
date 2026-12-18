// 3.1 to 3.8 (memory) and 3.13 to 3.20 (MongoDB) on the same routes.
//
// The final version reads and writes in MongoDB; the validations live in
// the model (3.19 and 3.20) and the error handling in the middleware (3.16).
import { Router } from 'express'

import Person from '../models/person.js'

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
        return res.status(404).json({ error: 'person not found' })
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
        return res.status(404).json({ error: 'person not found' })
      }
      return res.status(204).end()
    } catch (err) {
      return next(err)
    }
  })

  // 3.5, 3.6, 3.14 and 3.19: create an entry. The validation is done by
  // the model; the duplicated name is detected by the unique index.
  router.post('/', async (req, res, next) => {
    const { name, number } = req.body || {}
    try {
      const person = await Person.create({ name, number })
      return res.status(201).json(person)
    } catch (err) {
      return next(err)
    }
  })

  // 3.17: update the number of an existing entry. The validators are
  // enabled on the update (3.19 asks for it explicitly).
  router.put('/:id', async (req, res, next) => {
    const { name, number } = req.body || {}
    try {
      const person = await Person.findByIdAndUpdate(
        req.params.id,
        { name, number },
        { new: true, runValidators: true, context: 'query' }
      )
      if (!person) {
        return res.status(404).json({ error: 'person not found' })
      }
      return res.json(person)
    } catch (err) {
      return next(err)
    }
  })

  return router
}
