import { describe, expect, it } from 'vitest'

import Person from '../src/models/person.js'

describe('Model validations (3.19 and 3.20)', () => {
  it('accepts a name of three characters or more', () => {
    expect(new Person({ name: 'Arto', number: '09-1234567' }).validateSync()).toBeUndefined()
  })

  it('rejects a name shorter than three characters', () => {
    const err = new Person({ name: 'Ar', number: '09-1234567' }).validateSync()
    expect(err).toBeDefined()
    expect(err.errors.name.message).toMatch(/at least 3 characters/)
  })

  it.each(['09-1234567', '040-22334455', '040-12345678'])('accepts the number %s', (number) => {
    expect(new Person({ name: 'Arto', number }).validateSync()).toBeUndefined()
  })

  it.each(['1234556', '1-22334455', '10-22-334455', '09-1234', 'abcdefghij'])(
    'rejects the number %s',
    (number) => {
      const err = new Person({ name: 'Arto', number }).validateSync()
      expect(err).toBeDefined()
      expect(err.errors.number.message).toMatch(/not a valid phone number/)
    }
  )
})
