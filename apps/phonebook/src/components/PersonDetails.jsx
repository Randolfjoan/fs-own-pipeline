const PersonDetails = ({ person, onDelete, isDeleting = false }) => (
  <li className="row">
    <span className="row-label">{person.name}</span>
    <span className="row-value">{person.number}</span>
    <button
      type="button"
      className="danger"
      data-testid={`delete-${person.id}`}
      aria-label={`Delete ${person.name}`}
      disabled={isDeleting}
      onClick={() => onDelete(person)}
    >
      {isDeleting ? 'deleting...' : 'delete'}
    </button>
  </li>
)

export default PersonDetails
