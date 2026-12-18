const AddForm = ({ onSubmit, formState, error }) => {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit(event)
  }

  return (
    <form onSubmit={handleSubmit} className="form card">
      <label className="field">
        <span>name:</span>
        <input
          data-testid="name-input"
          onChange={(event) => formState.setName(event.target.value)}
          value={formState.name}
        />
      </label>
      <label className="field">
        <span>number:</span>
        <input
          data-testid="number-input"
          onChange={(event) => formState.setNumber(event.target.value)}
          value={formState.number}
        />
      </label>
      <div className="actions">
        <button type="submit" data-testid="add-button">
          add
        </button>
      </div>
      {error ? (
        <p data-testid="form-error" className="alert error">
          {error}
        </p>
      ) : null}
    </form>
  )
}

export default AddForm
