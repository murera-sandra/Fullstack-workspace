import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SpareParts from './pages/SpareParts';
import StockIn from './pages/StockIn';
import StockOut from './pages/StockOut';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Layout from './components/Layout';

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Login Route - Redirect to dashboard if already authenticated */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      
      {/* Dashboard Routes */}
      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Layout>
              <Dashboard />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      
      <Route
        path="/dashboard"
        element={
          isAuthenticated ? (
            <Layout>
              <Dashboard />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      
      {/* Spare Parts Route */}
      <Route
        path="/spare-parts"
        element={
          isAuthenticated ? (
            <Layout>
              <SpareParts />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      
      {/* Stock In Route */}
      <Route
        path="/stock-in"
        element={
          isAuthenticated ? (
            <Layout>
              <StockIn />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      
      {/* Stock Out Route */}
      <Route
        path="/stock-out"
        element={
          isAuthenticated ? (
            <Layout>
              <StockOut />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      
      {/* Reports Route */}
      <Route
        path="/reports"
        element={
          isAuthenticated ? (
            <Layout>
              <Reports />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      
      {/* Settings Route */}
      <Route
        path="/settings"
        element={
          isAuthenticated ? (
            <Layout>
              <Settings />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      
      {/* Catch all route - 404 redirect */}
      <Route 
        path="*" 
        element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} 
      />
    </Routes>
  );
}

export default App;