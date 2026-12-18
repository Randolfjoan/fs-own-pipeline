const PersonDetails = ({ person, onDelete }) => (
  <div className="row">
    <span className="row-label">{person.name}</span>
    <span className="row-value">{person.number}</span>
    <button className="danger" data-testid={`delete-${person.id}`} onClick={() => onDelete(person)}>
      delete
    </button>
  </div>
)

export default PersonDetails
