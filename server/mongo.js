// 3.12: database from the command line.
//
//   node mongo.js <password> <name> <number>   -> adds an entry
//   node mongo.js <password>                   -> lists the entries
//
// With MONGODB_URI in the environment the password is not needed: the
// connection string is used as it is, and the arguments are the name and the
// number. That is the way to point the tool at a real Atlas cluster without
// writing the password in the shell.
//
// The password is NEVER committed to the repository: it arrives in the
// first argument and the URI is built in memory.
import 'dotenv/config'

import mongoose from 'mongoose'

const args = process.argv.slice(2)
const hasUri = Boolean(process.env.MONGODB_URI)
const [password, name, number] = hasUri ? [null, args[0], args[1]] : [args[0], args[1], args[2]]

if (!password && !hasUri) {
  console.log('Usage: node mongo.js <password> [name] [number]')
  console.log('   or: MONGODB_URI=<uri> node mongo.js [name] [number]')
  process.exit(1)
}

const user = process.env.MONGODB_USER || 'fullstackopen'
const uri =
  process.env.MONGODB_URI ||
  `mongodb+srv://${user}:${password}@cluster0.mongodb.net/?retryWrites=true&w=majority`

mongoose.set('strictQuery', true)

await mongoose.connect(uri)

if (name && number) {
  const person = { name, number }
  await mongoose.connection.collection('persons').insertOne(person)
  console.log(`added ${name} ${number} to the phonebook`)
} else {
  console.log(await mongoose.connection.collection('persons').find({}).toArray())
}

// 3.12: the connection is closed AFTER the work, not before.
await mongoose.connection.close()
