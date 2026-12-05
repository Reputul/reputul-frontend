// CHANGED (signup): shorter sign-up form that signs the owner straight in.
// - After registering, calls login() and goes to /dashboard; if that login fails, falls back to /login.
// - Removed the confirm-password field (there's a show/hide toggle instead).
// - One password rule ("At least 8 characters"). The backend (RegisterRequest) has no password rules,
//   so the old uppercase / number / special-character chips were frontend-only.
// - Per-field errors linked with aria-describedby; focus moves to the first field with an error.
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { buildUrl, API_ENDPOINTS } from '../config/api';
import {
  AlertCircle,
  ShieldAlert,
  ArrowRight,
  Star,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Smartphone
} from "lucide-react";

// ADDED (signup): the one password rule. Keep in step with the backend if it ever adds validation.
export const MIN_PASSWORD_LENGTH = 8;

// ADDED (signup): field order = the order focus moves through when several fields have errors
const FIELD_ORDER = ['name', 'email', 'phone', 'password', 'terms'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ADDED (signup): returns { field: message } for every field that needs fixing
export const validateSignup = (form, agreedToTerms) => {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Enter your name.';
  if (!form.email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Enter an email address like name@company.com.';
  // TODO(clarify: removing phone is blocked until the Twilio console shows whether a registration cites this form as the opt-in.)
  const phoneDigits = form.phone.replace(/\D/g, '');
  if (!form.phone.trim()) errors.phone = 'Enter your mobile number.';
  else if (phoneDigits.length < 10) errors.phone = 'Enter a mobile number with area code.';
  if (form.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
  }
  if (!agreedToTerms) errors.terms = 'Check the box to agree to the terms and account texts.';
  return errors;
};

// ADDED (signup): turn the backend's reply (a plain string today, problem+json later) into one plain sentence
const serverMessage = (err) => {
  const data = err?.response?.data;
  let text = typeof data === 'string' ? data : (data?.error || data?.detail || data?.message || '');
  if (/already registered/i.test(text)) return 'That email already has an account. Sign in instead.';
  if (!text) return "We couldn't create your account. Check your connection and try again.";
  return text;
};

const inputClass = (hasError) =>
  `w-full h-11 px-3 rounded-lg border bg-white text-base text-slate-900 placeholder-slate-400 outline-none transition-colors focus:ring-2 focus:ring-[#6D28D9] focus:ring-offset-2 ${
    hasError ? 'border-[#B91C1C]' : 'border-[#CBD5E1] focus:border-[#6D28D9]'
  }`;

const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-xs text-[#B91C1C]">
      <AlertCircle size={14} className="shrink-0 mt-px" aria-hidden="true" />
      <span>{message}</span>
    </p>
  ) : null;

const RegisterPage = () => {
  // CHANGED (signup): also take login() so the owner is signed in right after sign-up
  const { token, login } = useAuth();
  const navigate = useNavigate();

  // CHANGED (signup): no confirmPassword
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });

  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // ADDED (signup): per-field errors, shown after the first submit attempt
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  // ADDED (signup): refs so focus can move to the first field with an error
  const fieldRefs = {
    name: useRef(null),
    email: useRef(null),
    phone: useRef(null),
    password: useRef(null),
    terms: useRef(null)
  };
  const errorRef = useRef(null);

  useEffect(() => {
    if (token) {
      navigate('/dashboard');
    }
  }, [token, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
    // ADDED (signup): clear a field's error as soon as it's fixed
    if (fieldErrors[name]) {
      const next = validateSignup({ ...form, [name]: value }, agreedToTerms);
      setFieldErrors((prev) => ({ ...prev, [name]: next[name] }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // CHANGED (signup): one validation pass, focus the first problem
    const errors = validateSignup(form, agreedToTerms);
    setFieldErrors(errors);
    const firstInvalid = FIELD_ORDER.find((f) => errors[f]);
    if (firstInvalid) {
      fieldRefs[firstInvalid].current?.focus();
      return;
    }

    setLoading(true);
    setError('');

    try {
      await axios.post(buildUrl(API_ENDPOINTS.AUTH.REGISTER), {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password
      });
    } catch (err) {
      setError(serverMessage(err));
      setLoading(false);
      // Move focus to the message so screen readers and keyboard users land on it
      setTimeout(() => errorRef.current?.focus(), 0);
      return;
    }

    // CHANGED (signup): sign in straight away instead of sending the owner to /login to type it all again
    try {
      await login(form.email.trim(), form.password);
      navigate('/dashboard', { replace: true });
    } catch {
      // Account exists but auto sign-in failed: fall back to the old flow
      navigate('/login', { state: { message: 'Your account is ready. Sign in to continue.' } });
    } finally {
      setLoading(false);
    }
  };

  // ADDED (signup): aria-describedby helper (helper text first, then the error)
  const describedBy = (...ids) => ids.filter(Boolean).join(' ') || undefined;

  return (
    <div className="min-h-screen bg-white flex font-sans text-slate-900 selection:bg-[#7d2ae8] selection:text-white">

      {/* LEFT SIDE: Form Section */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-20 xl:px-24 py-10 bg-white relative">
        <div className="w-full max-w-sm mx-auto lg:w-96">

          {/* Logo Section */}
          <div className="flex items-center gap-3 mb-8">
            <img src="/assets/logos/reputul-logo.svg" alt="" className="h-8 w-auto" />
            <span className="text-2xl font-bold tracking-tight text-slate-900">Reputul</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-2">
            Start your 14-day free trial
          </h1>
          <p className="text-slate-500 mb-6">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#6D28D9] hover:text-[#5B21B6] transition-colors">
              Sign in
            </Link>
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* CHANGED (signup): server errors are announced and take focus */}
            <div role="alert" aria-live="assertive">
              {error && (
                <div
                  ref={errorRef}
                  tabIndex={-1}
                  className="p-3 bg-[#FEF2F2] border border-red-100 rounded-lg flex items-start gap-3 text-sm text-[#B91C1C] outline-none"
                >
                  <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Name Input */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-900 mb-1.5">
                Your name
              </label>
              <input
                ref={fieldRefs.name}
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                aria-invalid={fieldErrors.name ? 'true' : undefined}
                aria-describedby={describedBy(fieldErrors.name && 'name-error')}
                value={form.name}
                onChange={handleChange}
                className={inputClass(!!fieldErrors.name)}
                placeholder="John Doe"
              />
              <FieldError id="name-error" message={fieldErrors.name} />
            </div>

            {/* Email Input */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-900 mb-1.5">
                Email
              </label>
              <input
                ref={fieldRefs.email}
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                aria-invalid={fieldErrors.email ? 'true' : undefined}
                aria-describedby={describedBy(fieldErrors.email && 'email-error')}
                value={form.email}
                onChange={handleChange}
                className={inputClass(!!fieldErrors.email)}
                placeholder="john@company.com"
              />
              <FieldError id="email-error" message={fieldErrors.email} />
            </div>

            {/* Phone Input */}
            {/* CHANGED (signup): kept (SMS consent), with one line saying why it's needed */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-900 mb-1.5">
                Mobile phone
              </label>
              <div className="relative">
                <input
                  ref={fieldRefs.phone}
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  aria-invalid={fieldErrors.phone ? 'true' : undefined}
                  aria-describedby={describedBy('phone-help', fieldErrors.phone && 'phone-error')}
                  value={form.phone}
                  onChange={handleChange}
                  className={`${inputClass(!!fieldErrors.phone)} pl-10`}
                  placeholder="(555) 123-4567"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Smartphone size={18} aria-hidden="true" />
                </div>
              </div>
              <p id="phone-help" className="mt-1.5 text-xs text-slate-500">
                For account alerts by text. Reply STOP anytime.
              </p>
              <FieldError id="phone-error" message={fieldErrors.phone} />
            </div>

            {/* Password Input */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-900 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  ref={fieldRefs.password}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  aria-invalid={fieldErrors.password ? 'true' : undefined}
                  aria-describedby={describedBy('password-help', fieldErrors.password && 'password-error')}
                  value={form.password}
                  onChange={handleChange}
                  className={`${inputClass(!!fieldErrors.password)} pr-12`}
                />
                {/* CHANGED (signup): labelled toggle with a 44px tap target */}
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  aria-controls="password"
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9]"
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {/* CHANGED (signup): one rule instead of four chips */}
              <p
                id="password-help"
                className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                  form.password.length >= MIN_PASSWORD_LENGTH ? 'text-green-700' : 'text-slate-500'
                }`}
              >
                {form.password.length >= MIN_PASSWORD_LENGTH && <Check size={14} aria-hidden="true" />}
                At least {MIN_PASSWORD_LENGTH} characters
              </p>
              <FieldError id="password-error" message={fieldErrors.password} />
            </div>

            {/* Compliance Checkbox */}
            <div className="pt-1">
              <div className="flex items-start gap-3">
                <div className="relative flex items-center mt-0.5">
                  <input
                    ref={fieldRefs.terms}
                    id="terms"
                    type="checkbox"
                    checked={agreedToTerms}
                    aria-invalid={fieldErrors.terms ? 'true' : undefined}
                    aria-describedby={describedBy(fieldErrors.terms && 'terms-error')}
                    onChange={(e) => {
                      setAgreedToTerms(e.target.checked);
                      if (e.target.checked && fieldErrors.terms) {
                        setFieldErrors((prev) => ({ ...prev, terms: undefined }));
                      }
                    }}
                    className={`peer h-5 w-5 cursor-pointer appearance-none rounded-md border transition-colors checked:border-[#6D28D9] checked:bg-[#6D28D9] hover:border-[#6D28D9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 ${
                      fieldErrors.terms ? 'border-[#B91C1C]' : 'border-slate-300'
                    }`}
                  />
                  <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100">
                    <Check size={14} strokeWidth={3} aria-hidden="true" />
                  </div>
                </div>
                <label htmlFor="terms" className="text-xs text-slate-600 leading-relaxed cursor-pointer">
                  I agree to the <a href="#" className="underline decoration-slate-300 underline-offset-2 hover:text-[#6D28D9]">Terms of Service</a> and <a href="#" className="underline decoration-slate-300 underline-offset-2 hover:text-[#6D28D9]">Privacy Policy</a>.
                  I also consent to receive SMS account alerts and security notifications from Reputul. Message frequency varies. Reply STOP to opt out.
                </label>
              </div>
              <FieldError id="terms-error" message={fieldErrors.terms} />
            </div>

            {/* CHANGED (signup): no hover lift (DESIGN.md), 48px primary on phones */}
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="w-full h-12 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-lg font-semibold text-base transition-colors disabled:opacity-70 flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  Creating your account…
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* RIGHT SIDE: Branding & Social Proof */}
      <div className="hidden lg:flex flex-1 relative bg-slate-900 overflow-hidden flex-col justify-center px-20">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#7d2ae8] rounded-full mix-blend-multiply filter blur-[120px] opacity-20"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-500 rounded-full mix-blend-multiply filter blur-[100px] opacity-10"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>

        <div className="relative z-10 max-w-lg">
          <div className="bg-white/10 backdrop-blur-md border border-white/10 p-8 rounded-3xl mb-12 shadow-2xl">
            <div className="flex gap-1 mb-6">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} size={20} className="text-yellow-400 fill-yellow-400" />
              ))}
            </div>
            <p className="text-xl text-white font-medium leading-relaxed mb-6">
              "We went from 12 reviews to over 150 in just two months. Reputul is the only tool that actually gets customers to take action."
            </p>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                MS
              </div>
              <div>
                <div className="text-white font-bold">Mike Stevenson</div>
                <div className="text-slate-400 text-sm">Owner, Stevenson Plumbing</div>
              </div>
            </div>
          </div>

          <div className="space-y-6 pl-2">
            <FeatureItem text="Get found on Google Maps automatically" />
            <FeatureItem text="Intercept negative feedback privately" />
            <FeatureItem text="No credit card required for trial" />
          </div>
        </div>
      </div>
    </div>
  );
};

const FeatureItem = ({ text }) => (
  <div className="flex items-center gap-3 text-slate-300">
    <div className="w-6 h-6 rounded-full bg-[#7d2ae8]/20 flex items-center justify-center shrink-0">
      <Check size={14} className="text-[#7d2ae8]" />
    </div>
    <span className="font-medium">{text}</span>
  </div>
);


export default RegisterPage;
