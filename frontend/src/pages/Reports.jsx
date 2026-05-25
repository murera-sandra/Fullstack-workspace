import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { FileText, Download, TrendingUp, TrendingDown, Package, Calendar, AlertCircle } from 'lucide-react';

const Reports = () => {
  const [dailyStockOutReport, setDailyStockOutReport] = useState(null);
  const [dailyStockStatusReport, setDailyStockStatusReport] = useState(null);
  const [spareParts, setSpareParts] = useState([]);
  const [stockOuts, setStockOuts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Load data from localStorage on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    // Load spare parts
    const localParts = localStorage.getItem('spareParts');
    if (localParts) {
      try {
        setSpareParts(JSON.parse(localParts));
      } catch (err) {
        console.error('Error parsing spare parts:', err);
      }
    }

    // Load stock out records
    const localStockOuts = localStorage.getItem('stockOuts');
    if (localStockOuts) {
      try {
        setStockOuts(JSON.parse(localStockOuts));
      } catch (err) {
        console.error('Error parsing stock outs:', err);
      }
    }
  };

  const generateDailyStockOutReport = () => {
    setLoading(true);
    try {
      // Filter stock outs for selected date
      const filteredStockOuts = stockOuts.filter(so => {
        const soDate = new Date(so.date).toISOString().split('T')[0];
        return soDate === selectedDate;
      });

      // Calculate totals
      const totalItems = filteredStockOuts.reduce((sum, so) => sum + so.quantity, 0);
      const totalValue = filteredStockOuts.reduce((sum, so) => sum + (so.totalPrice || 0), 0);

      // Format items for report
      const items = filteredStockOuts.map(so => {
        const sparePart = spareParts.find(p => p._id === (so.sparePart._id || so.sparePart));
        return {
          sparePartName: sparePart?.name || so.sparePartName || 'Unknown',
          quantity: so.quantity,
          unitPrice: so.unitPrice || (so.totalPrice / so.quantity),
          totalPrice: so.totalPrice || (so.unitPrice * so.quantity),
          reason: so.reason || 'N/A',
          destination: so.destination || 'N/A',
          date: new Date(so.date).toLocaleDateString(),
        };
      });

      setDailyStockOutReport({
        date: selectedDate,
        totalItems,
        totalValue,
        items,
        recordCount: filteredStockOuts.length,
      });
    } catch (error) {
      console.error('Error generating daily stock out report:', error);
      alert('Error generating report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateDailyStockStatusReport = () => {
    setLoading(true);
    try {
      // Calculate current stock status
      const items = spareParts.map(part => {
        const totalValue = part.price * part.quantity;
        const stockStatus = part.quantity === 0 ? 'Out of Stock' :
                           part.quantity <= 10 ? 'Low Stock' :
                           part.quantity <= 30 ? 'Medium Stock' : 'Good Stock';
        
        return {
          name: part.name,
          currentQuantity: part.quantity,
          price: part.price,
          totalValue: totalValue,
          supplier: part.supplier || 'N/A',
          description: part.description || 'N/A',
          stockStatus: stockStatus,
        };
      });

      const totalItems = items.length;
      const totalValue = items.reduce((sum, item) => sum + item.totalValue, 0);
      const lowStockItems = items.filter(item => item.currentQuantity <= 10).length;
      const outOfStockItems = items.filter(item => item.currentQuantity === 0).length;

      setDailyStockStatusReport({
        date: new Date().toISOString().split('T')[0],
        totalItems,
        totalValue,
        lowStockItems,
        outOfStockItems,
        items,
      });
    } catch (error) {
      console.error('Error generating stock status report:', error);
      alert('Error generating report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = (data, filename) => {
    if (!data || !data.items || data.items.length === 0) {
      alert('No data to export');
      return;
    }

    // Get headers from first item
    const headers = Object.keys(data.items[0]);
    
    // Create CSV rows
    const rows = data.items.map(item =>
      headers.map(header => {
        let value = item[header];
        // Handle numbers and special formatting
        if (typeof value === 'number') {
          value = value.toFixed(2);
        }
        // Wrap in quotes if contains comma
        if (typeof value === 'string' && value.includes(',')) {
          value = `"${value}"`;
        }
        return value;
      }).join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}-${data.date}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const printReport = (report, title) => {
    if (!report) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>${title} - ${report.date}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .summary { margin-top: 20px; padding: 10px; background-color: #f9f9f9; }
            @media print {
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
          <p>Date: ${report.date}</p>
          ${printReportContent(report)}
          <button onclick="window.print()" style="margin-top: 20px;">Print</button>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const printReportContent = (report) => {
    if (report.items && report.items.length > 0) {
      const headers = Object.keys(report.items[0]);
      return `
        <table>
          <thead>
            <tr>
              ${headers.map(h => `<th>${h.charAt(0).toUpperCase() + h.slice(1)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${report.items.map(item => `
              <tr>
                ${headers.map(h => `<td>${item[h]}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="summary">
          <strong>Summary:</strong><br/>
          ${report.totalItems ? `Total Items: ${report.totalItems}<br/>` : ''}
          ${report.totalValue ? `Total Value: $${report.totalValue.toFixed(2)}<br/>` : ''}
          ${report.recordCount ? `Number of Records: ${report.recordCount}` : ''}
        </div>
      `;
    }
    return '<p>No data available</p>';
  };

  const getStockStatusColor = (status) => {
    switch(status) {
      case 'Low Stock': return 'text-orange-600 bg-orange-50';
      case 'Out of Stock': return 'text-red-600 bg-red-50';
      case 'Medium Stock': return 'text-yellow-600 bg-yellow-50';
      case 'Good Stock': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Reports Dashboard</h1>
        <p className="text-gray-600">Generate and view inventory reports</p>
      </div>

      {/* Report Generation Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Stock Out Report Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-red-500" />
              <CardTitle>Daily Stock Out Report</CardTitle>
            </div>
            <CardDescription>
              Generate a report of all stock out transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Select Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full p-2 border rounded-md"
                />
              </div>
              <Button
                onClick={generateDailyStockOutReport}
                disabled={loading}
                className="w-full"
              >
                <FileText className="mr-2 h-4 w-4" />
                {loading ? 'Generating...' : 'Generate Stock Out Report'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stock Status Report Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-500" />
              <CardTitle>Current Stock Status Report</CardTitle>
            </div>
            <CardDescription>
              Generate a report of current inventory status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={generateDailyStockStatusReport}
              disabled={loading}
              className="w-full"
            >
              <FileText className="mr-2 h-4 w-4" />
              {loading ? 'Generating...' : 'Generate Stock Status Report'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Stock Out Report Display */}
      {dailyStockOutReport && (
        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-red-500" />
                  <CardTitle>Stock Out Report - {dailyStockOutReport.date}</CardTitle>
                </div>
                <CardDescription>
                  {dailyStockOutReport.recordCount} transaction(s) | 
                  Total Items: {dailyStockOutReport.totalItems} | 
                  Total Value: ${dailyStockOutReport.totalValue.toFixed(2)}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => printReport(dailyStockOutReport, 'Stock Out Report')}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Print
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportToCSV(dailyStockOutReport, 'stock-out-report')}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {dailyStockOutReport.items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-3" />
                <p>No stock out records found for {dailyStockOutReport.date}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Spare Part</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Total Price</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dailyStockOutReport.items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.sparePartName}</TableCell>
                        <TableCell>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            -{item.quantity}
                          </span>
                        </TableCell>
                        <TableCell>${item.unitPrice?.toFixed(2) || '0.00'}</TableCell>
                        <TableCell>${item.totalPrice?.toFixed(2) || '0.00'}</TableCell>
                        <TableCell>{item.reason}</TableCell>
                        <TableCell>{item.destination}</TableCell>
                        <TableCell>{item.date}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Stock Status Report Display */}
      {dailyStockStatusReport && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-blue-500" />
                  <CardTitle>Stock Status Report - {dailyStockStatusReport.date}</CardTitle>
                </div>
                <CardDescription>
                  Total Items: {dailyStockStatusReport.totalItems} | 
                  Total Value: ${dailyStockStatusReport.totalValue.toFixed(2)} |
                  Low Stock: {dailyStockStatusReport.lowStockItems} |
                  Out of Stock: {dailyStockStatusReport.outOfStockItems}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => printReport(dailyStockStatusReport, 'Stock Status Report')}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Print
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportToCSV(dailyStockStatusReport, 'stock-status-report')}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {dailyStockStatusReport.items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-3" />
                <p>No spare parts found in inventory</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Spare Part</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Current Quantity</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Total Value</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dailyStockStatusReport.items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.description}</TableCell>
                        <TableCell>{item.currentQuantity}</TableCell>
                        <TableCell>${item.price.toFixed(2)}</TableCell>
                        <TableCell>${item.totalValue.toFixed(2)}</TableCell>
                        <TableCell>{item.supplier}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStockStatusColor(item.stockStatus)}`}>
                            {item.stockStatus}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* No Reports State */}
      {!dailyStockOutReport && !dailyStockStatusReport && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground mb-2">
              No Reports Generated
            </h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Click on the buttons above to generate reports. 
              Stock Out Report shows all stock removals for a selected date.
              Stock Status Report shows current inventory levels.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats Summary */}
      {(dailyStockOutReport || dailyStockStatusReport) && (
        <Card className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <TrendingDown className="h-8 w-8 text-red-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Total Stock Out Value</p>
                <p className="text-2xl font-bold">${dailyStockOutReport?.totalValue?.toFixed(2) || '0.00'}</p>
              </div>
              <div className="text-center">
                <Package className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Total Inventory Value</p>
                <p className="text-2xl font-bold">${dailyStockStatusReport?.totalValue?.toFixed(2) || '0.00'}</p>
              </div>
              <div className="text-center">
                <AlertCircle className="h-8 w-8 text-orange-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Low Stock Items</p>
                <p className="text-2xl font-bold">{dailyStockStatusReport?.lowStockItems || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Reports;