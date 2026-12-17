import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, User, Mail, Lock, Shield, KeyRound, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from '../../components/ui/Toast';

const passwordRequirements = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'One number', test: (p) => /\d/.test(p) },
  { label: 'One special character', test: (p) => /[@$!%*?&]/.test(p) },
];

export default function AdminRegister() {
  const { adminRegister, error: authError, clearError } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    clearError?.();
  }, [clearError]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setIsLoading(true);
    setLocalError(null);
    try {
      await adminRegister({
        name: (data.name || '').trim(),
        email: (data.email || '').trim().toLowerCase(),
        password: data.password,
        confirmPassword: data.confirmPassword,
        adminKey: (data.adminKey || '').trim(),
      });
      toast.success('Administrator account created successfully! Please sign in to continue.');
      navigate('/admin/login', { replace: true });
    } catch (error) {
      const errorMessage = error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Admin registration failed';
      setLocalError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-2xl bg-error-100 dark:bg-error-900/30 text-error-600 flex items-center justify-center mx-auto mb-3">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">Admin Registration</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">Create an administrator account using your access key</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {(localError || authError) && (
          <div className="flex items-center gap-2 p-3 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-xl text-error-600 animate-slide-up" role="alert">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm">{localError || authError}</p>
          </div>
        )}

        <Input
          label="Full Name"
          type="text"
          placeholder="Alex Mercer"
          leftIcon={<User className="w-5 h-5 text-gray-400" />}
          error={errors.name?.message}
          {...register('name', {
            required: 'Name is required',
            minLength: { value: 2, message: 'Name must be at least 2 characters' },
            maxLength: { value: 100, message: 'Name cannot exceed 100 characters' },
          })}
          autoComplete="name"
          disabled={isLoading}
        />

        <Input
          label="Admin Email"
          type="email"
          placeholder="admin@quizify.com"
          leftIcon={<Mail className="w-5 h-5 text-gray-400" />}
          error={errors.email?.message}
          {...register('email', {
            setValueAs: (v) => (typeof v === 'string' ? v.trim() : v),
            required: 'Email is required',
            pattern: {
              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
              message: 'Invalid email address',
            },
          })}
          autoComplete="email"
          disabled={isLoading}
        />

        <Input
          label="Administrator Key"
          type="password"
          placeholder="Enter admin registration key"
          leftIcon={<KeyRound className="w-5 h-5 text-gray-400" />}
          error={errors.adminKey?.message}
          {...register('adminKey', {
            required: 'Administrator registration key is required',
          })}
          disabled={isLoading}
          hint="Configured via server ADMIN_REGISTER_KEY"
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Create a strong password"
            leftIcon={<Lock className="w-5 h-5 text-gray-400" />}
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Password must be at least 8 characters' },
              validate: {
                uppercase: (v) => /[A-Z]/.test(v) || 'Must contain an uppercase letter',
                lowercase: (v) => /[a-z]/.test(v) || 'Must contain a lowercase letter',
                number: (v) => /\d/.test(v) || 'Must contain a number',
                special: (v) => /[@$!%*?&]/.test(v) || 'Must contain a special character (@$!%*?&)',
              },
              onChange: (e) => setPassword(e.target.value),
            })}
            autoComplete="new-password"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600 transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl p-3">
          <p className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-2">Password requirements:</p>
          <ul className="space-y-1">
            {passwordRequirements.map((req, index) => (
              <li key={index} className="flex items-center gap-2 text-xs">
                <span
                  className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-all ${
                    req.test(password)
                      ? 'border-success-500 bg-success-500 text-white'
                      : 'border-gray-300 text-gray-400'
                  }`}
                >
                  {req.test(password) && (
                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </span>
                <span className={req.test(password) ? 'text-success-600' : 'text-gray-500 dark:text-gray-400'}>
                  {req.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <Input
            label="Confirm Password"
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="Confirm your password"
            leftIcon={<Lock className="w-5 h-5 text-gray-400" />}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Please confirm your password',
              validate: (v) => v === password || 'Passwords do not match',
            })}
            autoComplete="new-password"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600 transition-colors"
            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
          >
            {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={isLoading}
          leftIcon={isLoading ? <Loader2 className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
        >
          Register Admin Account
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-center text-sm text-gray-600 dark:text-gray-400">
        <p>
          Already have an admin account?{' '}
          <Link to="/admin/login" className="link font-medium">
            Admin Sign In
          </Link>
        </p>
        <p>
          Regular user?{' '}
          <Link to="/register" className="link font-medium">
            Student / Host Registration
          </Link>
        </p>
      </div>
    </div>
  );
}
