import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, Edit, Trash2, AlertCircle, Database, Package } from 'lucide-react';

const SpareParts = () => {
  const [spareParts, setSpareParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [useLocalStorage, setUseLocalStorage] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    supplier: '',
  });

  useEffect(() => {
    loadSpareParts();
  }, []);

  const loadSpareParts = async () => {
    setLoading(true);
    setError(null);
    
    // Try to load from localStorage first
    const localData = localStorage.getItem('spareParts');
    if (localData) {
      try {
        const parsedData = JSON.parse(localData);
        setSpareParts(parsedData);
        setUseLocalStorage(true);
        setLoading(false);
        return;
      } catch (err) {
        console.error('Error parsing localStorage data:', err);
      }
    }
    
    // Try to fetch from API
    try {
      const response = await fetch('http://localhost:5000/api/spare-parts', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setSpareParts(data);
        localStorage.setItem('spareParts', JSON.stringify(data));
        setUseLocalStorage(false);
      } else {
        throw new Error('API request failed');
      }
    } catch (err) {
      console.error('Error fetching from API:', err);
      if (spareParts.length === 0) {
        loadDemoData();
      }
      setUseLocalStorage(true);
      setError('Backend server not reachable. Using local storage mode.');
    } finally {
      setLoading(false);
    }
  };

  const loadDemoData = () => {
    const demoData = [
      {
        _id: '1',
        name: 'Brake Pad',
        description: 'Front brake pads for sedan',
        price: 45.99,
        quantity: 0,
        supplier: 'AutoParts Co.',
        createdAt: new Date().toISOString(),
      },
      {
        _id: '2',
        name: 'Oil Filter',
        description: 'Engine oil filter',
        price: 12.99,
        quantity: 0,
        supplier: 'FilterMaster',
        createdAt: new Date().toISOString(),
      },
      {
        _id: '3',
        name: 'Spark Plug',
        description: 'Iridium spark plugs',
        price: 8.99,
        quantity: 0,
        supplier: 'SparkTech',
        createdAt: new Date().toISOString(),
      },
      {
        _id: '4',
        name: 'Air Filter',
        description: 'Engine air filter',
        price: 24.99,
        quantity: 0,
        supplier: 'FilterMaster',
        createdAt: new Date().toISOString(),
      },
    ];
    setSpareParts(demoData);
    localStorage.setItem('spareParts', JSON.stringify(demoData));
  };

  const saveToLocalStorage = (parts) => {
    localStorage.setItem('spareParts', JSON.stringify(parts));
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      supplier: '',
    });
    setEditingPart(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const partData = {
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      supplier: formData.supplier,
      quantity: 0, // Always start with 0 quantity
    };

    try {
      if (editingPart) {
        // Update existing part (only basic info, not quantity)
        const updatedParts = spareParts.map(part =>
          part._id === editingPart._id ? { ...part, ...partData, quantity: part.quantity } : part
        );
        setSpareParts(updatedParts);
        saveToLocalStorage(updatedParts);
      } else {
        // Create new part
        const newPart = {
          _id: Date.now().toString(),
          ...partData,
          createdAt: new Date().toISOString(),
        };
        setSpareParts([newPart, ...spareParts]);
        saveToLocalStorage([newPart, ...spareParts]);
      }
      
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error saving spare part:', error);
      setError('Failed to save spare part.');
    }
  };

  const handleEdit = (part) => {
    setEditingPart(part);
    setFormData({
      name: part.name,
      description: part.description || '',
      price: part.price.toString(),
      supplier: part.supplier || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this spare part? This will also delete all stock records.')) {
      const updatedParts = spareParts.filter(part => part._id !== id);
      setSpareParts(updatedParts);
      saveToLocalStorage(updatedParts);
      
      // Also delete related stock records
      const stockIns = JSON.parse(localStorage.getItem('stockIns') || '[]');
      const updatedStockIns = stockIns.filter(si => si.sparePart !== id);
      localStorage.setItem('stockIns', JSON.stringify(updatedStockIns));
    }
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const retryConnection = () => {
    loadSpareParts();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Status Banner */}
      {useLocalStorage && (
        <div className="mb-4 rounded-lg bg-yellow-50 border border-yellow-200 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-yellow-800">
            <Database className="h-4 w-4" />
            <span className="text-sm">Working in offline mode. Data is saved locally.</span>
          </div>
          <Button variant="outline" size="sm" onClick={retryConnection}>
            Try Connect
          </Button>
        </div>
      )}
      
      {error && !useLocalStorage && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-red-800">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={retryConnection}>
            Retry
          </Button>
        </div>
      )}

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Spare Parts</h1>
          <p className="text-gray-600">Manage your spare parts catalog</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Add Spare Part
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{editingPart ? 'Edit Spare Part' : 'Add New Spare Part'}</DialogTitle>
              <DialogDescription>
                {editingPart ? 'Update the spare part details.' : 'Add a new spare part to catalog. Stock will be added through Stock In.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name *
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="col-span-3"
                    required
                    placeholder="Enter part name"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="description" className="text-right">
                    Description
                  </Label>
                  <Input
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    className="col-span-3"
                    placeholder="Enter description"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="price" className="text-right">
                    Price *
                  </Label>
                  <Input
                    id="price"
                    name="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={handleInputChange}
                    className="col-span-3"
                    required
                    placeholder="0.00"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="supplier" className="text-right">
                    Supplier
                  </Label>
                  <Input
                    id="supplier"
                    name="supplier"
                    value={formData.supplier}
                    onChange={handleInputChange}
                    className="col-span-3"
                    placeholder="Enter supplier name"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editingPart ? 'Update' : 'Create'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Spare Parts Catalog</CardTitle>
          <CardDescription>
            {spareParts.length} spare part(s) in catalog
          </CardDescription>
        </CardHeader>
        <CardContent>
          {spareParts.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-muted-foreground mb-4">
                No spare parts found.
              </div>
              <Button onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Spare Part
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {spareParts.map((part) => (
                    <TableRow key={part._id}>
                      <TableCell className="font-medium">{part.name}</TableCell>
                      <TableCell>{part.description || '-'}</TableCell>
                      <TableCell>${part.price?.toFixed(2) || '0.00'}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          part.quantity <= 10 
                            ? 'bg-red-100 text-red-800' 
                            : part.quantity <= 20 
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          <Package className="h-3 w-3 mr-1" />
                          {part.quantity}
                        </span>
                      </TableCell>
                      <TableCell>{part.supplier || '-'}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(part)}
                          className="mr-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(part._id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="mt-6 bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Package className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-900">How to add stock?</h3>
              <p className="text-sm text-blue-700 mt-1">
                To add quantity to spare parts, go to <strong>Stock In</strong> page. 
                Stock In records will automatically update the quantity of spare parts.
                You cannot edit quantity directly here.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SpareParts;