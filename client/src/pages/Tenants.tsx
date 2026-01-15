// client/src/pages/Tenants.tsx
import React, { useEffect, useState } from 'react';
import { tenantsAPI } from '../services/api';
import { Users, Plus, Mail, Phone, CheckCircle, XCircle, Clock, Search } from 'lucide-react';

interface Tenant {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  property_title: string;
  background_check_status: string;
  employment_status: string;
  monthly_income: number;
  credit_score: number;
  move_in_date: string;
}

const Tenants: React.FC = () => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadTenants();
  }, []);

  const loadTenants = async () => {
    try {
      const response = await tenantsAPI.getAll();
      setTenants(response.data.data.tenants);
    } catch (error) {
      console.error('Error loading tenants:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      approved: { color: 'badge-success', icon: CheckCircle },
      pending: { color: 'badge-warning', icon: Clock },
      rejected: { color: 'badge-danger', icon: XCircle },
    };
    const badge = badges[status as keyof typeof badges] || badges.pending;
    const Icon = badge.icon;
    return (
      <span className={`badge ${badge.color} flex items-center space-x-1`}>
        <Icon className="w-3 h-3" />
        <span className="capitalize">{status}</span>
      </span>
    );
  };

  const filteredTenants = tenants.filter(tenant =>
    `${tenant.first_name} ${tenant.last_name} ${tenant.email}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Tenants</h1>
            <p className="text-gray-600 mt-1">Manage your tenant relationships</p>
          </div>
          <button className="btn btn-primary flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>Add Tenant</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Tenants</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{tenants.length}</p>
              </div>
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-primary-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Approved</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {tenants.filter(t => t.background_check_status === 'approved').length}
                </p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">
                  {tenants.filter(t => t.background_check_status === 'pending').length}
                </p>
              </div>
              <Clock className="w-12 h-12 text-yellow-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Credit Score</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {Math.round(tenants.reduce((sum, t) => sum + (t.credit_score || 0), 0) / tenants.length) || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-2xl">📊</span>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="card mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
              placeholder="Search tenants by name or email..."
            />
          </div>
        </div>

        {/* Tenants List */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-6">All Tenants</h2>
          
          {filteredTenants.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No tenants found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Tenant</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Contact</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Property</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Employment</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Credit Score</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Move-in Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTenants.map((tenant) => (
                    <tr key={tenant.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {tenant.first_name} {tenant.last_name}
                          </p>
                          <p className="text-sm text-gray-500">{tenant.email}</p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-col space-y-1">
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <Mail className="w-4 h-4" />
                            <span>{tenant.email}</span>
                          </div>
                          {tenant.phone && (
                            <div className="flex items-center space-x-2 text-sm text-gray-600">
                              <Phone className="w-4 h-4" />
                              <span>{tenant.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm text-gray-900">{tenant.property_title || 'Not assigned'}</span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm">
                          <p className="text-gray-900 capitalize">{tenant.employment_status || 'N/A'}</p>
                          <p className="text-gray-500">
                            ${tenant.monthly_income?.toLocaleString() || 0}/mo
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`font-semibold ${
                          (tenant.credit_score || 0) >= 700 ? 'text-green-600' :
                          (tenant.credit_score || 0) >= 600 ? 'text-yellow-600' :
                          'text-red-600'
                        }`}>
                          {tenant.credit_score || 'N/A'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {getStatusBadge(tenant.background_check_status)}
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm text-gray-600">
                          {tenant.move_in_date ? new Date(tenant.move_in_date).toLocaleDateString() : 'N/A'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Tenants;