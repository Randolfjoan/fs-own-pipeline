// 3.14 and 3.18: a route that does not exist answers 404.
export function notFound(req, res) {
  res.status(404).json({ error: 'not found' })
}
