// 3.16: the error handling lives in its own middleware.
//
// 3.6, 3.19 and 3.20: validation errors answer 400/409 with the reason.
// 3.14: an id that does not exist answers 404 and an unexpected failure answers 500.
export function createHttpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  // Malformed JSON or oversized payload from express.json().
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'malformed JSON body' })
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'request payload too large' })
  }

  // MongoDB duplicate key error: the name already exists.
  if (err && err.code === 11000) {
    return res.status(409).json({ error: 'name already exists in the phonebook' })
  }

  // Mongoose validation errors.
  if (err && err.name === 'ValidationError') {
    const details = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(', ')
    return res.status(400).json({ error: details || 'validation failed' })
  }

  // CastError: malformed ObjectId or invalid field type.
  if (err && err.name === 'CastError') {
    if (err.kind === 'ObjectId' || err.path === '_id') {
      return res.status(400).json({ error: 'malformatted id' })
    }
    return res.status(400).json({ error: 'invalid input value' })
  }

  const status = err && Number.isInteger(err.status) ? err.status : 500
  if (status >= 500) {
    console.error(err)
    return res.status(500).json({ error: 'internal server error' })
  }

  return res.status(status).json({ error: err && err.message ? err.message : 'request failed' })
}
