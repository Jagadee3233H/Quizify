import { useEffect, useState } from 'react';
import { Search, User, UserPlus, UserCheck, UserX, Trash2, Edit, Activity, Download } from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import { getTimeAgo, formatDisplayName } from '../../utils/helpers';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    isActive: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'student', isActive: true, password: '' });
  const [saving, setSaving] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [userActivity, setUserActivity] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, [pagination.page, filters]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
      };
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null) delete params[key];
      });

      const response = await adminApi.getUsers(params);
      setUsers(response.data.data.docs);
      setPagination({
        page: response.data.data.page,
        limit: response.data.data.limit,
        totalPages: response.data.data.totalPages,
        totalDocs: response.data.data.totalDocs,
      });
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleDeleteUser = async () => {
    try {
      await adminApi.deleteUser(deletingUserId);
      toast.success('User deleted successfully');
      setDeleteModalOpen(false);
      setDeletingUserId(null);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete user');
    }
  };

  const toggleUserStatus = async (user) => {
    try {
      await adminApi.updateUser(user._id, { isActive: !user.isActive });
      toast.success(`User ${!user.isActive ? 'activated' : 'deactivated'}`);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createUser(createForm);
      toast.success('User created successfully');
      setCreateModalOpen(false);
      setCreateForm({ name: '', email: '', password: '', role: 'student' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setEditForm({
      name: formatDisplayName(user.name),
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      password: '',
    });
    setEditModalOpen(true);
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    try {
      const payload = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        isActive: editForm.isActive,
      };
      if (editForm.password.trim()) {
        payload.password = editForm.password.trim();
      }
      await adminApi.updateUser(editingUser._id, payload);
      toast.success('User updated successfully');
      setEditModalOpen(false);
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  const openActivityModal = async (user) => {
    setActivityModalOpen(true);
    setActivityLoading(true);
    setUserActivity(null);
    try {
      const res = await adminApi.getUserActivity(user._id);
      setUserActivity(res.data.data);
    } catch {
      toast.error('Failed to load user activity');
      setActivityModalOpen(false);
    } finally {
      setActivityLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!users.length) {
      toast.error('No users to export');
      return;
    }
    const headers = ['Name', 'Email', 'Role', 'Status', 'Last Login', 'Joined'];
    const rows = users.map((u) => [
      `"${formatDisplayName(u.name).replace(/"/g, '""')}"`,
      `"${(u.email || '').replace(/"/g, '""')}"`,
      u.role,
      u.isActive ? 'Active' : 'Inactive',
      u.lastLogin ? new Date(u.lastLogin).toISOString() : 'Never',
      u.createdAt ? new Date(u.createdAt).toISOString() : '',
    ].join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quizify-admin-users.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Users CSV exported!');
  };

  const openDeleteModal = (id) => {
    setDeletingUserId(id);
    setDeleteModalOpen(true);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">User Management</h1>
        </div>
        <Card>
          <Table>
            <Table.Body emptyMessage="Loading..." emptyColSpan={6} />
          </Table>
        </Card>
      </div>
    );
  }

  const roleBadges = {
    student: 'primary',
    host: 'secondary',
    admin: 'error',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">User Management</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage all platform users ({pagination.totalDocs} total)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
            Export CSV
          </Button>
          <Button onClick={() => setCreateModalOpen(true)} leftIcon={<UserPlus className="w-4 h-4" />}>
            Add User
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search users..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            <Select
              options={[
                { value: '', label: 'All Roles' },
                { value: 'student', label: 'Students' },
                { value: 'host', label: 'Quiz Creators' },
                { value: 'admin', label: 'Admins' },
              ]}
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
              wrapperClassName="w-full sm:w-40"
            />
            <Select
              options={[
                { value: '', label: 'All Status' },
                { value: 'true', label: 'Active' },
                { value: 'false', label: 'Inactive' },
              ]}
              value={filters.isActive}
              onChange={(e) => handleFilterChange('isActive', e.target.value)}
              wrapperClassName="w-full sm:w-40"
            />
            <Select
              options={[
                { value: 'createdAt,desc', label: 'Newest First' },
                { value: 'createdAt,asc', label: 'Oldest First' },
                { value: 'name,asc', label: 'Name (A-Z)' },
                { value: 'name,desc', label: 'Name (Z-A)' },
                { value: 'lastLogin,desc', label: 'Last Login' },
              ]}
              value={`${filters.sortBy},${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(',');
                handleFilterChange('sortBy', sortBy);
                handleFilterChange('sortOrder', sortOrder);
              }}
              wrapperClassName="w-full sm:w-48"
            />
          </div>
        </div>
      </Card>

      {/* Users Table */}
      <Card>
        {users.length === 0 ? (
          <div className="empty-state py-12">
            <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No users found</h3>
            <p className="empty-state-description">Try adjusting your filters</p>
          </div>
        ) : (
          <>
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>User</Table.HeaderCell>
                  <Table.HeaderCell>Email</Table.HeaderCell>
                  <Table.HeaderCell>Role</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell>Last Login</Table.HeaderCell>
                  <Table.HeaderCell>Joined</Table.HeaderCell>
                  <Table.HeaderCell>Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {users.map((user) => (
                  <Table.Row key={user._id}>
                    <Table.Cell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-medium">
                          {user.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <p className="font-medium text-gray-900">{formatDisplayName(user.name)}</p>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <p className="text-gray-600">{user.email}</p>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge variant={roleBadges[user.role] || 'gray'}>
                        {user.role}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge variant={user.isActive ? 'success' : 'error'}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-gray-600">
                        {user.lastLogin ? getTimeAgo(user.lastLogin) : 'Never'}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-gray-600">{getTimeAgo(user.createdAt)}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openActivityModal(user)}
                          leftIcon={<Activity className="w-4 h-4" />}
                          title="View User Activity"
                        >
                          Activity
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(user)}
                          leftIcon={<Edit className="w-4 h-4" />}
                          title="Edit User"
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleUserStatus(user)}
                          leftIcon={user.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          className={user.isActive ? 'text-warning-600 hover:text-warning-700' : 'text-success-600 hover:text-success-700'}
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        {user.role !== 'admin' && (
                          <Button variant="ghost" size="sm" onClick={() => openDeleteModal(user._id)} leftIcon={<Trash2 className="w-4 h-4" />} className="text-error-600 hover:text-error-700">
                            Delete
                          </Button>
                        )}
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>

            {pagination.totalPages > 1 && (
              <div className="flex justify-center mt-6 pt-4 border-t border-gray-100">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                />
              </div>
            )}
          </>
        )}
      </Card>

      {/* Delete User Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setDeletingUserId(null); }}
        title="Delete User"
        size="sm"
      >
        <p className="text-gray-600 dark:text-gray-300 mb-6">Are you sure you want to delete this user? This action cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeletingUserId(null); }}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteUser}>
            Delete User
          </Button>
        </div>
      </Modal>

      {/* Create User Modal */}
      <Modal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Create User Account" size="md">
        <form onSubmit={handleCreateUser} className="space-y-4">
          <Input
            label="Full Name"
            placeholder="Jane Doe"
            value={createForm.name}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
          <Input
            label="Email"
            type="email"
            placeholder="jane@example.com"
            value={createForm.email}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
            required
          />
          <Select
            label="Role"
            options={[
              { value: 'student', label: 'Student' },
              { value: 'host', label: 'Host (Quiz Creator)' },
              { value: 'admin', label: 'Administrator' },
            ]}
            value={createForm.role}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, role: e.target.value }))}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Strong password"
            value={createForm.password}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, password: e.target.value }))}
            hint="Min 8 characters with uppercase, lowercase, number, and special character"
            required
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" type="button" onClick={() => setCreateModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create User</Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={editModalOpen} onClose={() => { setEditModalOpen(false); setEditingUser(null); }} title="Edit User" size="md">
        <form onSubmit={handleEditUser} className="space-y-4">
          <Input
            label="Full Name"
            value={editForm.name}
            onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
          <Input
            label="Email"
            type="email"
            value={editForm.email}
            onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Role"
              options={[
                { value: 'student', label: 'Student' },
                { value: 'host', label: 'Host' },
                { value: 'admin', label: 'Admin' },
              ]}
              value={editForm.role}
              onChange={(e) => setEditForm((prev) => ({ ...prev, role: e.target.value }))}
            />
            <Select
              label="Status"
              options={[
                { value: 'true', label: 'Active' },
                { value: 'false', label: 'Inactive' },
              ]}
              value={String(editForm.isActive)}
              onChange={(e) => setEditForm((prev) => ({ ...prev, isActive: e.target.value === 'true' }))}
            />
          </div>
          <Input
            label="Reset Password (optional)"
            type="password"
            placeholder="Leave blank to keep current password"
            value={editForm.password}
            onChange={(e) => setEditForm((prev) => ({ ...prev, password: e.target.value }))}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" type="button" onClick={() => { setEditModalOpen(false); setEditingUser(null); }}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* User Activity Modal */}
      <Modal
        isOpen={activityModalOpen}
        onClose={() => { setActivityModalOpen(false); setUserActivity(null); }}
        title={userActivity ? `Activity: ${formatDisplayName(userActivity.user?.name)}` : 'User Activity'}
        size="lg"
      >
        {activityLoading ? (
          <p className="text-center text-gray-500 py-8">Loading activity...</p>
        ) : userActivity ? (
          <div className="space-y-5">
            {(() => {
              const isHostUser = userActivity.user?.role === 'host';
              const liveCount = isHostUser
                ? (userActivity.summary?.hostedSessionsCount ?? 0) + (userActivity.summary?.liveParticipationCount ?? 0)
                : (userActivity.summary?.liveParticipationCount ?? 0);
              return (
                <div className={`grid grid-cols-1 gap-3 ${isHostUser ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <p className="text-xs text-gray-500">Completed Quizzes</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{userActivity.summary?.completedAttempts ?? 0}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <p className="text-xs text-gray-500">Avg Score</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{userActivity.summary?.averageScore ?? 0}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <p className="text-xs text-gray-500">{isHostUser ? 'Live Sessions' : 'Live Participations'}</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{liveCount}</p>
                  </div>
                  {isHostUser && (
                    <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                      <p className="text-xs text-gray-500">Quizzes Created</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{userActivity.summary?.createdQuizzesCount ?? 0}</p>
                    </div>
                  )}
                </div>
              );
            })()}

            {userActivity.recentAttempts?.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Recent Quiz Attempts</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {userActivity.recentAttempts.map((a) => (
                    <div key={a._id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 text-sm">
                      <span className="font-medium text-gray-900 dark:text-gray-100 truncate">{a.quizId?.title || 'Quiz'}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant={a.percentage >= 50 ? 'success' : 'error'}>{a.percentage ?? 0}%</Badge>
                        <span className="text-xs text-gray-500">{getTimeAgo(a.submittedAt || a.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {userActivity.user?.role === 'host' && userActivity.createdQuizzes?.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Created Quizzes</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {userActivity.createdQuizzes.map((q) => (
                    <div key={q._id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 text-sm">
                      <span className="font-medium text-gray-900 dark:text-gray-100 truncate">{q.title}</span>
                      <Badge variant={q.isPublished ? 'success' : 'warning'}>{q.isPublished ? 'Published' : 'Draft'}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}