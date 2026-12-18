// 3.1: the application is started with npm start.
// 3.12: the MongoDB URI comes from MONGODB_URI (.env file).
import 'dotenv/config'

import { createApp } from './app.js'
import { connectDb } from './db.js'

const port = Number(process.env.PORT || 3001)

const app = createApp()

connectDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`Full Stack Open part 3 listening on ${port}`)
    })
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message)
    process.exit(1)
  })
