// client/src/pages/Payments.tsx
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { DollarSign,  CheckCircle, Clock, XCircle, TrendingUp, AlertCircle } from 'lucide-react';

interface Payment {
  id: string;
  property_title: string;
  tenant_first_name: string;
  tenant_last_name: string;
  amount: number;
  payment_type: string;
  status: string;
  due_date: string;
  paid_at: string;
  payment_method: string;
}

interface PaymentStats {
  total_payments: string;
  completed_payments: string;
  pending_payments: string;
  failed_payments: string;
  total_collected: string;
  total_pending: string;
  total_overdue: string;
}

const Payments: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const headers = { Authorization: `Bearer ${token}` };

      const [paymentsRes, statsRes] = await Promise.all([
        axios.get('http://localhost:3000/api/v1/payments', { headers }),
        axios.get('http://localhost:3000/api/v1/payments/stats', { headers }),
      ]);

      setPayments(paymentsRes.data.data.payments);
      setStats(statsRes.data.data.stats);
    } catch (error) {
      console.error('Error loading payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      completed: { color: 'badge-success', icon: CheckCircle, text: 'Paid' },
      pending: { color: 'badge-warning', icon: Clock, text: 'Pending' },
      failed: { color: 'badge-danger', icon: XCircle, text: 'Failed' },
      refunded: { color: 'badge-info', icon: AlertCircle, text: 'Refunded' },
    };
    const badge = badges[status as keyof typeof badges] || badges.pending;
    const Icon = badge.icon;
    return (
      <span className={`badge ${badge.color} flex items-center space-x-1`}>
        <Icon className="w-3 h-3" />
        <span>{badge.text}</span>
      </span>
    );
  };

  const isOverdue = (dueDate: string, status: string) => {
    return status === 'pending' && new Date(dueDate) < new Date();
  };

  const filteredPayments = payments.filter(payment => {
    if (filter === 'all') return true;
    if (filter === 'overdue') return isOverdue(payment.due_date, payment.status);
    return payment.status === filter;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
        <p className="text-gray-600 mt-1">Track and manage all property payments</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Collected</p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                ${parseFloat(stats?.total_collected || '0').toLocaleString()}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">
                ${parseFloat(stats?.total_pending || '0').toLocaleString()}
              </p>
            </div>
            <Clock className="w-12 h-12 text-yellow-600" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Overdue</p>
              <p className="text-3xl font-bold text-red-600 mt-2">
                ${parseFloat(stats?.total_overdue || '0').toLocaleString()}
              </p>
            </div>
            <AlertCircle className="w-12 h-12 text-red-600" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.completed_payments || 0}
              </p>
            </div>
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="card mb-6">
        <div className="flex space-x-4 overflow-x-auto">
          {['all', 'pending', 'completed', 'overdue', 'failed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium transition-all capitalize whitespace-nowrap ${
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

      {/* Payments Table */}
      <div className="card">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Payment History</h2>
        
        {filteredPayments.length === 0 ? (
          <div className="text-center py-12">
            <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No payments found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Property</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Tenant</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Amount</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Type</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Due Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Paid Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((payment) => {
                  const overdue = isOverdue(payment.due_date, payment.status);
                  return (
                    <tr 
                      key={payment.id} 
                      className={`border-b border-gray-100 hover:bg-gray-50 ${overdue ? 'bg-red-50' : ''}`}
                    >
                      <td className="py-4 px-4">
                        <p className="font-medium text-gray-900">{payment.property_title}</p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-gray-900">
                          {payment.tenant_first_name} {payment.tenant_last_name}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-semibold text-gray-900">
                          ${payment.amount.toLocaleString()}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm capitalize text-gray-600">
                          {payment.payment_type.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <p className={`text-sm ${overdue ? 'text-red-600 font-semibold' : 'text-gray-600'}`}>
                          {new Date(payment.due_date).toLocaleDateString()}
                          {overdue && (
                            <span className="block text-xs text-red-600">Overdue!</span>
                          )}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        {getStatusBadge(payment.status)}
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm text-gray-600">
                          {payment.paid_at 
                            ? new Date(payment.paid_at).toLocaleDateString()
                            : '-'}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Payments;