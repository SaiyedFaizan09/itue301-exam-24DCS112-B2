import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const getHomeRouteForRole = (userRole) => {
  if (userRole === 'admin') return '/admin';
  if (userRole === 'doctor') return '/doctor';
  return '/book';
};

const LoginPage = () => {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (token) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      if (mode === 'register') {
        await axiosInstance.post('/auth/register', {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        setSuccessMessage('Registration successful. Please sign in with your credentials.');
        setMode('login');
        setPassword('');
      } else {
        const response = await axiosInstance.post('/auth/login', {
          email: email.trim(),
          password,
        });
        const { token: nextToken, user: nextUser } = response.data;
        login(nextToken, nextUser);
        navigate(getHomeRouteForRole(nextUser.role));
      }
    } catch (err) {
      const serverMessage =
        err.response?.data?.message ||
        'Authentication request failed. Please check your details.';
      setError(serverMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-md border-2 border-slate-950 bg-white p-6">
      <h1 className="text-xl font-bold uppercase tracking-tight text-slate-950">
        MediSlot Portal Access
      </h1>
      <p className="mt-1 text-sm text-slate-700">
        Sign in as a patient, doctor, or admin, or register a new patient account.
      </p>

      <div className="mt-4 grid grid-cols-2 border-2 border-slate-950">
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={`cursor-pointer py-2 text-sm font-bold uppercase focus:outline-2 focus:outline-offset-2 focus:outline-blue-700 ${
            mode === 'login'
              ? 'bg-slate-950 text-white'
              : 'bg-white text-slate-950 hover:bg-slate-100'
          }`}
        >
          Portal Login
        </button>
        <button
          type="button"
          onClick={() => switchMode('register')}
          className={`cursor-pointer border-l-2 border-slate-950 py-2 text-sm font-bold uppercase focus:outline-2 focus:outline-offset-2 focus:outline-blue-700 ${
            mode === 'register'
              ? 'bg-slate-950 text-white'
              : 'bg-white text-slate-950 hover:bg-slate-100'
          }`}
        >
          Patient Register
        </button>
      </div>

      {error && (
        <div
          className="mt-4 border-2 border-red-900 bg-red-50 p-3 text-sm font-semibold text-red-900"
          role="alert"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          className="mt-4 border-2 border-green-900 bg-green-50 p-3 text-sm font-semibold text-green-900"
          role="status"
        >
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {mode === 'register' && (
          <>
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-bold uppercase text-slate-900"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Verma"
                className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="auth-phone"
                className="block text-xs font-bold uppercase text-slate-900"
              >
                10-Digit Phone Number
              </label>
              <input
                id="auth-phone"
                type="tel"
                required
                pattern="\d{10}"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 font-mono text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-bold uppercase text-slate-900"
          >
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-bold uppercase text-slate-900"
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer border-2 border-slate-950 bg-slate-950 px-4 py-2.5 text-sm font-bold uppercase text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
          >
            {mode === 'register' ? 'Create Patient Account' : 'Sign In'}
          </button>
        </div>

        {loading && (
          <div className="pt-1">
            <LoadingSpinner label={mode === 'register' ? 'Registering...' : 'Signing in...'} />
          </div>
        )}
      </form>
    </section>
  );
};

export default LoginPage;
