// 3.9 to 3.20: the phonebook talking to the backend.
//
// The state and the handlers live in the root component; the backend
// communication is in services/persons.js.
import { useCallback, useEffect, useRef, useState } from 'react'

import AddForm from './components/AddForm'
import Filter from './components/Filter'
import Notification from './components/Notification'
import PersonList from './components/PersonList'
import * as personsService from './services/persons'

function isRequestCanceled(err) {
  return (
    err?.name === 'CanceledError' ||
    err?.name === 'AbortError' ||
    err?.code === 'ERR_CANCELED'
  )
}

const App = () => {
  const [persons, setPersons] = useState([])
  const [newName, setNewName] = useState('')
  const [newNumber, setNewNumber] = useState('')
  const [filter, setFilter] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [formError, setFormError] = useState(null)
  const [notification, setNotification] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const notificationTimerRef = useRef(null)
  const activeAbortRef = useRef(null)

  const loadPersons = useCallback(async (signal) => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const data = await personsService.getAll(signal)
      if (!signal?.aborted) {
        setPersons(data)
      }
    } catch (err) {
      if (!isRequestCanceled(err) && !signal?.aborted) {
        setLoadError('Could not reach the server')
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    activeAbortRef.current = controller
    loadPersons(controller.signal)

    return () => {
      controller.abort()
      if (notificationTimerRef.current) {
        clearTimeout(notificationTimerRef.current)
      }
    }
  }, [loadPersons])

  const showBanner = (message, type) => {
    if (notificationTimerRef.current) {
      clearTimeout(notificationTimerRef.current)
    }
    setNotification({ message, type })
    notificationTimerRef.current = setTimeout(() => {
      setNotification(null)
      notificationTimerRef.current = null
    }, 3000)
  }

  const showNotification = (message) => showBanner(message, 'success')
  const showError = (message) => showBanner(message, 'error')

  const handleRetryLoad = () => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort()
    }
    const controller = new AbortController()
    activeAbortRef.current = controller
    loadPersons(controller.signal)
  }

  // 3.17: if the name already exists, its number is updated with a PUT.
  const updateExisting = async (person) => {
    setIsSubmitting(true)
    try {
      const saved = await personsService.update(person.id, {
        name: person.name,
        number: newNumber.trim(),
      })
      setPersons((prev) => prev.map((p) => (p.id === saved.id ? saved : p)))
      setNewName('')
      setNewNumber('')
      showNotification(`changed the number of ${saved.name}`)
    } catch (err) {
      showError(err.response?.data?.error || 'Could not change the number')
    } finally {
      setIsSubmitting(false)
    }
  }

  const addPerson = async () => {
    setIsSubmitting(true)
    try {
      const created = await personsService.create({
        name: newName.trim(),
        number: newNumber.trim(),
      })
      setPersons((prev) => prev.concat(created))
      setNewName('')
      setNewNumber('')
      showNotification(`added ${created.name}`)
    } catch (err) {
      // 3.19: the backend answers 400 with the reason of the validation failure.
      showError(err.response?.data?.error || 'Could not add the person to the phonebook')
    } finally {
      setIsSubmitting(false)
    }
  }

  const addOrUpdate = () => {
    if (isSubmitting) return
    setFormError(null)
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
      setFormError(`${existing.name} is already in the phonebook and the number is the same`)
      return
    }

    addPerson()
  }

  const deletePerson = async (person) => {
    if (deletingId === person.id) return
    if (!window.confirm(`Delete ${person.name}?`)) {
      return
    }
    setDeletingId(person.id)
    try {
      await personsService.remove(person.id)
      setPersons((prev) => prev.filter((p) => p.id !== person.id))
      showNotification(`deleted ${person.name}`)
    } catch (err) {
      showError(err.response?.data?.error || `Could not delete ${person.name}`)
    } finally {
      setDeletingId(null)
    }
  }

  const trimmedFilter = filter.trim().toLowerCase()
  const shown =
    trimmedFilter === ''
      ? persons
      : persons.filter((p) => p.name.toLowerCase().includes(trimmedFilter))

  const formState = {
    name: newName,
    number: newNumber,
    setName: setNewName,
    setNumber: setNewNumber,
  }

  const renderNumbersContent = () => {
    if (isLoading) {
      return (
        <p className="card muted" role="status" data-testid="loading-state">
          Loading phonebook...
        </p>
      )
    }

    if (loadError) {
      return (
        <div className="alert error alert-row" role="alert" data-testid="load-error">
          <span>{loadError}</span>
          <button type="button" className="quiet" onClick={handleRetryLoad}>
            Retry
          </button>
        </div>
      )
    }

    if (persons.length === 0) {
      return (
        <p className="card muted" data-testid="empty-state">
          No entries in the phonebook yet.
        </p>
      )
    }

    if (shown.length === 0) {
      return (
        <p className="card muted" data-testid="empty-filter-state">
          No entries match &ldquo;{filter.trim()}&rdquo;.
        </p>
      )
    }

    return <PersonList persons={shown} onDelete={deletePerson} deletingId={deletingId} />
  }

  return (
    <main className="stack">
      <h1>Phonebook</h1>
      <Notification message={notification?.message} type={notification?.type} />
      <Filter value={filter} onChange={setFilter} />
      <section className="stack" aria-labelledby="add-heading">
        <h2 id="add-heading">Add a new</h2>
        <AddForm
          onSubmit={addOrUpdate}
          formState={formState}
          error={formError}
          isSubmitting={isSubmitting}
        />
      </section>
      <section className="stack" aria-labelledby="numbers-heading">
        <h2 id="numbers-heading">Numbers</h2>
        {renderNumbersContent()}
      </section>
    </main>
  )
}

export default App
