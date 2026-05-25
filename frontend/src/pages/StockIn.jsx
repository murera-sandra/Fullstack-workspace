import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, Edit, Trash2, AlertCircle, Database, Package, TrendingUp } from 'lucide-react';

const StockIn = () => {
  const [stockIns, setStockIns] = useState([]);
  const [spareParts, setSpareParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStockIn, setEditingStockIn] = useState(null);
  const [error, setError] = useState(null);
  const [useLocalStorage, setUseLocalStorage] = useState(false);
  const [formData, setFormData] = useState({
    sparePart: '',
    quantity: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    // Load spare parts first
    await loadSpareParts();
    
    // Then load stock in records
    await loadStockIns();
    
    setLoading(false);
  };

  const loadSpareParts = async () => {
    const localParts = localStorage.getItem('spareParts');
    if (localParts) {
      try {
        const parsedParts = JSON.parse(localParts);
        setSpareParts(parsedParts);
        return;
      } catch (err) {
        console.error('Error parsing spare parts:', err);
      }
    }

    try {
      const response = await fetch('http://localhost:5000/api/spare-parts', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        setSpareParts(data);
        localStorage.setItem('spareParts', JSON.stringify(data));
      } else {
        throw new Error('Failed to fetch spare parts');
      }
    } catch (err) {
      console.error('Error fetching spare parts:', err);
      if (spareParts.length === 0) {
        const demoParts = [
          { _id: '1', name: 'Brake Pad', quantity: 0 },
          { _id: '2', name: 'Oil Filter', quantity: 0 },
          { _id: '3', name: 'Spark Plug', quantity: 0 },
          { _id: '4', name: 'Air Filter', quantity: 0 },
        ];
        setSpareParts(demoParts);
        localStorage.setItem('spareParts', JSON.stringify(demoParts));
      }
      setUseLocalStorage(true);
      setError('Backend server not reachable. Using local storage mode.');
    }
  };

  const loadStockIns = async () => {
    const localStockIns = localStorage.getItem('stockIns');
    if (localStockIns) {
      try {
        const parsedStockIns = JSON.parse(localStockIns);
        setStockIns(parsedStockIns);
        return;
      } catch (err) {
        console.error('Error parsing stock ins:', err);
      }
    }

    try {
      const response = await fetch('http://localhost:5000/api/stock-in', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        setStockIns(data);
        localStorage.setItem('stockIns', JSON.stringify(data));
      } else {
        throw new Error('Failed to fetch stock in records');
      }
    } catch (err) {
      console.error('Error fetching stock in records:', err);
      if (stockIns.length === 0) {
        setStockIns([]);
        localStorage.setItem('stockIns', JSON.stringify([]));
      }
      setUseLocalStorage(true);
    }
  };

  const updateSparePartQuantity = (sparePartId, quantityAdded, isEdit = false, oldQuantity = 0) => {
    const updatedParts = spareParts.map(part => {
      if (part._id === sparePartId) {
        let newQuantity;
        if (isEdit) {
          newQuantity = part.quantity - oldQuantity + quantityAdded;
        } else {
          newQuantity = part.quantity + quantityAdded;
        }
        return { ...part, quantity: Math.max(0, newQuantity) };
      }
      return part;
    });
    
    setSpareParts(updatedParts);
    localStorage.setItem('spareParts', JSON.stringify(updatedParts));
    
    // Also update the spare parts in the main list
    window.dispatchEvent(new Event('storage'));
  };

  const saveStockInsToLocalStorage = (records) => {
    localStorage.setItem('stockIns', JSON.stringify(records));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const resetForm = () => {
    setFormData({
      sparePart: '',
      quantity: '',
      date: new Date().toISOString().split('T')[0],
    });
    setEditingStockIn(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.sparePart) {
      setError('Please select a spare part');
      return;
    }
    
    if (!formData.quantity || parseInt(formData.quantity) <= 0) {
      setError('Please enter a valid quantity');
      return;
    }

    const quantity = parseInt(formData.quantity);
    const selectedPart = spareParts.find(p => p._id === formData.sparePart);
    
    if (!selectedPart) {
      setError('Selected spare part not found');
      return;
    }

    try {
      if (editingStockIn) {
        // Handle edit
        const oldQuantity = editingStockIn.quantity;
        const quantityDifference = quantity - oldQuantity;
        
        // Update stock in record
        const updatedStockIn = {
          ...editingStockIn,
          sparePart: formData.sparePart,
          quantity: quantity,
          date: formData.date,
        };
        
        const updatedStockIns = stockIns.map(si => 
          si._id === editingStockIn._id ? updatedStockIn : si
        );
        
        setStockIns(updatedStockIns);
        saveStockInsToLocalStorage(updatedStockIns);
        
        // Update spare part quantity
        if (quantityDifference !== 0) {
          updateSparePartQuantity(formData.sparePart, quantityDifference, true, oldQuantity);
        }
      } else {
        // Handle new stock in
        const newStockIn = {
          _id: Date.now().toString(),
          sparePart: formData.sparePart,
          sparePartName: selectedPart.name,
          quantity: quantity,
          date: formData.date,
          createdAt: new Date().toISOString(),
        };
        
        const updatedStockIns = [newStockIn, ...stockIns];
        setStockIns(updatedStockIns);
        saveStockInsToLocalStorage(updatedStockIns);
        
        // Update spare part quantity
        updateSparePartQuantity(formData.sparePart, quantity);
      }
      
      setDialogOpen(false);
      resetForm();
      setError(null);
      
      // Show success message
      alert(`Successfully ${editingStockIn ? 'updated' : 'added'} stock in!`);
      
    } catch (error) {
      console.error('Error saving stock in:', error);
      setError('Failed to save stock in record. Please try again.');
    }
  };

  const handleEdit = (stockIn) => {
    setEditingStockIn(stockIn);
    setFormData({
      sparePart: stockIn.sparePart._id || stockIn.sparePart,
      quantity: stockIn.quantity.toString(),
      date: new Date(stockIn.date).toISOString().split('T')[0],
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this stock in record? This will also reduce the spare part quantity.')) {
      try {
        const stockToDelete = stockIns.find(si => si._id === id);
        
        if (stockToDelete) {
          const sparePartId = stockToDelete.sparePart._id || stockToDelete.sparePart;
          updateSparePartQuantity(sparePartId, -stockToDelete.quantity);
          
          const updatedStockIns = stockIns.filter(si => si._id !== id);
          setStockIns(updatedStockIns);
          saveStockInsToLocalStorage(updatedStockIns);
        }
      } catch (error) {
        console.error('Error deleting stock in:', error);
        setError('Failed to delete stock in record.');
      }
    }
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
    setError(null);
  };

  const getTotalStock = () => {
    return spareParts.reduce((total, part) => total + part.quantity, 0);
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
      {useLocalStorage && (
        <div className="mb-4 rounded-lg bg-yellow-50 border border-yellow-200 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-yellow-800">
            <Database className="h-4 w-4" />
            <span className="text-sm">Working in offline mode. Data is saved locally.</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadData}>
            Retry Connection
          </Button>
        </div>
      )}
      
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 flex items-center gap-2 text-red-800">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Spare Parts</p>
                <p className="text-2xl font-bold">{spareParts.length}</p>
              </div>
              <Package className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Stock in Hand</p>
                <p className="text-2xl font-bold">{getTotalStock()}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Stock In Records</p>
                <p className="text-2xl font-bold">{stockIns.length}</p>
              </div>
              <Database className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stock In</h1>
          <p className="text-gray-600">Add stock to your inventory</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Add Stock In
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{editingStockIn ? 'Edit Stock In' : 'Add New Stock In'}</DialogTitle>
              <DialogDescription>
                {editingStockIn ? 'Update the stock in details.' : 'Add stock to a spare part. This will increase the quantity.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="sparePart" className="text-right">
                    Spare Part *
                  </Label>
                  <select
                    id="sparePart"
                    name="sparePart"
                    value={formData.sparePart}
                    onChange={handleInputChange}
                    className="col-span-3 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    required
                    disabled={editingStockIn}
                  >
                    <option value="">Select a spare part</option>
                    {spareParts.map((part) => (
                      <option key={part._id} value={part._id}>
                        {part.name} (Current Stock: {part.quantity})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="quantity" className="text-right">
                    Quantity *
                  </Label>
                  <Input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    className="col-span-3"
                    required
                    placeholder="Enter quantity to add"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="date" className="text-right">
                    Date *
                  </Label>
                  <Input
                    id="date"
                    name="date"
                    type="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    className="col-span-3"
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editingStockIn ? 'Update' : 'Add Stock'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock In History</CardTitle>
          <CardDescription>
            Record of all stock additions ({stockIns.length} records)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stockIns.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-muted-foreground mb-4">
                No stock in records found.
              </div>
              <Button onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Stock In Record
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Spare Part</TableHead>
                    <TableHead>Quantity Added</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockIns.map((stockIn) => (
                    <TableRow key={stockIn._id}>
                      <TableCell className="font-medium">
                        {spareParts.find(p => p._id === (stockIn.sparePart._id || stockIn.sparePart))?.name || stockIn.sparePartName || 'Unknown'}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          +{stockIn.quantity}
                        </span>
                      </TableCell>
                      <TableCell>{new Date(stockIn.date).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(stockIn)}
                          className="mr-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(stockIn._id)}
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
    </div>
  );
};

export default StockIn;