import { describe, expect, it } from 'vitest'

import Person from '../src/models/person.js'

describe('Model validations (3.19 and 3.20)', () => {
  it('accepts a name of three characters or more and trims whitespace', () => {
    const person = new Person({ name: '  Arto  ', number: '  09-1234567  ' })
    expect(person.validateSync()).toBeUndefined()
    expect(person.name).toBe('Arto')
    expect(person.number).toBe('09-1234567')
  })

  it('rejects missing name or number', () => {
    const missingName = new Person({ number: '09-1234567' }).validateSync()
    expect(missingName.errors.name.message).toMatch(/name is required/i)

    const missingNumber = new Person({ name: 'Arto' }).validateSync()
    expect(missingNumber.errors.number.message).toMatch(/number is required/i)
  })

  it('rejects a name shorter than three characters even when padded', () => {
    const err = new Person({ name: '  Ar  ', number: '09-1234567' }).validateSync()
    expect(err).toBeDefined()
    expect(err.errors.name.message).toMatch(/at least 3 characters/)
  })

  it.each(['09-1234567', '040-22334455', '040-12345678', '12-34567', '123-4567'])(
    'accepts the number %s',
    (number) => {
      expect(new Person({ name: 'Arto', number }).validateSync()).toBeUndefined()
    }
  )

  it.each(['1234556', '1-22334455', '10-22-334455', '09-1234', '12-3456', '1234-5678', '12-3456a', 'abcdefghij'])(
    'rejects the number %s',
    (number) => {
      const err = new Person({ name: 'Arto', number }).validateSync()
      expect(err).toBeDefined()
      expect(err.errors.number.message).toMatch(/not a valid phone number/)
    }
  )

  it('serializes id and omits internal Mongoose fields', () => {
    const json = new Person({ name: 'Arto Hellas', number: '09-1234567' }).toJSON()
    expect(json.id).toBeTypeOf('string')
    expect(json._id).toBeUndefined()
    expect(json.__v).toBeUndefined()
    expect(json.name).toBe('Arto Hellas')
    expect(json.number).toBe('09-1234567')
  })
})
