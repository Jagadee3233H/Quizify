import { useEffect, useState } from 'react';
import { Plus, Search, Filter, ChevronDown, Edit, Trash2, UserPlus, MoreVertical, Shield, UserCheck, UserX } from 'lucide-react';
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
import Loader from '../../components/ui/Loader';
import { getTimeAgo, formatDisplayName } from '../../utils/helpers';

export default function HostManagement() {
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    isActive: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingHost, setEditingHost] = useState(null);
  const [deletingHostId, setDeletingHostId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '' });
  const [editForm, setEditForm] = useState({ name: '', email: '', isActive: true, password: '' });

  useEffect(() => {
    fetchHosts();
  }, [pagination.page, filters]);

  const fetchHosts = async () => {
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

      const response = await adminApi.getHosts(params);
      setHosts(response.data.data.docs);
      setPagination({
        page: response.data.data.page,
        limit: response.data.data.limit,
        totalPages: response.data.data.totalPages,
        totalDocs: response.data.data.totalDocs,
      });
    } catch (error) {
      toast.error('Failed to load hosts');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleCreateHost = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await adminApi.createHost(createForm);
      toast.success('Host account created successfully!');
      setCreateModalOpen(false);
      setCreateForm({ name: '', email: '', password: '' });
      fetchHosts();
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Failed to create host');
    } finally {
      setCreating(false);
    }
  };

  const handleEditHost = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const payload = {
        name: editForm.name,
        email: editForm.email,
        isActive: editForm.isActive,
      };
      if (editForm.password?.trim()) {
        payload.password = editForm.password.trim();
      }
      await adminApi.updateHost(editingHost._id, payload);
      toast.success('Host updated successfully!');
      setEditModalOpen(false);
      fetchHosts();
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Failed to update host');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteHost = async () => {
    try {
      await adminApi.deleteHost(deletingHostId);
      toast.success('Host deleted successfully');
      setDeleteModalOpen(false);
      setDeletingHostId(null);
      fetchHosts();
    } catch (error) {
      toast.error('Failed to delete host');
    }
  };

  const openEditModal = (host) => {
    setEditingHost(host);
    setEditForm({
      name: host.name,
      email: host.email,
      isActive: host.isActive,
      password: '',
    });
    setEditModalOpen(true);
  };

  const openDeleteModal = (id) => {
    setDeletingHostId(id);
    setDeleteModalOpen(true);
  };

  const toggleHostStatus = async (host) => {
    try {
      await adminApi.updateHost(host._id, { isActive: !host.isActive });
      toast.success(`Host ${!host.isActive ? 'activated' : 'deactivated'}`);
      fetchHosts();
    } catch (error) {
      toast.error('Failed to update host status');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">Host Management</h1>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateModalOpen(true)}>
            Add Host
          </Button>
        </div>
        <Card>
          <Table>
            <Table.Body emptyMessage="Loading..." emptyColSpan={6} />
          </Table>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Host Management</h1>
          <p className="text-gray-600 mt-1">Manage quiz creator accounts</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateModalOpen(true)}>
          Add Host
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search hosts..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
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

      {/* Hosts Table */}
      <Card>
        {hosts.length === 0 ? (
          <div className="empty-state py-12">
            <UserPlus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No hosts found</h3>
            <p className="empty-state-description">Create your first host account to get started</p>
            <Button onClick={() => setCreateModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
              Add Host
            </Button>
          </div>
        ) : (
          <>
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Host</Table.HeaderCell>
                  <Table.HeaderCell>Email</Table.HeaderCell>
                  <Table.HeaderCell>Quizzes</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell>Joined</Table.HeaderCell>
                  <Table.HeaderCell>Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {hosts.map((host) => (
                  <Table.Row key={host._id}>
                    <Table.Cell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-secondary-100 text-secondary-600 flex items-center justify-center font-medium">
                          {host.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <p className="font-medium text-gray-900">{formatDisplayName(host.name)}</p>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <p className="text-gray-600">{host.email}</p>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="font-medium text-gray-900">{host.quizCount || 0}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge variant={host.isActive ? 'success' : 'error'}>
                        {host.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-gray-600">{getTimeAgo(host.createdAt)}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex items-center justify-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => openEditModal(host)} leftIcon={<Edit className="w-4 h-4" />}>
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleHostStatus(host)}
                          leftIcon={host.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          className={host.isActive ? 'text-warning-600 hover:text-warning-700' : 'text-success-600 hover:text-success-700'}
                        >
                          {host.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openDeleteModal(host._id)} leftIcon={<Trash2 className="w-4 h-4" />} className="text-error-600 hover:text-error-700">
                          Delete
                        </Button>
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

      {/* Create Host Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create Host Account"
        size="md"
      >
        <form onSubmit={handleCreateHost} className="space-y-5">
          <Input
            label="Full Name"
            placeholder="John Doe"
            value={createForm.name}
            onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            placeholder="john@example.com"
            value={createForm.email}
            onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
            required
          />
          <Input
            label="Password"
            type="password"
            placeholder="Enter password"
            value={createForm.password}
            onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
            required
            hint="Minimum 8 characters with uppercase, lowercase, number, and special character"
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button variant="outline" type="button" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating} leftIcon={creating ? <Loader className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}>
              Create Host
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Host Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => { setEditModalOpen(false); setEditingHost(null); }}
        title="Edit Host"
        size="md"
      >
        <form onSubmit={handleEditHost} className="space-y-5">
          <Input
            label="Full Name"
            placeholder="John Doe"
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            placeholder="john@example.com"
            value={editForm.email}
            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            required
          />
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isActive"
              checked={editForm.isActive}
              onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700">Active</label>
          </div>
          <Input
            label="New Password (leave blank to keep current)"
            type="password"
            placeholder="Enter new password"
            value={editForm.password}
            onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
            hint="Minimum 8 characters with uppercase, lowercase, number, and special character"
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button variant="outline" type="button" onClick={() => { setEditModalOpen(false); setEditingHost(null); }}>
              Cancel
            </Button>
            <Button type="submit" loading={updating} leftIcon={updating ? <Loader className="w-4 h-4" /> : <Shield className="w-4 h-4" />}>
              Update Host
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Host Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setDeletingHostId(null); }}
        title="Delete Host"
        size="sm"
      >
        <p className="text-gray-600 mb-6">Are you sure you want to delete this host? This action cannot be undone and will also delete all quizzes, questions, attempts, and live sessions associated with this host.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeletingHostId(null); }}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteHost}>
            Delete Host
          </Button>
        </div>
      </Modal>
    </div>
  );
}

