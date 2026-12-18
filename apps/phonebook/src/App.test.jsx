import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App'
import * as personsService from './services/persons'

vi.mock('./services/persons', () => ({
  getAll: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const arto = { id: '1', name: 'Arto Hellas', number: '09-1234567' }
const mary = { id: '2', name: 'Mary Louder', number: '040-22334455' }

beforeEach(() => {
  vi.clearAllMocks()
  personsService.getAll.mockResolvedValue([arto, mary])
  personsService.create.mockResolvedValue({ id: '3', name: 'Carla Coder', number: '09-1112223' })
  personsService.update.mockResolvedValue({ ...arto, number: '040-9999999' })
  personsService.remove.mockResolvedValue(undefined)
  window.confirm = vi.fn(() => true)
})

describe('Phonebook frontend against the backend (3.9 to 3.20)', () => {
  it('loads the entries from the backend (3.9)', async () => {
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())
    expect(screen.getByText('Mary Louder')).toBeInTheDocument()
  })

  it('filters the list by name (3.9)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByTestId('filter-input'), 'mary')
    expect(screen.queryByText('Arto Hellas')).not.toBeInTheDocument()
    expect(screen.getByText('Mary Louder')).toBeInTheDocument()
  })

  it('adds an entry (3.9)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByTestId('name-input'), 'Carla Coder')
    await user.type(screen.getByTestId('number-input'), '09-1112223')
    await user.click(screen.getByTestId('add-button'))

    expect(personsService.create).toHaveBeenCalledWith({
      name: 'Carla Coder',
      number: '09-1112223',
    })
  })

  it('updates the number of an existing entry with PUT (3.17)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByTestId('name-input'), 'Arto Hellas')
    await user.type(screen.getByTestId('number-input'), '040-9999999')
    await user.click(screen.getByTestId('add-button'))

    expect(personsService.update).toHaveBeenCalledWith('1', {
      name: 'Arto Hellas',
      number: '040-9999999',
    })
  })

  it('deletes an entry (3.9)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.click(screen.getByTestId('delete-1'))
    expect(personsService.remove).toHaveBeenCalledWith('1')
  })

  it('shows the validation error returned by the backend (3.19)', async () => {
    const user = userEvent.setup()
    personsService.create.mockRejectedValue({
      response: { data: { error: 'The name must be at least 3 characters long' } },
    })
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByTestId('name-input'), 'Ar')
    await user.type(screen.getByTestId('number-input'), '09-1234567')
    await user.click(screen.getByTestId('add-button'))

    await waitFor(() =>
      expect(screen.getByTestId('notification')).toHaveTextContent('at least 3 characters')
    )
  })
})
