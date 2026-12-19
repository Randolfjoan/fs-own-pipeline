import PersonDetails from './PersonDetails'

const PersonList = ({ persons, onDelete, deletingId }) => (
  <ul className="list card" aria-label="Phonebook entries">
    {persons.map((person) => (
      <PersonDetails
        key={person.id}
        person={person}
        onDelete={onDelete}
        isDeleting={deletingId === person.id}
      />
    ))}
  </ul>
)

export default PersonList
