import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Edit, Trash2, AlertCircle, Database, TrendingDown, Package, XCircle } from 'lucide-react';

const StockOut = () => {
  const [stockOuts, setStockOuts] = useState([]);
  const [spareParts, setSpareParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStockOut, setEditingStockOut] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [useLocalStorage, setUseLocalStorage] = useState(false);
  const [formData, setFormData] = useState({
    sparePart: '',
    quantity: '',
    // reason: '',
    // destination: '',
  });
  const { user } = useAuth();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    // Load spare parts from localStorage
    const localParts = localStorage.getItem('spareParts');
    if (localParts) {
      try {
        const parsedParts = JSON.parse(localParts);
        setSpareParts(parsedParts);
      } catch (err) {
        console.error('Error parsing spare parts:', err);
      }
    } else {
      // Load demo data if nothing exists
      const demoParts = [
        { _id: '1', name: 'Brake Pad', price: 45.99, quantity: 50, supplier: 'AutoParts Co.' },
        { _id: '2', name: 'Oil Filter', price: 12.99, quantity: 100, supplier: 'FilterMaster' },
        { _id: '3', name: 'Spark Plug', price: 8.99, quantity: 200, supplier: 'SparkTech' },
        { _id: '4', name: 'Air Filter', price: 24.99, quantity: 75, supplier: 'FilterMaster' },
      ];
      setSpareParts(demoParts);
      localStorage.setItem('spareParts', JSON.stringify(demoParts));
    }
    
    // Load stock out records from localStorage
    const localStockOuts = localStorage.getItem('stockOuts');
    if (localStockOuts) {
      try {
        setStockOuts(JSON.parse(localStockOuts));
      } catch (err) {
        console.error('Error parsing stock outs:', err);
      }
    } else {
      setStockOuts([]);
      localStorage.setItem('stockOuts', JSON.stringify([]));
    }
    
    setLoading(false);
  };

  const updateSparePartQuantity = (sparePartId, quantityRemoved, isEdit = false, oldQuantity = 0) => {
    const updatedParts = spareParts.map(part => {
      if (part._id === sparePartId) {
        let newQuantity;
        if (isEdit) {
          // For edit: add back old quantity and subtract new quantity
          newQuantity = part.quantity + oldQuantity - quantityRemoved;
        } else {
          // For new entry: subtract quantity
          newQuantity = part.quantity - quantityRemoved;
        }
        return { ...part, quantity: Math.max(0, newQuantity) };
      }
      return part;
    });
    
    setSpareParts(updatedParts);
    localStorage.setItem('spareParts', JSON.stringify(updatedParts));
    return updatedParts;
  };

  const saveStockOutsToLocalStorage = (records) => {
    localStorage.setItem('stockOuts', JSON.stringify(records));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    
    // Clear error when user changes selection or quantity
    if (error) setError(null);
  };

  const resetForm = () => {
    setFormData({
      sparePart: '',
      quantity: '',
      // reason: '',
      // destination: '',
    });
    setEditingStockOut(null);
  };

  const checkStockAvailability = () => {
    if (!formData.sparePart) {
      setError('Please select a spare part');
      return false;
    }
    
    if (!formData.quantity || parseInt(formData.quantity) <= 0) {
      setError('Please enter a valid quantity');
      return false;
    }

    const quantity = parseInt(formData.quantity);
    const selectedPart = spareParts.find(p => p._id === formData.sparePart);
    
    if (!selectedPart) {
      setError('Selected spare part not found');
      return false;
    }

    // Calculate available quantity
    let availableQuantity = selectedPart.quantity || 0;
    
    // If editing, add back the old quantity to available stock
    if (editingStockOut) {
      const oldStockOut = stockOuts.find(s => s._id === editingStockOut._id);
      if (oldStockOut && (oldStockOut.sparePart === formData.sparePart || oldStockOut.sparePart._id === formData.sparePart)) {
        availableQuantity = selectedPart.quantity + oldStockOut.quantity;
      }
    }

    // Check if requested quantity is available
    if (quantity > availableQuantity) {
      setError(`❌ Insufficient stock! Only ${availableQuantity} item(s) available. Please reduce the quantity.`);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate stock availability
    if (!checkStockAvailability()) {
      return;
    }

    const quantity = parseInt(formData.quantity);
    const selectedPart = spareParts.find(p => p._id === formData.sparePart);
    
    if (!selectedPart) {
      setError('Selected spare part not found');
      return;
    }

    try {
      const totalPrice = (selectedPart.price || 0) * quantity;
      
      if (editingStockOut) {
        // Handle edit
        const oldQuantity = editingStockOut.quantity;
        const quantityDifference = quantity - oldQuantity;
        
        // Update stock out record
        const updatedStockOut = {
          ...editingStockOut,
          sparePart: formData.sparePart,
          quantity: quantity,
          // reason: formData.reason,
          // destination: formData.destination,
          totalPrice: totalPrice,
          date: editingStockOut.date || new Date().toISOString(),
        };
        
        const updatedStockOuts = stockOuts.map(so => 
          so._id === editingStockOut._id ? updatedStockOut : so
        );
        
        setStockOuts(updatedStockOuts);
        saveStockOutsToLocalStorage(updatedStockOuts);
        
        // Update spare part quantity
        if (quantityDifference !== 0) {
          updateSparePartQuantity(formData.sparePart, quantity, true, oldQuantity);
        }
        
        setSuccess(`✅ Successfully updated stock out! New quantity: ${quantity}`);
      } else {
        // Handle new stock out
        const newStockOut = {
          _id: Date.now().toString(),
          sparePart: formData.sparePart,
          sparePartName: selectedPart.name,
          quantity: quantity,
          // reason: formData.reason,
          // destination: formData.destination,
          unitPrice: selectedPart.price,
          totalPrice: totalPrice,
          date: new Date().toISOString(),
          createdBy: user?.name || 'Unknown',
          createdAt: new Date().toISOString(),
        };
        
        const updatedStockOuts = [newStockOut, ...stockOuts];
        setStockOuts(updatedStockOuts);
        saveStockOutsToLocalStorage(updatedStockOuts);
        
        // Update spare part quantity (subtract)
        updateSparePartQuantity(formData.sparePart, quantity);
        
        setSuccess(`✅ Successfully recorded stock out! ${quantity} ${selectedPart.name}(s) removed from inventory.`);
      }
      
      setDialogOpen(false);
      resetForm();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (error) {
      console.error('Error saving stock out:', error);
      setError('Failed to save stock out record. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleEdit = (stockOut) => {
    setEditingStockOut(stockOut);
    setFormData({
      sparePart: stockOut.sparePart._id || stockOut.sparePart,
      quantity: stockOut.quantity.toString(),
      // reason: stockOut.reason || '',
      // destination: stockOut.destination || '',
    });
    setDialogOpen(true);
    setError(null);
  };

  const handleDelete = async (id) => {
    if (window.confirm('⚠️ Are you sure you want to delete this stock out record? This will add the quantity back to inventory.')) {
      try {
        const stockToDelete = stockOuts.find(so => so._id === id);
        
        if (stockToDelete) {
          const sparePartId = stockToDelete.sparePart._id || stockToDelete.sparePart;
          const part = spareParts.find(p => p._id === sparePartId);
          
          // Add the quantity back to spare part
          updateSparePartQuantity(sparePartId, -stockToDelete.quantity);
          
          // Remove from state
          const updatedStockOuts = stockOuts.filter(so => so._id !== id);
          setStockOuts(updatedStockOuts);
          saveStockOutsToLocalStorage(updatedStockOuts);
          
          setSuccess(`✅ Stock out record deleted. ${stockToDelete.quantity} ${part?.name || 'items'} added back to inventory.`);
          setTimeout(() => setSuccess(null), 3000);
        }
      } catch (error) {
        console.error('Error deleting stock out:', error);
        setError('Failed to delete stock out record.');
        setTimeout(() => setError(null), 3000);
      }
    }
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
    setError(null);
  };

  const getSparePartDetails = (stockOut) => {
    if (stockOut.sparePart?.name) {
      return stockOut.sparePart.name;
    }
    if (stockOut.sparePartName) {
      return stockOut.sparePartName;
    }
    const part = spareParts.find(p => p._id === (stockOut.sparePart._id || stockOut.sparePart));
    return part ? part.name : 'Unknown';
  };

  const getAvailableStock = (sparePartId) => {
    const part = spareParts.find(p => p._id === sparePartId);
    return part ? part.quantity : 0;
  };

  const getTotalStockOutValue = () => {
    return stockOuts.reduce((total, so) => total + (so.totalPrice || 0), 0);
  };

  const getTotalQuantityOut = () => {
    return stockOuts.reduce((total, so) => total + so.quantity, 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gradient-to-br from-gray-50 via-white to-purple-50/30 min-h-screen">
      {/* Success Message */}
      {success && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 flex items-center gap-2 text-green-800">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">{success}</span>
        </div>
      )}
      
      {/* Error Message */}
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 flex items-center gap-2 text-red-800">
          <XCircle className="h-4 w-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Stock Out Records</p>
                <p className="text-2xl font-bold text-purple-600">{stockOuts.length}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Quantity Out</p>
                <p className="text-2xl font-bold text-orange-600">{getTotalQuantityOut()}</p>
              </div>
              <Package className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Value Out</p>
                <p className="text-2xl font-bold text-green-600">{getTotalStockOutValue().toLocaleString()} RWF</p>
              </div>
              <TrendingDown className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Available Parts</p>
                <p className="text-2xl font-bold text-blue-600">{spareParts.length}</p>
              </div>
              <Database className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-purple-900 bg-clip-text text-transparent">Stock Out</h1>
          <p className="text-gray-600 mt-1">Remove stock from inventory</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg">
              <Plus className="mr-2 h-4 w-4" />
              Remove Stock
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingStockOut ? 'Edit Stock Out' : 'Remove Stock from Inventory'}</DialogTitle>
              <DialogDescription>
                {editingStockOut ? 'Update the stock out details.' : 'Record stock removal. System will check available quantity.'}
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
                    className="col-span-3 flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Select a spare part</option>
                    {spareParts.map((part) => (
                      <option key={part._id} value={part._id}>
                        {part.name} - Available: {part.quantity || 0} units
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
                    max={formData.sparePart ? getAvailableStock(formData.sparePart) : 0}
                    value={formData.quantity}
                    onChange={handleInputChange}
                    className="col-span-3"
                    required
                    placeholder="Enter quantity to remove"
                  />
                  {formData.sparePart && formData.quantity && (
                    <div className="col-span-4 text-right">
                      <p className={`text-xs ${parseInt(formData.quantity) > getAvailableStock(formData.sparePart) ? 'text-red-600' : 'text-green-600'}`}>
                        Available: {getAvailableStock(formData.sparePart)} units
                      </p>
                    </div>
                  )}
                </div>
{/*                 
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="reason" className="text-right">
                    Reason
                  </Label>
                  <Input
                    id="reason"
                    name="reason"
                    value={formData.reason}
                    onChange={handleInputChange}
                    className="col-span-3"
                    placeholder="Why is this stock being removed?"
                  />
                </div>
                
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="destination" className="text-right">
                    Destination
                  </Label>
                  <Input
                    id="destination"
                    name="destination"
                    value={formData.destination}
                    onChange={handleInputChange}
                    className="col-span-3"
                    placeholder="Where is this stock going?"
                  />
                </div> */}

                {formData.sparePart && formData.quantity && (
                  <div className={`col-span-4 p-3 rounded-lg mt-2 ${parseInt(formData.quantity) > getAvailableStock(formData.sparePart) ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
                    <p className="text-sm font-semibold">Summary:</p>
                    {(() => {
                      const selectedPart = spareParts.find(p => p._id === formData.sparePart);
                      if (selectedPart) {
                        const quantity = parseInt(formData.quantity) || 0;
                        const total = selectedPart.price * quantity;
                        const available = getAvailableStock(formData.sparePart);
                        const isOverStock = quantity > available;
                        
                        return (
                          <div className="text-sm space-y-1 mt-1">
                            <p>Unit Price: {selectedPart.price.toLocaleString()} RWF</p>
                            <p>Total Value: {total.toLocaleString()} RWF</p>
                            {isOverStock ? (
                              <p className="text-red-600 font-semibold">
                                ❌ Insufficient stock! Only {available} units available.
                              </p>
                            ) : (
                              <p className="text-green-600">
                                ✓ Remaining Stock: {available - quantity} units
                              </p>
                            )}
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-purple-600 hover:bg-purple-700"
                  disabled={formData.quantity && formData.sparePart && parseInt(formData.quantity) > getAvailableStock(formData.sparePart)}
                >
                  {editingStockOut ? 'Update' : 'Remove Stock'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-0 shadow-lg bg-white">
        <CardHeader>
          <CardTitle className="text-gray-900">Stock Out Records</CardTitle>
          <CardDescription>
            All stock removal records ({stockOuts.length} records)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stockOuts.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No stock out records found.</p>
              <Button onClick={openCreateDialog} className="mt-4 bg-purple-600 hover:bg-purple-700">
                <Plus className="mr-2 h-4 w-4" />
                Record First Stock Out
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Spare Part</TableHead>
                    <TableHead>Quantity Removed</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Total Price</TableHead>
                    {/* <TableHead>Reason</TableHead>
                    <TableHead>Destination</TableHead> */}
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockOuts.map((stockOut) => (
                    <TableRow key={stockOut._id}>
                      <TableCell className="font-medium">
                        {getSparePartDetails(stockOut)}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          -{stockOut.quantity}
                        </span>
                      </TableCell>
                      <TableCell>{(stockOut.unitPrice || stockOut.totalPrice / stockOut.quantity)?.toLocaleString()} RWF</TableCell>
                      <TableCell>{(stockOut.totalPrice || 0).toLocaleString()} RWF</TableCell>
                      {/* <TableCell>{stockOut.reason || '-'}</TableCell>
                      <TableCell>{stockOut.destination || '-'}</TableCell> */}
                      <TableCell>{new Date(stockOut.date).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(stockOut)}
                          className="mr-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(stockOut._id)}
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

      {/* Low Stock Warning */}
      {spareParts.some(part => (part.quantity || 0) < 10) && (
        <Card className="mt-6 bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900">⚠️ Low Stock Alert!</h3>
                <p className="text-sm text-red-700 mt-1">
                  The following items are running low:
                  {spareParts.filter(part => (part.quantity || 0) < 10).map(part => (
                    <span key={part._id} className="inline-block ml-2 font-medium">
                      {part.name} ({part.quantity} left)
                    </span>
                  ))}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StockOut;