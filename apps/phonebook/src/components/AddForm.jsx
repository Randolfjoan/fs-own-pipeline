const AddForm = ({ onSubmit, formState, error, isSubmitting = false }) => {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit(event)
  }

  return (
    <form onSubmit={handleSubmit} className="form card" noValidate>
      <label htmlFor="name-input" className="field">
        <span>name:</span>
        <input
          id="name-input"
          type="text"
          autoComplete="name"
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'form-error' : undefined}
          data-testid="name-input"
          onChange={(event) => formState.setName(event.target.value)}
          value={formState.name}
        />
      </label>
      <label htmlFor="number-input" className="field">
        <span>number:</span>
        <input
          id="number-input"
          type="tel"
          autoComplete="tel"
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'form-error' : undefined}
          data-testid="number-input"
          onChange={(event) => formState.setNumber(event.target.value)}
          value={formState.number}
        />
      </label>
      <div className="actions">
        <button
          type="submit"
          data-testid="add-button"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'adding...' : 'add'}
        </button>
      </div>
      {error ? (
        <p id="form-error" data-testid="form-error" className="alert error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  )
}

export default AddForm
