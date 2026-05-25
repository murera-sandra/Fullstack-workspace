import express from 'express';
import User from '../models/User.js';
import bcrypt from 'bcrypt';

const router = express.Router();

// ========== HELPER FUNCTIONS ==========

// Email validation
function validateEmail(email) {
  const allowedDomains = ['gmail.com', 'yahoo.com', 'example.com'];
  const emailPattern = /^[A-Za-z]+@([A-Za-z]+\.)?([A-Za-z]+)$/;
  if (!emailPattern.test(email)) return false;
  const domain = email.split('@')[1];
  return allowedDomains.includes(domain);
}

// Full name validation - Must start with capital letter, no numbers or symbols
function validateFullName(name) {
  // Pattern: Must start with capital letter, only letters and spaces
  const namePattern = /^[A-Z][a-z]*(?: [A-Z][a-z]*)*$/;
  
  // Additional check: No numbers anywhere
  const hasNumbers = /\d/.test(name);
  // Additional check: No special characters
  const hasSpecialChars = /[!@#$%^&*(),.?":{}|<>]/.test(name);
  
  return namePattern.test(name) && !hasNumbers && !hasSpecialChars;
}

// ========== REGISTER ==========
router.post('/register', async (req, res) => {
  const { fullname, email, password } = req.body;
  
  // Validate Full Name
  if (!validateFullName(fullname)) {
    return res.status(400).json({ 
      error: 'Full name must start with a capital letter, contain only letters (no numbers or symbols), and each word must start with a capital letter (e.g., John Doe)' 
    });
  }
  
  // Validate Email
  if (!validateEmail(email)) {
    return res.status(400).json({ 
      error: 'Email must contain only letters before @ and domain must be @gmail.com, @yahoo.com, or @example.com' 
    });
  }
  
  // Validate Password
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }
    
    const user = new User({
      fullname,
      email,
      password_hash: password
    });
    
    await user.save();
    
    res.json({ message: 'User registered successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Registration failed: ' + error.message });
  }
});

// ========== LOGIN ==========
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const validPassword = await user.comparePassword(password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    req.session.user = {
      id: user._id,
      fullname: user.fullname,
      email: user.email
    };
    
    res.json({ 
      message: 'Login successful', 
      user: req.session.user 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ========== FORGOT PASSWORD ==========
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  
  if (!validateEmail(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }
  
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ message: 'If email exists, reset link will be sent' });
    }
    
    const resetToken = Math.random().toString(36).substring(2, 15) + Date.now();
    const expiresAt = new Date(Date.now() + 3600000);
    
    user.reset_token = resetToken;
    user.reset_expires = expiresAt;
    await user.save();
    
    res.json({ 
      message: 'Password reset token generated',
      resetToken: resetToken
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Password reset request failed' });
  }
});

// ========== RESET PASSWORD ==========
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  
  try {
    const user = await User.findOne({
      reset_token: token,
      reset_expires: { $gt: new Date() }
    });
    
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }
    
    user.password_hash = await bcrypt.hash(newPassword, 10);
    user.reset_token = null;
    user.reset_expires = null;
    await user.save();
    
    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Password reset failed' });
  }
});

// ========== LOGOUT ==========
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out successfully' });
});

// ========== GET CURRENT USER ==========
router.get('/me', (req, res) => {
  if (req.session.user) {
    res.json(req.session.user);
  } else {
    res.status(401).json({ error: 'Not logged in' });
  }
});

export default router;