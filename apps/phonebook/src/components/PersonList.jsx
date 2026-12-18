import PersonDetails from './PersonDetails'

const PersonList = ({ persons, onDelete }) => (
  <div className="list card">
    {persons.map((person) => (
      <PersonDetails key={person.id} person={person} onDelete={onDelete} />
    ))}
  </div>
)

export default PersonList
