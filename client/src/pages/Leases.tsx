// client/src/pages/Leases.tsx
import React, { useEffect, useState } from 'react';
import { leasesAPI } from '../services/api';
import { FileText, Plus, Calendar, DollarSign, TrendingUp } from 'lucide-react';

interface Lease {
  id: string;
  property_title: string;
  tenant_first_name: string;
  tenant_last_name: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  security_deposit: number;
  status: string;
  auto_renew: boolean;
  signed_at: string;
}

const Leases: React.FC = () => {
  const [leases, setLeases] = useState<Lease[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadLeases();
  }, []);

  const loadLeases = async () => {
    try {
      const response = await leasesAPI.getAll();
      setLeases(response.data.data.leases);
    } catch (error) {
      console.error('Error loading leases:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      active: 'badge-success',
      draft: 'badge-warning',
      expired: 'badge-danger',
      terminated: 'badge-info',
    };
    return <span className={`badge ${colors[status as keyof typeof colors] || 'badge-info'}`}>{status}</span>;
  };

  const getDaysUntilExpiry = (endDate: string) => {
    const days = Math.ceil((new Date(endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const filteredLeases = leases.filter(lease => {
    if (filter === 'all') return true;
    return lease.status === filter;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const activeLeases = leases.filter(l => l.status === 'active').length;
  const totalRent = leases.filter(l => l.status === 'active').reduce((sum, l) => sum + l.monthly_rent, 0);
  const expiringLeases = leases.filter(l => {
    const days = getDaysUntilExpiry(l.end_date);
    return days > 0 && days <= 30 && l.status === 'active';
  }).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Lease Agreements</h1>
            <p className="text-gray-600 mt-1">Manage your property leases</p>
          </div>
          <button className="btn btn-primary flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>Create Lease</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Leases</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{leases.length}</p>
              </div>
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-primary-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Leases</p>
                <p className="text-3xl font-bold text-green-600 mt-2">{activeLeases}</p>
              </div>
              <TrendingUp className="w-12 h-12 text-green-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Monthly Income</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">${totalRent.toLocaleString()}</p>
              </div>
              <DollarSign className="w-12 h-12 text-blue-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">{expiringLeases}</p>
              </div>
              <Calendar className="w-12 h-12 text-yellow-600" />
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="card mb-6">
          <div className="flex space-x-4">
            {['all', 'active', 'draft', 'expired'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg font-medium transition-all capitalize ${
                  filter === status
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Leases Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLeases.length === 0 ? (
            <div className="col-span-full text-center py-12 card">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No leases found</p>
            </div>
          ) : (
            filteredLeases.map((lease) => {
              const daysLeft = getDaysUntilExpiry(lease.end_date);
              return (
                <div key={lease.id} className="card hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-lg mb-1">
                        {lease.property_title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {lease.tenant_first_name} {lease.tenant_last_name}
                      </p>
                    </div>
                    {getStatusBadge(lease.status)}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Monthly Rent</span>
                      <span className="font-semibold text-primary-600">
                        ${lease.monthly_rent.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Security Deposit</span>
                      <span className="font-semibold text-gray-900">
                        ${lease.security_deposit.toLocaleString()}
                      </span>
                    </div>

                    <div className="border-t border-gray-200 pt-3">
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-gray-600">Start Date</span>
                        <span className="text-gray-900">
                          {new Date(lease.start_date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">End Date</span>
                        <span className="text-gray-900">
                          {new Date(lease.end_date).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {lease.status === 'active' && daysLeft <= 30 && daysLeft > 0 && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                        <p className="text-xs text-yellow-800">
                          ⚠️ Expires in {daysLeft} days
                        </p>
                      </div>
                    )}

                    {lease.auto_renew && (
                      <div className="flex items-center space-x-2 text-xs text-gray-600">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        <span>Auto-renew enabled</span>
                      </div>
                    )}

                    <div className="flex items-center space-x-2 pt-3 border-t border-gray-200">
                      <button className="btn btn-primary flex-1 text-sm py-2">View Details</button>
                      <button className="btn btn-secondary text-sm py-2 px-4">Edit</button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default Leases;