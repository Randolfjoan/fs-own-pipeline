// 3.9 to 3.20: the phonebook talking to the backend.
//
// The state and the handlers live in the root component; the backend
// communication is in services/persons.js.
import { useEffect, useState } from 'react'

import AddForm from './components/AddForm'
import Filter from './components/Filter'
import Notification from './components/Notification'
import PersonList from './components/PersonList'
import * as personsService from './services/persons'

const App = () => {
  const [persons, setPersons] = useState([])
  const [newName, setNewName] = useState('')
  const [newNumber, setNewNumber] = useState('')
  const [filter, setFilter] = useState('')
  const [error, setError] = useState(null)
  const [notification, setNotification] = useState(null)

  useEffect(() => {
    personsService
      .getAll()
      .then(setPersons)
      .catch(() => setError('Could not reach the server'))
  }, [])

  const showNotification = (message) => {
    setNotification({ message, type: 'success' })
    setTimeout(() => setNotification(null), 3000)
  }

  const showError = (message) => {
    setNotification({ message, type: 'error' })
    setTimeout(() => setNotification(null), 3000)
  }

  // 3.17: if the name already exists, its number is updated with a PUT.
  const updateExisting = async (person) => {
    try {
      const saved = await personsService.update(person.id, {
        name: person.name,
        number: newNumber.trim(),
      })
      setPersons(persons.map((p) => (p.id === saved.id ? saved : p)))
      setNewName('')
      setNewNumber('')
      showNotification(`changed the number of ${saved.name}`)
    } catch (err) {
      showError(err.response?.data?.error || 'Could not change the number')
    }
  }

  const addPerson = async () => {
    try {
      const created = await personsService.create({
        name: newName.trim(),
        number: newNumber.trim(),
      })
      setPersons(persons.concat(created))
      setNewName('')
      setNewNumber('')
      showNotification(`added ${created.name}`)
    } catch (err) {
      // 3.19: the backend answers 400 with the reason of the validation failure.
      showError(err.response?.data?.error || 'Could not add the person to the phonebook')
    }
  }

  const addOrUpdate = () => {
    setError(null)
    const name = newName.trim()
    const number = newNumber.trim()
    const existing = persons.find((p) => p.name.toLowerCase() === name.toLowerCase())

    if (existing && existing.number !== number) {
      if (!window.confirm(`Update the number of ${existing.name}?`)) {
        return
      }
      updateExisting(existing)
      return
    }

    if (existing) {
      setError(`${existing.name} is already in the phonebook and the number is the same`)
      return
    }

    addPerson()
  }

  const deletePerson = async (person) => {
    if (!window.confirm(`Delete ${person.name}?`)) {
      return
    }
    try {
      await personsService.remove(person.id)
      setPersons(persons.filter((p) => p.id !== person.id))
      showNotification(`deleted ${person.name}`)
    } catch (err) {
      showError(err.response?.data?.error || `Could not delete ${person.name}`)
    }
  }

  const shown =
    filter === ''
      ? persons
      : persons.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()))

  const formState = {
    name: newName,
    number: newNumber,
    setName: setNewName,
    setNumber: setNewNumber,
  }

  return (
    <div className="stack">
      <h2>Phonebook</h2>
      <Notification message={notification?.message} type={notification?.type} />
      <Filter value={filter} onChange={setFilter} />
      <h3>Add a new</h3>
      <AddForm onSubmit={addOrUpdate} formState={formState} error={error} />
      <h3>Numbers</h3>
      <PersonList persons={shown} onDelete={deletePerson} />
    </div>
  )
}

export default App
