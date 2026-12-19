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
  it('renders semantic main landmark and heading hierarchy while loading then displays entries', async () => {
    let resolveLoad
    personsService.getAll.mockImplementationOnce(
      () => new Promise((resolve) => {
        resolveLoad = resolve
      })
    )

    render(<App />)
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Phonebook' })).toBeInTheDocument()
    expect(screen.getByTestId('loading-state')).toHaveAttribute('role', 'status')

    resolveLoad([arto, mary])
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())
    expect(screen.queryByTestId('loading-state')).not.toBeInTheDocument()
    expect(screen.getByText('Mary Louder')).toBeInTheDocument()
  })

  it('shows empty state when the phonebook has no entries', async () => {
    personsService.getAll.mockResolvedValueOnce([])
    render(<App />)
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeInTheDocument())
    expect(screen.getByTestId('empty-state')).toHaveTextContent(/no entries/i)
  })

  it('shows accessible error alert and retries loading when initial fetch fails', async () => {
    const user = userEvent.setup()
    personsService.getAll.mockRejectedValueOnce(new Error('network error'))
    personsService.getAll.mockResolvedValueOnce([arto])

    render(<App />)
    const loadAlert = await screen.findByTestId('load-error')
    expect(loadAlert).toHaveAttribute('role', 'alert')
    expect(loadAlert).toHaveTextContent('Could not reach the server')

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())
  })

  it('aborts the in-flight request when unmounted', () => {
    let capturedSignal
    personsService.getAll.mockImplementationOnce((signal) => {
      capturedSignal = signal
      return new Promise(() => {})
    })

    const { unmount } = render(<App />)
    expect(capturedSignal).toBeInstanceOf(AbortSignal)
    expect(capturedSignal.aborted).toBe(false)

    unmount()
    expect(capturedSignal.aborted).toBe(true)
  })

  it('filters the list by name and shows empty-filter message when none match (3.9)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByLabelText(/filter shown with/i), 'mary')
    expect(screen.queryByText('Arto Hellas')).not.toBeInTheDocument()
    expect(screen.getByText('Mary Louder')).toBeInTheDocument()

    await user.type(screen.getByTestId('filter-input'), 'zzz')
    expect(screen.getByTestId('empty-filter-state')).toHaveTextContent(/no entries match/i)
  })

  it('adds an entry and announces success with role=status (3.9)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByLabelText(/name:/i), 'Carla Coder')
    await user.type(screen.getByLabelText(/number:/i), '09-1112223')
    await user.click(screen.getByTestId('add-button'))

    expect(personsService.create).toHaveBeenCalledWith({
      name: 'Carla Coder',
      number: '09-1112223',
    })
    const banner = await screen.findByTestId('notification')
    expect(banner).toHaveAttribute('role', 'status')
    expect(banner).toHaveTextContent('added Carla Coder')
  })

  it('warns with role=alert when adding duplicate name with identical number', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByTestId('name-input'), 'Arto Hellas')
    await user.type(screen.getByTestId('number-input'), '09-1234567')
    await user.click(screen.getByTestId('add-button'))

    const formError = await screen.findByTestId('form-error')
    expect(formError).toHaveAttribute('role', 'alert')
    expect(formError).toHaveTextContent(/already in the phonebook/i)
    expect(personsService.create).not.toHaveBeenCalled()
    expect(personsService.update).not.toHaveBeenCalled()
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

    await user.click(screen.getByRole('button', { name: 'Delete Arto Hellas' }))
    expect(personsService.remove).toHaveBeenCalledWith('1')
  })

  it('shows the validation error returned by the backend with role=alert (3.19)', async () => {
    const user = userEvent.setup()
    personsService.create.mockRejectedValue({
      response: { data: { error: 'The name must be at least 3 characters long' } },
    })
    render(<App />)
    await waitFor(() => expect(screen.getByText('Arto Hellas')).toBeInTheDocument())

    await user.type(screen.getByTestId('name-input'), 'Ar')
    await user.type(screen.getByTestId('number-input'), '09-1234567')
    await user.click(screen.getByTestId('add-button'))

    const notification = await screen.findByTestId('notification')
    expect(notification).toHaveAttribute('role', 'alert')
    expect(notification).toHaveTextContent('at least 3 characters')
  })
})
