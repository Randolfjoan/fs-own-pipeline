// 3.19 and 3.20: model validations.
//
// 3.19  the name must be at least three characters long.
// 3.20  the phone number: eight characters or more, two parts separated by
//       a hyphen, the first one of two or three digits and the second of digits.
//       The second part is checked with a custom validator.
import mongoose from 'mongoose'

const personSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true,
    required: [true, 'The name is required'],
    minlength: [3, 'The name must be at least 3 characters long'],
    maxlength: [100, 'The name must be at most 100 characters long'],
    unique: true,
  },
  number: {
    type: String,
    trim: true,
    required: [true, 'The number is required'],
    maxlength: [30, 'The number must be at most 30 characters long'],
    validate: {
      validator: (value) => {
        const parts = String(value).split('-')
        if (parts.length !== 2) return false
        const [first, second] = parts
        if (!/^\d{2,3}$/.test(first)) return false
        if (!/^\d+$/.test(second)) return false
        return String(value).length >= 8
      },
      message: (props) =>
        `${props.value} is not a valid phone number (expected 09-1234567)`,
    },
  },
})

personSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString()
    delete ret._id
    delete ret.__v
    return ret
  },
})

export default mongoose.model('Person', personSchema)
