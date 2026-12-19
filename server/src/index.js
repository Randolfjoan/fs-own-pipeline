// 3.1: the application is started with npm start.
// 3.12: the MongoDB URI comes from MONGODB_URI (.env file).
import 'dotenv/config'

import { createApp } from './app.js'
import { connectDb, disconnectDb } from './db.js'

const port = Number(process.env.PORT || 3001)

const app = createApp()
let server
let shuttingDown = false

async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`Received ${signal}, shutting down gracefully`)

  const forceTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout')
    process.exit(1)
  }, 10_000)
  forceTimer.unref()

  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
    await disconnectDb()
    clearTimeout(forceTimer)
    process.exit(0)
  } catch (err) {
    console.error('Error during shutdown:', err.message)
    process.exit(1)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

connectDb()
  .then(() => {
    server = app.listen(port, () => {
      console.log(`Full Stack Open part 3 listening on ${port}`)
    })
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message)
    process.exit(1)
  })
