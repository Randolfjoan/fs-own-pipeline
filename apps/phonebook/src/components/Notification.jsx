// 3.19: the frontend shows a message when the backend answers with a
// validation error.
const Notification = ({ message, type }) => {
  if (!message) return null

  return (
    <div
      data-testid="notification"
      className={`alert ${type === 'error' ? 'error' : 'success'}`}
      role="status"
    >
      {message}
    </div>
  )
}

export default Notification
