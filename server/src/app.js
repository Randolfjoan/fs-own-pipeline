// The Express application.
//
// 3.2  /info returns the time of the request and the number of entries.
// 3.7  morgan en formato tiny.
// 3.8  morgan also shows the body of the POST requests.
// 3.11 and 3.21  the backend serves the production build of the frontend.
import cors from 'cors'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import morgan from 'morgan'

import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'
import { createPersonsRouter } from './routes/persons.js'
import Person from './models/person.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_DIST = path.join(HERE, '..', '..', 'apps', 'phonebook', 'dist')

// 3.8: custom token that shows the body of the request.
morgan.token('body', (req) => JSON.stringify(req.body || {}))

function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader('X-DNS-Prefetch-Control', 'off')
  next()
}

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(securityHeaders)
  app.use(cors())
  app.use(express.json({ limit: '16kb' }))

  // The health check of the container and of the deployment (3.21): it does
  // not touch the database, so it answers even when the database is slow.
  //
  // Two paths on purpose: "/healthz" is the one the container probes from
  // inside, and "/health" is the one that survives the edge of a managed
  // platform, which answers "/healthz" itself before the request reaches
  // the application.
  app.get(['/healthz', '/health'], (_req, res) => {
    res.json({ status: 'ok' })
  })

  // 3.7 and 3.8: the log of the requests, with the body of the POST.
  app.use(
    morgan(':method :url :status :response-time ms - :res[content-type] :body', {
      skip: () => process.env.NODE_ENV === 'test',
    })
  )
  // 3.2: the time of the request and the number of entries in the phonebook.
  app.get('/info', async (req, res, next) => {
    try {
      const persons = await Person.countDocuments({})
      res.send(
        `<p>${new Date().toLocaleString()}</p>\n` +
          `<p>There are ${persons} entries in the phonebook</p>`
      )
    } catch (err) {
      next(err)
    }
  })

  app.use('/api/persons', createPersonsRouter())

  // 3.11 and 3.21: the built frontend is served by the backend itself.
  //
  // There is no fallback route for the client side here, and that is on
  // purpose: the frontend of this part is a single page without client side
  // routes, so every path that is not the application itself is a route that
  // does not exist, and the exercise asks it to answer 404 (3.14). The routed
  // blogs of part 5 are the ones that need the fallback, and their backend
  // has it.
  if (fs.existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST))
  }

  app.use(notFound)
  app.use(errorHandler)

  return app
}
