import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle, Shield } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from '../../components/ui/Toast';

export default function AdminLogin() {
  const { adminLogin, error: authError, clearError } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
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
      await adminLogin({
        ...data,
        email: (data.email || '').trim().toLowerCase(),
      });
      toast.success('Welcome to the Admin Portal!');
      navigate('/admin', { replace: true });
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Admin login failed';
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
        <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">Admin Sign In</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">Sign in to manage users, quizzes, and platform analytics</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {(localError || authError) && (
          <div className="flex items-center gap-2 p-3 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-xl text-error-600 animate-slide-up" role="alert">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm">{localError || authError}</p>
          </div>
        )}

        <Input
          label="Admin Email"
          type="email"
          placeholder="admin@quizify.com"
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

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
            })}
            autoComplete="current-password"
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

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              {...register('rememberMe')}
            />
            <span className="text-sm text-gray-600 dark:text-gray-400">Remember me</span>
          </label>
          <Link to="/forgot-password" className="link text-sm">
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={isLoading}
          leftIcon={isLoading ? <Loader2 className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
        >
          Sign In as Admin
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-center text-sm text-gray-600 dark:text-gray-400">
        <p>
          Need a new admin account?{' '}
          <Link to="/admin/register" className="link font-medium">
            Register Admin
          </Link>
        </p>
        <p>
          Not an administrator?{' '}
          <Link to="/login" className="link font-medium">
            Student / Host Login
          </Link>
        </p>
      </div>
    </div>
  );
}
