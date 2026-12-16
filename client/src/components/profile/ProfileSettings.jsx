import { useEffect, useRef, useState } from 'react';
import { User, Mail, Lock, Shield, Camera, Save, Loader2, Trash2, Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import toast from '../ui/Toast';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import { formatDisplayName } from '../../utils/helpers';

export default function ProfileSettings() {
  const { user, updateProfile, changePassword, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const fileInputRef = useRef(null);

  const profileForm = useForm({
    defaultValues: {
      name: formatDisplayName(user?.name),
      email: user?.email || '',
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: formatDisplayName(user.name),
        email: user.email || '',
      });
    }
  }, [user, profileForm]);

  const passwordForm = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onProfileSubmit = async (data) => {
    setProfileLoading(true);
    try {
      await updateProfile({
        ...data,
        name: formatDisplayName(data.name),
      });
      toast.success('Profile updated successfully!');
      refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const onPasswordSubmit = async (data) => {
    setPasswordLoading(true);
    try {
      await changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      toast.success('Password changed successfully!');
      passwordForm.reset();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be less than 2MB');
      return;
    }

    setAvatarLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          await updateProfile({ profileImage: event.target.result });
          toast.success('Profile photo updated!');
          refreshUser();
        } catch (error) {
          toast.error(error.response?.data?.message || 'Failed to update profile photo');
        } finally {
          setAvatarLoading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error('Failed to process image');
      setAvatarLoading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user?.profileImage) return;
    setAvatarLoading(true);
    try {
      await updateProfile({ profileImage: '' });
      toast.success('Profile photo removed!');
      refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to remove profile photo');
    } finally {
      setAvatarLoading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">Profile Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your account settings and preferences</p>
      </div>

      {/* Tabs */}
      <div className="tabs border-b border-gray-200 dark:border-gray-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab ${activeTab === tab.id ? 'tab-active' : ''}`}
          >
            <tab.icon className="w-4 h-4 mr-2" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <Card>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
            {/* Avatar */}
            <div className="flex flex-wrap items-center gap-6">
              <div className="relative">
                <Avatar
                  name={formatDisplayName(user?.name)}
                  src={user?.profileImage}
                  size="xl"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={avatarLoading}
                  aria-label="Change profile photo"
                  className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-primary-600 text-white flex items-center justify-center cursor-pointer hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  <Camera className="w-5 h-5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  disabled={avatarLoading}
                />
              </div>
              <div className="space-y-2">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Profile Picture</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Upload a new photo (PNG, JPG, WEBP up to 2MB) or remove your current photo
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    loading={avatarLoading}
                    onClick={() => fileInputRef.current?.click()}
                    leftIcon={<Upload className="w-4 h-4" />}
                  >
                    {user?.profileImage ? 'Change Photo' : 'Upload Photo'}
                  </Button>
                  {user?.profileImage && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={avatarLoading}
                      onClick={handleRemoveAvatar}
                      leftIcon={<Trash2 className="w-4 h-4" />}
                      className="text-error-600 hover:text-error-700 hover:bg-error-50 dark:hover:bg-error-950/30"
                    >
                      Remove Photo
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 dark:border-gray-800 pt-6" />

            {/* Profile Fields */}
            <div className="grid sm:grid-cols-2 gap-6">
              <Input
                label="Full Name"
                leftIcon={<User className="w-5 h-5 text-gray-400" />}
                error={profileForm.formState.errors.name?.message}
                {...profileForm.register('name', {
                  required: 'Name is required',
                  minLength: { value: 2, message: 'Name must be at least 2 characters' },
                  maxLength: { value: 100, message: 'Name cannot exceed 100 characters' },
                })}
              />
              <Input
                label="Email"
                type="email"
                leftIcon={<Mail className="w-5 h-5 text-gray-400" />}
                error={profileForm.formState.errors.email?.message}
                {...profileForm.register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                })}
              />
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-800">
              <Button type="submit" loading={profileLoading} leftIcon={profileLoading ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <Card>
          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-6 max-w-md">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Change Password</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Update your password to keep your account secure</p>
            </div>

            <Input
              label="Current Password"
              type="password"
              leftIcon={<Lock className="w-5 h-5 text-gray-400" />}
              error={passwordForm.formState.errors.currentPassword?.message}
              {...passwordForm.register('currentPassword', { required: 'Current password is required' })}
              autoComplete="current-password"
            />

            <Input
              label="New Password"
              type="password"
              leftIcon={<Lock className="w-5 h-5 text-gray-400" />}
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register('newPassword', {
                required: 'New password is required',
                minLength: { value: 8, message: 'Password must be at least 8 characters' },
                validate: {
                  uppercase: (v) => /[A-Z]/.test(v) || 'Must contain an uppercase letter',
                  lowercase: (v) => /[a-z]/.test(v) || 'Must contain a lowercase letter',
                  number: (v) => /\d/.test(v) || 'Must contain a number',
                  special: (v) => /[@$!%*?&]/.test(v) || 'Must contain a special character (@$!%*?&)',
                },
              })}
              autoComplete="new-password"
            />

            <Input
              label="Confirm New Password"
              type="password"
              leftIcon={<Lock className="w-5 h-5 text-gray-400" />}
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (v) => v === passwordForm.watch('newPassword') || 'Passwords do not match',
              })}
              autoComplete="new-password"
            />

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-800">
              <Button type="submit" loading={passwordLoading} leftIcon={passwordLoading ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}>
                Update Password
              </Button>
            </div>
          </form>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-6 mt-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Account Information</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
                <p className="text-gray-500">Role</p>
                <p className="font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="capitalize">{user?.role}</Badge>
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
                <p className="text-gray-500">Member Since</p>
                <p className="font-medium text-gray-900 dark:text-gray-100 mt-1">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Unknown'}
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
                <p className="text-gray-500">Last Login</p>
                <p className="font-medium text-gray-900 dark:text-gray-100 mt-1">
                  {user?.lastLogin ? new Date(user.lastLogin).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Never'}
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
                <p className="text-gray-500">Account Status</p>
                <p className="font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2 mt-1">
                  <Badge variant={user?.isActive ? 'success' : 'error'}>
                    {user?.isActive ? 'Active' : 'Deactivated'}
                  </Badge>
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
