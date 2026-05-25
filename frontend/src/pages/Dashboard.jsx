import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Package, ArrowDown, ArrowUp, DollarSign, Boxes, AlertTriangle, Activity, TrendingUp, Zap, Shield, Clock, BarChart3 } from 'lucide-react';

const formatCurrency = (value) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
}).format(value || 0);

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalSpareParts: 0,
    totalStockIn: 0,
    totalStockOut: 0,
    totalValue: 0,
  });
  const [spareParts, setSpareParts] = useState([]);
  const [stockIns, setStockIns] = useState([]);
  const [stockOuts, setStockOuts] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = () => {
    try {
      // Load from localStorage
      const localParts = localStorage.getItem('spareParts');
      const localStockIns = localStorage.getItem('stockIns');
      const localStockOuts = localStorage.getItem('stockOuts');
      
      let parts = [];
      let stockInRecords = [];
      let stockOutRecords = [];
      
      if (localParts) {
        parts = JSON.parse(localParts);
        setSpareParts(parts);
      }
      
      if (localStockIns) {
        stockInRecords = JSON.parse(localStockIns);
        setStockIns(stockInRecords);
      }
      
      if (localStockOuts) {
        stockOutRecords = JSON.parse(localStockOuts);
        setStockOuts(stockOutRecords);
      }
      
      // Calculate stats
      const totalValue = parts.reduce((sum, part) => sum + ((part.price || 0) * (part.quantity || 0)), 0);
      
      setStats({
        totalSpareParts: parts.length,
        totalStockIn: stockInRecords.length,
        totalStockOut: stockOutRecords.length,
        totalValue,
      });
      
      // Create recent activity
      const stockInActivity = stockInRecords.map(item => ({
        ...item,
        movementType: 'Stock In',
        displayName: item.sparePartName || (item.sparePart?.name) || 'Unknown',
        icon: 'in',
      }));
      
      const stockOutActivity = stockOutRecords.map(item => ({
        ...item,
        movementType: 'Stock Out',
        displayName: item.sparePartName || (item.sparePart?.name) || 'Unknown',
        icon: 'out',
      }));
      
      const allActivity = [...stockInActivity, ...stockOutActivity]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 8);
      
      setRecentActivity(allActivity);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalUnits = spareParts.reduce((sum, part) => sum + (part.quantity || 0), 0);
  const lowStockParts = [...spareParts]
    .filter((part) => part.quantity <= 10)
    .sort((a, b) => a.quantity - b.quantity)
    .slice(0, 6);
  
  const topValueParts = [...spareParts]
    .sort((a, b) => ((b.price || 0) * (b.quantity || 0)) - ((a.price || 0) * (a.quantity || 0)))
    .slice(0, 5);
  
  const stockFlowBalance = stats.totalStockIn - stats.totalStockOut;
  const averagePartValue = stats.totalSpareParts ? stats.totalValue / stats.totalSpareParts : 0;
  const stockTurnoverRate = stats.totalSpareParts ? (stats.totalStockOut / stats.totalSpareParts).toFixed(2) : 0;

  // Navigation handlers
  const handleAddStock = () => {
    navigate('/stock-in');
  };

  const handleViewReports = () => {
    navigate('/reports');
  };

  const handleManageParts = () => {
    navigate('/spare-parts');
  };

  const handleStockOut = () => {
    navigate('/stock-out');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-6 w-6 rounded-full bg-purple-100 animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-purple-50/30">
      <div className="mx-auto max-w-7xl space-y-6 p-6">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-purple-900 bg-clip-text text-transparent">
              Dashboard
            </h1>
            <p className="text-gray-500 mt-1">Your inventory at a glance</p>
          </div>
          <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-gray-100">
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-sm text-gray-600">System Online</span>
          </div>
        </div>

        {/* Hero Stats Card */}
        <Card className="bg-gradient-to-r from-gray-900 via-purple-900 to-gray-900 text-white shadow-xl border-0">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-purple-200 text-sm mb-1">Total Inventory Value</p>
                <p className="text-4xl font-bold">{formatCurrency(stats.totalValue)}</p>
                <p className="text-purple-200 text-xs mt-2">Across {stats.totalSpareParts} items</p>
              </div>
              <div>
                <p className="text-purple-200 text-sm mb-1">Total Units in Stock</p>
                <p className="text-4xl font-bold">{totalUnits}</p>
                <p className="text-purple-200 text-xs mt-2">Physical inventory count</p>
              </div>
              <div>
                <p className="text-purple-200 text-sm mb-1">Stock Flow Balance</p>
                <p className="text-4xl font-bold">{stockFlowBalance}</p>
                <p className="text-purple-200 text-xs mt-2">Stock In vs Stock Out</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-0 shadow-lg bg-white hover:shadow-xl transition-all duration-300 cursor-pointer" onClick={handleManageParts}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Spare Parts</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalSpareParts}</p>
                  <p className="text-xs text-gray-400 mt-2">Catalog items</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-2xl flex items-center justify-center">
                  <Package className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white hover:shadow-xl transition-all duration-300 cursor-pointer" onClick={handleAddStock}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Stock In</p>
                  <p className="text-3xl font-bold text-green-600 mt-1">{stats.totalStockIn}</p>
                  <p className="text-xs text-gray-400 mt-2">Total additions</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-2xl flex items-center justify-center">
                  <ArrowDown className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white hover:shadow-xl transition-all duration-300 cursor-pointer" onClick={handleStockOut}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Stock Out</p>
                  <p className="text-3xl font-bold text-orange-600 mt-1">{stats.totalStockOut}</p>
                  <p className="text-xs text-gray-400 mt-2">Total removals</p>
                </div>
                <div className="h-12 w-12 bg-orange-100 rounded-2xl flex items-center justify-center">
                  <ArrowUp className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Avg Part Value</p>
                  <p className="text-3xl font-bold text-purple-600 mt-1">{formatCurrency(averagePartValue)}</p>
                  <p className="text-xs text-gray-400 mt-2">Per item average</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-2xl flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          
          {/* Recent Activity - Takes 2 columns */}
          <Card className="lg:col-span-2 border-0 shadow-lg bg-white">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-purple-600" />
                <CardTitle className="text-gray-900">Recent Activity</CardTitle>
              </div>
              <CardDescription>Latest stock movements across the system</CardDescription>
            </CardHeader>
            <CardContent>
              {recentActivity.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No activity yet</p>
                  <p className="text-sm text-gray-400 mt-1">Start by adding stock movements</p>
                  <button 
                    onClick={handleAddStock}
                    className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Add Stock Now
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentActivity.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                          item.movementType === 'Stock In' ? 'bg-green-100' : 'bg-orange-100'
                        }`}>
                          {item.movementType === 'Stock In' ? (
                            <ArrowDown className="h-5 w-5 text-green-600" />
                          ) : (
                            <ArrowUp className="h-5 w-5 text-orange-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{item.displayName}</p>
                          <p className="text-sm text-gray-500">{item.movementType}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">Qty: {item.quantity}</p>
                        <p className="text-xs text-gray-400">{new Date(item.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Low Stock Alert */}
          <Card className="border-0 shadow-lg bg-white">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                <CardTitle className="text-gray-900">Low Stock Alert</CardTitle>
              </div>
              <CardDescription>Items running low on quantity</CardDescription>
            </CardHeader>
            <CardContent>
              {lowStockParts.length === 0 ? (
                <div className="text-center py-12">
                  <Shield className="h-12 w-12 text-green-300 mx-auto mb-3" />
                  <p className="text-gray-500">All stock levels are healthy</p>
                  <p className="text-sm text-gray-400 mt-1">No low stock items</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {lowStockParts.map((part) => (
                    <div key={part._id} className="p-4 rounded-xl bg-red-50 border border-red-100">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold text-gray-900">{part.name}</p>
                          <p className="text-xs text-gray-500 mt-1">{part.supplier || 'No supplier'}</p>
                        </div>
                        <span className="text-lg font-bold text-red-600">{part.quantity} left</span>
                      </div>
                      <div className="w-full bg-red-200 rounded-full h-2">
                        <div className="bg-red-600 h-2 rounded-full" style={{ width: `${Math.min((part.quantity / 20) * 100, 100)}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          
          {/* Top Value Parts */}
          <Card className="border-0 shadow-lg bg-white">
            <CardHeader>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-purple-600" />
                <CardTitle className="text-gray-900">Highest Value Parts</CardTitle>
              </div>
              <CardDescription>Most valuable items in inventory</CardDescription>
            </CardHeader>
            <CardContent>
              {topValueParts.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No parts available</p>
                  <button 
                    onClick={handleManageParts}
                    className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Add Parts
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {topValueParts.map((part, idx) => {
                    const value = (part.price || 0) * (part.quantity || 0);
                    const percentage = (value / stats.totalValue) * 100;
                    return (
                      <div key={part._id} className="p-4 rounded-xl bg-gray-50">
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <p className="font-semibold text-gray-900">{part.name}</p>
                            <p className="text-sm text-gray-500">{part.quantity} units @ {formatCurrency(part.price)}</p>
                          </div>
                          <p className="font-bold text-purple-600">{formatCurrency(value)}</p>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${percentage}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions - NOW WORKING */}
          <Card className="border-0 shadow-lg bg-white">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-purple-600" />
                <CardTitle className="text-gray-900">Quick Actions</CardTitle>
              </div>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={handleAddStock}
                    className="p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-xl text-left hover:shadow-md transition-all duration-300"
                  >
                    <ArrowDown className="h-6 w-6 text-green-600 mb-2" />
                    <p className="font-semibold text-gray-900">Add Stock</p>
                    <p className="text-xs text-gray-500">Increase inventory</p>
                  </button>
                  
                  <button 
                    onClick={handleStockOut}
                    className="p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl text-left hover:shadow-md transition-all duration-300"
                  >
                    <ArrowUp className="h-6 w-6 text-orange-600 mb-2" />
                    <p className="font-semibold text-gray-900">Remove Stock</p>
                    <p className="text-xs text-gray-500">Decrease inventory</p>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={handleManageParts}
                    className="p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl text-left hover:shadow-md transition-all duration-300"
                  >
                    <Package className="h-6 w-6 text-purple-600 mb-2" />
                    <p className="font-semibold text-gray-900">Manage Parts</p>
                    <p className="text-xs text-gray-500">Add or edit items</p>
                  </button>
                  
                  <button 
                    onClick={handleViewReports}
                    className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl text-left hover:shadow-md transition-all duration-300"
                  >
                    <BarChart3 className="h-6 w-6 text-blue-600 mb-2" />
                    <p className="font-semibold text-gray-900">View Reports</p>
                    <p className="text-xs text-gray-500">Analytics & insights</p>
                  </button>
                </div>

                {/* Performance Metrics */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100 mt-2">
                  <p className="text-sm text-gray-600 mb-2">Performance Metrics</p>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Stock Turnover Rate</span>
                      <span className="font-semibold text-purple-600">{stockTurnoverRate}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Active Parts</span>
                      <span className="font-semibold text-green-600">{spareParts.filter(p => p.quantity > 0).length}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Inactive Parts</span>
                      <span className="font-semibold text-orange-600">{spareParts.filter(p => p.quantity === 0).length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer Note */}
        <div className="text-center pt-6">
          <p className="text-xs text-gray-400">
            Last updated: {new Date().toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;