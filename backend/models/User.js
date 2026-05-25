import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema({
  fullname: {
  type: String,
  required: true,
  validate: {
    validator: function(v) {
      // Rule 1: Must start with capital letter (A-Z)
      // Rule 2: Only letters and spaces allowed (no numbers, no symbols)
      // Rule 3: Each word must start with capital letter
      // Pattern explanation:
      // ^[A-Z] - First character must be capital letter
      // [a-z]* - Followed by zero or more lowercase letters
      // (?: [A-Z][a-z]*)* - Optional space followed by another capital letter and lowercase letters
      // $ - End of string
      const namePattern = /^[A-Z][a-z]*(?: [A-Z][a-z]*)*$/;
      return namePattern.test(v);
    },
    message: 'Full name must start with a capital letter, contain only letters (no numbers or symbols), and each word must start with a capital letter (e.g., John Doe)'
  }
},
  email: {
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function(v) {
        const allowedDomains = ['gmail.com', 'yahoo.com', 'example.com'];
        const emailPattern = /^[A-Za-z]+@([A-Za-z]+\.)?([A-Za-z]+)$/;
        if (!emailPattern.test(v)) return false;
        const domain = v.split('@')[1];
        return allowedDomains.includes(domain);
      },
      message: 'Email must be valid and use @gmail.com, @yahoo.com, or @example.com'
    }
  },
  password_hash: {
    type: String,
    required: true
  },
  reset_token: {
    type: String,
    default: null
  },
  reset_expires: {
    type: Date,
    default: null
  }
}, {
  timestamps: true // This replaces the manual createdAt field
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password_hash')) return next();
  this.password_hash = await bcrypt.hash(this.password_hash, 10);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(password) {
  return await bcrypt.compare(password, this.password_hash);
};

const User = mongoose.model('User', userSchema);
export default User;