// 3.12 to 3.18: connection to MongoDB with Mongoose.
//
// The URI comes from MONGODB_URI (.env file or environment variable). The
// despliegue de produccion (3.21) solo necesita ese valor.
import mongoose from 'mongoose'

export async function connectDb(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set')
  }
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri)
  return mongoose.connection
}

export async function disconnectDb() {
  await mongoose.connection.close()
}
