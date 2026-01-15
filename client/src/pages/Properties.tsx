// client/src/pages/Properties.tsx
import React, { useEffect, useState } from 'react';
import { propertiesAPI } from '../services/api';
import { Building2, Plus, Search, MapPin, Bed, Bath,  Edit, Trash2, Eye } from 'lucide-react';
import PropertyForm from '../components/PropertyForm';
import { useToast } from '../components/Toast';

interface Property {
  id: string;
  title: string;
  description: string;
  property_type: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip_code: string;
  bedrooms: number;
  bathrooms: number;
  square_feet: number;
  monthly_rent: number;
  status: string;
  amenities: string[];
}

const Properties: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const { showToast } = useToast();

  useEffect(() => {
    loadProperties();
  }, []);

  const loadProperties = async () => {
    try {
      const response = await propertiesAPI.getMyProperties();
      setProperties(response.data.data.properties);
    } catch (error) {
      showToast('error', 'Failed to load properties');
      console.error('Error loading properties:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this property?')) return;

    try {
      await propertiesAPI.delete(id);
      showToast('success', 'Property deleted successfully');
      loadProperties();
    } catch (error) {
      showToast('error', 'Failed to delete property');
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await propertiesAPI.updateStatus(id, newStatus);
      showToast('success', 'Property status updated');
      loadProperties();
    } catch (error) {
      showToast('error', 'Failed to update status');
    }
  };

  const filteredProperties = properties.filter(property => {
    const matchesSearch = property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         property.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         property.address_line1.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || property.status === filterStatus;
    const matchesType = filterType === 'all' || property.property_type === filterType;
    return matchesSearch && matchesStatus && matchesType;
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Properties</h1>
          <p className="text-gray-600 mt-1">Manage your real estate portfolio</p>
        </div>
        <button 
          onClick={() => setShowForm(true)}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Property</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
              placeholder="Search properties..."
            />
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Maintenance</option>
            <option value="unavailable">Unavailable</option>
          </select>

          {/* Type Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="input"
          >
            <option value="all">All Types</option>
            <option value="apartment">Apartment</option>
            <option value="house">House</option>
            <option value="condo">Condo</option>
            <option value="townhouse">Townhouse</option>
            <option value="commercial">Commercial</option>
          </select>
        </div>
      </div>

      {/* Properties Grid */}
      {filteredProperties.length === 0 ? (
        <div className="card text-center py-12">
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">
            {searchTerm || filterStatus !== 'all' || filterType !== 'all' 
              ? 'No properties match your filters' 
              : 'No properties yet. Add your first property!'}
          </p>
          {properties.length === 0 && (
            <button 
              onClick={() => setShowForm(true)}
              className="btn btn-primary"
            >
              Add Your First Property
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((property) => (
            <div key={property.id} className="card hover:shadow-lg transition-all">
              {/* Image Placeholder */}
              <div className="h-48 bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg mb-4 flex items-center justify-center relative">
                <Building2 className="w-16 h-16 text-white opacity-50" />
                <span className={`absolute top-3 right-3 badge ${
                  property.status === 'available' ? 'badge-success' :
                  property.status === 'occupied' ? 'badge-info' :
                  'badge-warning'
                }`}>
                  {property.status}
                </span>
              </div>

              {/* Property Info */}
              <div className="space-y-3">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 mb-1 line-clamp-1">
                    {property.title}
                  </h3>
                  <div className="flex items-center text-sm text-gray-500">
                    <MapPin className="w-4 h-4 mr-1" />
                    <span className="line-clamp-1">
                      {property.address_line1}, {property.city}, {property.state}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 capitalize">
                    {property.property_type.replace('_', ' ')}
                  </p>
                </div>

                {/* Stats */}
                <div className="flex items-center justify-between text-sm text-gray-600 py-3 border-y border-gray-200">
                  <div className="flex items-center space-x-1">
                    <Bed className="w-4 h-4" />
                    <span>{property.bedrooms} bed</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Bath className="w-4 h-4" />
                    <span>{property.bathrooms} bath</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-xs">{property.square_feet} sqft</span>
                  </div>
                </div>

                {/* Price & Actions */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">Monthly Rent</p>
                    <p className="text-xl font-bold text-primary-600">
                      ${property.monthly_rent?.toLocaleString() || 0}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center space-x-2 pt-3">
                  <button className="btn btn-secondary flex-1 text-sm py-2 flex items-center justify-center space-x-1">
                    <Eye className="w-4 h-4" />
                    <span>View</span>
                  </button>
                  <button className="btn btn-secondary text-sm py-2 px-3">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDelete(property.id)}
                    className="btn btn-danger text-sm py-2 px-3"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Status Dropdown */}
                <select
                  value={property.status}
                  onChange={(e) => handleStatusChange(property.id, e.target.value)}
                  className="input text-sm"
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Property Form Modal */}
      {showForm && (
        <PropertyForm
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            loadProperties();
            setShowForm(false);
            showToast('success', 'Property created successfully!');
          }}
        />
      )}
    </div>
  );
};

export default Properties;