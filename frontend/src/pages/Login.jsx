import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [showReset, setShowReset] = useState(false);
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    password: ''
  });
  const [resetData, setResetData] = useState({
    email: '',
    token: '',
    newPassword: ''
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // ========== VALIDATION FUNCTIONS ==========

  // Email validation - only @gmail.com, @yahoo.com, @example.com
  const validateEmailFormat = (email) => {
    const allowedDomains = ['gmail.com', 'yahoo.com', 'example.com'];
    const emailPattern = /^[A-Za-z]+@([A-Za-z]+\.)?([A-Za-z]+)$/;
    if (!emailPattern.test(email)) return false;
    const domain = email.split('@')[1];
    return allowedDomains.includes(domain);
  };

  // Full name validation - Must start with capital letter, no numbers or symbols
  const validateFullName = (name) => {
    if (!name || name.trim() === '') return false;
    
    const trimmedName = name.trim();
    
    // Check for numbers
    const hasNumbers = /\d/.test(trimmedName);
    if (hasNumbers) return false;
    
    // Check for special characters
    const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(trimmedName);
    if (hasSpecialChars) return false;
    
    // Split into words and check each word starts with capital letter
    const words = trimmedName.split(' ');
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (word.length === 0) return false;
      const firstChar = word[0];
      if (firstChar < 'A' || firstChar > 'Z') return false;
      // Check remaining letters are lowercase
      for (let j = 1; j < word.length; j++) {
        const char = word[j];
        if (char < 'a' || char > 'z') return false;
      }
    }
    
    return true;
  };

  // ========== REGISTER HANDLER ==========
  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    
    // Validate full name
    if (!validateFullName(formData.fullname)) {
      setError('❌ Invalid full name! Must start with capital letter, contain only letters (no numbers or symbols), and each word must start with a capital letter. Examples: John Doe, Mary Ann Smith');
      setLoading(false);
      return;
    }
    
    // Validate email
    if (!validateEmailFormat(formData.email)) {
      setError('❌ Invalid email! Must contain only letters before @ and domain must be @gmail.com, @yahoo.com, or @example.com');
      setLoading(false);
      return;
    }
    
    // Validate password strength
    if (formData.password.length < 6) {
      setError('❌ Password must be at least 6 characters long');
      setLoading(false);
      return;
    }
    
    try {
      await axios.post('http://localhost:5000/api/auth/register', {
        fullname: formData.fullname.trim(),
        email: formData.email,
        password: formData.password
      });
      setMessage('✅ Registration successful! Please login.');
      setIsLogin(true);
      setFormData({ fullname: '', email: '', password: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // ========== LOGIN HANDLER ==========
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    
    // Validate email format before login
    if (!validateEmailFormat(formData.email)) {
      setError('❌ Invalid email format. Use @gmail.com, @yahoo.com, or @example.com');
      setLoading(false);
      return;
    }
    
    if (formData.password.length < 6) {
      setError('❌ Password must be at least 6 characters');
      setLoading(false);
      return;
    }
    
    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', {
        email: formData.email,
        password: formData.password
      }, {
        withCredentials: true
      });
      
      // Use AuthContext login instead of onLogin prop
      login(res.data.user, res.data.token);
      
      setMessage('✅ Login successful! Redirecting...');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  // ========== FORGOT PASSWORD HANDLER ==========
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    
    if (!validateEmailFormat(resetData.email)) {
      setError('❌ Invalid email format. Use @gmail.com, @yahoo.com, or @example.com');
      setLoading(false);
      return;
    }
    
    try {
      const res = await axios.post('http://localhost:5000/api/auth/forgot-password', {
        email: resetData.email
      });
      setMessage(`✅ Reset token generated: ${res.data.resetToken}. Use this token to reset your password.`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send reset request');
    } finally {
      setLoading(false);
    }
  };

  // ========== RESET PASSWORD HANDLER ==========
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    
    if (resetData.newPassword.length < 6) {
      setError('❌ Password must be at least 6 characters');
      setLoading(false);
      return;
    }
    
    try {
      await axios.post('http://localhost:5000/api/auth/reset-password', {
        token: resetData.token,
        newPassword: resetData.newPassword
      });
      setMessage('✅ Password reset successful! Please login.');
      setShowReset(false);
      setResetData({ email: '', token: '', newPassword: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  // ========== REAL-TIME FULLNAME VALIDATION DISPLAY ==========
  const getFullnameValidationMessage = () => {
    if (!formData.fullname) return null;
    if (validateFullName(formData.fullname)) {
      return <span className="text-green-500 text-xs">✓ Valid name format</span>;
    } else {
      return <span className="text-red-500 text-xs">✗ Must start with capital letter, no numbers/symbols (e.g., John Doe)</span>;
    }
  };

  // ========== RENDER LOGIN/REGISTER FORM ==========
  const renderLoginRegisterForm = () => {
    return (
      <form onSubmit={isLogin ? handleLogin : handleRegister}>
        {/* Full Name - Only show on Register */}
        {!isLogin && (
          <div className="mb-4">
            <label className="block text-sm font-bold mb-1 text-gray-700">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className={`w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                formData.fullname && !validateFullName(formData.fullname) ? 'border-red-500' : 'border-gray-300'
              }`}
              value={formData.fullname}
              onChange={(e) => setFormData({...formData, fullname: e.target.value})}
              placeholder="John Doe"
              required={!isLogin}
              disabled={loading}
            />
            <div className="mt-1">
              {getFullnameValidationMessage()}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Examples: <span className="font-bold text-green-600">John Doe</span> or <span className="font-bold text-green-600">Mary Ann Smith</span>
            </p>
            <p className="text-xs text-red-500 mt-1">
              ❌ Wrong: john doe, JOHN DOE, John123, John@Doe, John-Doe
            </p>
          </div>
        )}
        
        {/* Email Field */}
        <div className="mb-4">
          <label className="block text-sm font-bold mb-1 text-gray-700">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            placeholder="username@gmail.com"
            required
            disabled={loading}
          />
          <p className="text-xs text-gray-500 mt-1">
            ✅ Allowed: @gmail.com, @yahoo.com, @example.com
          </p>
          <p className="text-xs text-red-500 mt-1">
            ❌ Wrong: john123@gmail.com, john@outlook.com
          </p>
        </div>
        
        {/* Password Field */}
        <div className="mb-4">
          <label className="block text-sm font-bold mb-1 text-gray-700">
            Password <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            placeholder="••••••"
            required
            disabled={loading}
          />
          <p className="text-xs text-gray-500 mt-1">
            Minimum 6 characters
          </p>
        </div>
        
        {/* Submit Button */}
        <button 
          type="submit" 
          className="w-full bg-blue-500 text-white p-2 rounded hover:bg-blue-600 transition duration-200 font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={loading}
        >
          {loading ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              {isLogin ? 'Logging in...' : 'Registering...'}
            </div>
          ) : (
            isLogin ? 'Login' : 'Register'
          )}
        </button>
      </form>
    );
  };

  // ========== RENDER FORGOT PASSWORD FORM ==========
  const renderForgotPasswordForm = () => {
    return (
      <>
        {/* Request Reset Token Form */}
        <form onSubmit={handleForgotPassword}>
          <div className="mb-4">
            <label className="block text-sm font-bold mb-1 text-gray-700">
              Email Address
            </label>
            <input
              type="email"
              className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-yellow-500"
              value={resetData.email}
              onChange={(e) => setResetData({...resetData, email: e.target.value})}
              placeholder="your@email.com"
              required
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-1">
              Enter your registered email to receive reset token
            </p>
          </div>
          <button 
            type="submit" 
            className="w-full bg-yellow-500 text-white p-2 rounded hover:bg-yellow-600 transition duration-200 font-bold disabled:opacity-50"
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Reset Token'}
          </button>
        </form>
        
        <hr className="my-4" />
        
        {/* Reset Password Form */}
        <form onSubmit={handleResetPassword}>
          <div className="mb-4">
            <label className="block text-sm font-bold mb-1 text-gray-700">
              Reset Token
            </label>
            <input
              type="text"
              className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
              value={resetData.token}
              onChange={(e) => setResetData({...resetData, token: e.target.value})}
              placeholder="Enter token"
              required
              disabled={loading}
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-bold mb-1 text-gray-700">
              New Password
            </label>
            <input
              type="password"
              className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
              value={resetData.newPassword}
              onChange={(e) => setResetData({...resetData, newPassword: e.target.value})}
              placeholder="••••••"
              required
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-1">
              Minimum 6 characters
            </p>
          </div>
          
          <button 
            type="submit" 
            className="w-full bg-green-500 text-white p-2 rounded hover:bg-green-600 transition duration-200 font-bold disabled:opacity-50"
            disabled={loading}
          >
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
        
        {/* Back to Login Button */}
        <button
          onClick={() => {
            setShowReset(false);
            setError('');
            setMessage('');
            setResetData({ email: '', token: '', newPassword: '' });
          }}
          className="w-full mt-4 text-gray-500 text-sm hover:text-gray-700 transition duration-200"
          disabled={loading}
        >
          ← Back to Login
        </button>
      </>
    );
  };

  // ========== MAIN RENDER ==========
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">SIMS</h1>
          <p className="text-gray-500 mt-1">Stock Inventory Management System</p>
          <h2 className="text-xl font-bold mt-4 text-gray-700">
            {showReset ? 'Reset Password' : (isLogin ? 'Welcome Back' : 'Create Account')}
          </h2>
        </div>
        
        {/* Message Alerts */}
        {message && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded mb-4 text-sm">
            {message}
          </div>
        )}
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded mb-4 text-sm">
            {error}
          </div>
        )}
        
        {/* Form Content */}
        {showReset ? renderForgotPasswordForm() : renderLoginRegisterForm()}
        
        {/* Footer Links (only show on login/register, not on reset) */}
        {!showReset && (
          <div className="mt-4 text-center space-y-2">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
                setMessage('');
                setFormData({ fullname: '', email: '', password: '' });
              }}
              className="text-blue-500 text-sm hover:text-blue-700 transition duration-200"
              disabled={loading}
            >
              {isLogin ? "Don't have an account? Register" : "Already have an account? Login"}
            </button>
            
            {isLogin && (
              <div>
                <button
                  onClick={() => setShowReset(true)}
                  className="text-red-500 text-sm hover:text-red-700 transition duration-200"
                  disabled={loading}
                >
                  Forgot Password?
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Demo Credentials Hint (for presentation only) */}
        {isLogin && !showReset && (
          <div className="mt-6 p-3 bg-gray-50 rounded text-xs text-gray-500 text-center border border-gray-200">
            <p className="font-bold">Demo Credentials:</p>
            <p>Email: john@gmail.com | Password: 123456</p>
            <p className="mt-1 text-gray-400">Or register with your own account</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;