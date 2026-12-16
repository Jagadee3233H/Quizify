import { useEffect, useState } from 'react';
import { Search, Filter, ChevronDown, User, Shield, UserCheck, UserX, MoreVertical, Trash2, Edit } from 'lucide-react';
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
import { getTimeAgo } from '../../utils/helpers';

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
      toast.error('Failed to delete user');
    }
  };

  const toggleUserStatus = async (user) => {
    try {
      await adminApi.updateUser(user._id, { isActive: !user.isActive });
      toast.success(`User ${!user.isActive ? 'activated' : 'deactivated'}`);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user status');
    }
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
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900">User Management</h1>
        <p className="text-gray-600 mt-1">Manage all platform users</p>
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
                        <p className="font-medium text-gray-900">{user.name}</p>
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
                      <div className="flex items-center justify-center gap-2">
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
        <p className="text-gray-600 mb-6">Are you sure you want to delete this user? This action cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeletingUserId(null); }}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteUser}>
            Delete User
          </Button>
        </div>
      </Modal>
    </div>
  );
}