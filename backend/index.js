import express from 'express';
import cors from 'cors';
import session from 'express-session';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

// ========== IN-MEMORY DATABASE (NO MONGODB NEEDED) ==========
const users = [];
let nextUserId = 1;
const resetTokens = {};

// ========== VALIDATION FUNCTIONS ==========
function validateEmail(email) {
  const allowedDomains = ['gmail.com', 'yahoo.com', 'example.com'];
  const emailPattern = /^[A-Za-z]+@([A-Za-z]+\.)?([A-Za-z]+)$/;
  if (!emailPattern.test(email)) return false;
  const domain = email.split('@')[1];
  return allowedDomains.includes(domain);
}

function validateFullName(name) {
  if (!name || name.trim() === '') return false;
  const trimmedName = name.trim();
  const hasNumbers = /\d/.test(trimmedName);
  if (hasNumbers) return false;
  const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(trimmedName);
  if (hasSpecialChars) return false;
  const words = trimmedName.split(' ');
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (word.length === 0) return false;
    const firstChar = word[0];
    if (firstChar < 'A' || firstChar > 'Z') return false;
    for (let j = 1; j < word.length; j++) {
      const char = word[j];
      if (char < 'a' || char > 'z') return false;
    }
  }
  return true;
}

// ========== MIDDLEWARE ==========
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: 'smartpark_secret_key_2025',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 }
}));

// ========== AUTH ROUTES ==========

// REGISTER
app.post('/api/auth/register', async (req, res) => {
  console.log('📝 Register request received:', req.body);
  const { fullname, email, password } = req.body;
  
  if (!validateFullName(fullname)) {
    return res.status(400).json({ error: 'Full name must start with capital letter, no numbers or symbols (e.g., John Doe)' });
  }
  
  if (!validateEmail(email)) {
    return res.status(400).json({ error: 'Email must be @gmail.com, @yahoo.com, or @example.com' });
  }
  
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  
  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({ error: 'Email already exists' });
  }
  
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: nextUserId++,
      fullname: fullname.trim(),
      email,
      password_hash: hashedPassword
    };
    users.push(newUser);
    console.log('✅ User registered:', { id: newUser.id, fullname: newUser.fullname, email: newUser.email });
    console.log('📊 Total users:', users.length);
    res.json({ message: 'User registered successfully' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// LOGIN
app.post('/api/auth/login', async (req, res) => {
  console.log('🔐 Login request received:', req.body.email);
  const { email, password } = req.body;
  
  const user = users.find(u => u.email === email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  
  const validPassword = await bcrypt.compare(password, user.password_hash);
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  
  req.session.user = {
    id: user.id,
    fullname: user.fullname,
    email: user.email
  };
  
  console.log('✅ User logged in:', user.email);
  res.json({ 
    message: 'Login successful', 
    user: req.session.user,
    token: `token-${user.id}-${Date.now()}`
  });
});

// FORGOT PASSWORD
app.post('/api/auth/forgot-password', async (req, res) => {
  console.log('📧 Forgot password request:', req.body.email);
  const { email } = req.body;
  
  const user = users.find(u => u.email === email);
  if (!user) {
    return res.json({ message: 'If email exists, reset link will be sent' });
  }
  
  const resetToken = Math.random().toString(36).substring(2, 15);
  resetTokens[resetToken] = { email, expires: Date.now() + 3600000 };
  
  console.log('🔑 Reset token generated:', resetToken);
  res.json({ 
    message: 'Password reset token generated',
    resetToken: resetToken
  });
});

// RESET PASSWORD
app.post('/api/auth/reset-password', async (req, res) => {
  console.log('🔒 Reset password request');
  const { token, newPassword } = req.body;
  
  const resetData = resetTokens[token];
  if (!resetData || resetData.expires < Date.now()) {
    return res.status(400).json({ error: 'Invalid or expired reset token' });
  }
  
  const user = users.find(u => u.email === resetData.email);
  if (!user) {
    return res.status(400).json({ error: 'User not found' });
  }
  
  user.password_hash = await bcrypt.hash(newPassword, 10);
  delete resetTokens[token];
  
  console.log('✅ Password reset for:', user.email);
  res.json({ message: 'Password reset successful' });
});

// LOGOUT
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out successfully' });
});

// GET CURRENT USER
app.get('/api/auth/me', (req, res) => {
  if (req.session.user) {
    res.json(req.session.user);
  } else {
    res.status(401).json({ error: 'Not logged in' });
  }
});

// TEST ROUTE
app.get('/', (req, res) => {
  res.json({ message: 'SIMS Backend is running!', usersCount: users.length });
});

// ========== START SERVER ==========
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n✅ Server running on http://localhost:${PORT}`);
  console.log(`⚠️ Using in-memory storage (data resets on restart)`);
  console.log(`📝 Ready to accept registrations!\n`);
});