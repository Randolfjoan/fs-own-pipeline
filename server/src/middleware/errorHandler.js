// 3.16: the error handling lives in its own middleware.
//
// 3.6, 3.19 and 3.20: validation errors answer 400 with the reason.
// 3.14: an id that does not exist answers 404 and an unexpected failure answers 500.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  // MongoDB duplicate key error: the name already exists.
  if (err && err.code === 11000) {
    return res.status(400).json({ error: 'name already exists in the phonebook' })
  }

  // Mongoose validation errors.
  if (err && err.name === 'ValidationError') {
    const details = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(', ')
    return res.status(400).json({ error: details || 'validation failed' })
  }

  // CastError: the id does not have the shape of an ObjectId.
  if (err && err.name === 'CastError') {
    return res.status(404).json({ error: 'person not found' })
  }

  const status = err && err.status ? err.status : 500
  if (status >= 500) {
    console.error(err)
  }
  return res.status(status).json({ error: err && err.message ? err.message : 'internal server error' })
}
