// 3.19: the frontend shows a message when the backend answers with a
// validation error.
const Notification = ({ message, type }) => {
  if (!message) return null

  const isError = type === 'error'

  return (
    <div
      data-testid="notification"
      className={`alert ${isError ? 'error' : 'success'}`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      {message}
    </div>
  )
}

export default Notification
