// client/src/pages/Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { propertiesAPI } from '../services/api';
import { Building2, Home, DollarSign, TrendingUp, Plus, MapPin, Bed, Bath } from 'lucide-react';
import PropertyForm from '../components/PropertyForm';

interface Stats {
  total_properties: string;
  occupied: string;
  available: string;
  maintenance: string;
  total_potential_rent: string;
  current_rent_income: string;
}

interface Property {
  id: string;
  title: string;
  property_type: string;
  address_line1: string;
  city: string;
  state: string;
  bedrooms: number;
  bathrooms: number;
  monthly_rent: number;
  status: string;
  images?: string[];
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPropertyForm, setShowPropertyForm] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, propertiesRes] = await Promise.all([
        propertiesAPI.getStats(),
        propertiesAPI.getMyProperties(),
      ]);
      setStats(statsRes.data.data.stats);
      setProperties(propertiesRes.data.data.properties);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome back! Here's your property overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Properties</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.total_properties || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-primary-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Occupied</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.occupied || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Home className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Monthly Income</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                ${parseFloat(stats?.current_rent_income || '0').toLocaleString()}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Potential Rent</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                ${parseFloat(stats?.total_potential_rent || '0').toLocaleString()}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Properties Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">My Properties</h2>
            <p className="text-sm text-gray-600 mt-1">Manage and track your real estate portfolio</p>
          </div>
          <button 
            onClick={() => setShowPropertyForm(true)}
            className="btn btn-primary flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Property</span>
          </button>
        </div>

        {properties.length === 0 ? (
          <div className="text-center py-12">
            <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No properties yet. Add your first property!</p>
            <button 
              onClick={() => setShowPropertyForm(true)}
              className="btn btn-primary"
            >
              Add Your First Property
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((property) => (
              <div 
                key={property.id} 
                className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow bg-white"
              >
                <div className="h-48 bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center relative">
                  <Building2 className="w-16 h-16 text-white opacity-50" />
                  <span className={`absolute top-3 right-3 badge ${
                    property.status === 'available' ? 'badge-success' :
                    property.status === 'occupied' ? 'badge-info' :
                    'badge-warning'
                  }`}>
                    {property.status}
                  </span>
                </div>
                <div className="p-4">
                  <div className="mb-3">
                    <h3 className="font-semibold text-gray-900 text-lg mb-1 line-clamp-1">
                      {property.title}
                    </h3>
                    <div className="flex items-center text-sm text-gray-500 mb-2">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span className="line-clamp-1">{property.city}, {property.state}</span>
                    </div>
                    <p className="text-xs text-gray-500 capitalize">
                      {property.property_type.replace('_', ' ')}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <Bed className="w-4 h-4" />
                        <span>{property.bedrooms}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Bath className="w-4 h-4" />
                        <span>{property.bathrooms}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">Monthly Rent</p>
                      <p className="text-lg font-bold text-primary-600">
                        ${property.monthly_rent?.toLocaleString() || 0}
                      </p>
                    </div>
                    <button className="btn btn-secondary text-sm py-2 px-4">
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Property Form Modal */}
      {showPropertyForm && (
        <PropertyForm
          onClose={() => setShowPropertyForm(false)}
          onSuccess={loadData}
        />
      )}
    </div>
  );
};

export default Dashboard;