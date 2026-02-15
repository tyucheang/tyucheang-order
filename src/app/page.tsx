'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShoppingBag, Search, Package, Wrench, Palette, Truck, Home } from 'lucide-react';
import { getOrderByOrderNumber } from '@/lib/orderStorage';
import { Order, OrderStatus, getCarrierTrackingUrl } from '@/types/order';
import { format } from 'date-fns';

// English labels for order status
const ORDER_STATUS_LABELS: Record<OrderStatus, { label: string; color: string }> = {
  [OrderStatus.PROCESSED]: { label: 'Order Processed', color: 'bg-blue-100 text-blue-700' },
  [OrderStatus.DESIGN_COMPLETED]: { label: 'Design Completed', color: 'bg-purple-100 text-purple-700' },
  [OrderStatus.PRODUCTION_FINISHED]: { label: 'Production Finished', color: 'bg-purple-100 text-purple-700' },
  [OrderStatus.PICKED_UP]: { label: 'Picked Up by Carrier', color: 'bg-yellow-100 text-yellow-700' },
  [OrderStatus.ON_THE_WAY]: { label: 'On the Way to Your Country', color: 'bg-yellow-100 text-yellow-700' },
  [OrderStatus.DELIVERED]: { label: 'Delivered', color: 'bg-green-100 text-green-700' },
};

// Parse date for display (handles Excel serial numbers, strings, Date objects)
function parseDisplayDate(value: any): Date | null {
  if (!value) return null;
  
  try {
    // If it's a number (Excel serial number)
    if (typeof value === 'number') {
      const jsDate = new Date((value - 25569) * 86400 * 1000);
      return jsDate;
    }
    
    // If it's a string that looks like an Excel serial number
    if (typeof value === 'string' && /^\d+$/.test(value)) {
      const excelDate = parseFloat(value);
      const jsDate = new Date((excelDate - 25569) * 86400 * 1000);
      return jsDate;
    }
    
    // If it's a Date object
    if (value instanceof Date) {
      return value;
    }
    
    // If it's a string, try to parse it
    if (typeof value === 'string') {
      const parsed = new Date(value);
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    }
  } catch (error) {
    console.error('Error parsing date:', error);
  }
  
  return null;
}

// Format date for display
function formatDisplayDate(value: any): string | null {
  const date = parseDisplayDate(value);
  if (!date || isNaN(date.getTime())) {
    return null;
  }
  return format(date, 'MMM dd, yyyy');
}

export default function HomePage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState('');
  const [searchResult, setSearchResult] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    if (!orderNumber.trim()) {
      setError('Please enter an order number');
      return;
    }

    setIsLoading(true);
    setError('');

    // Simulate loading effect
    await new Promise(resolve => setTimeout(resolve, 800));

    const result = getOrderByOrderNumber(orderNumber);
    
    if (result) {
      setSearchResult(result);
      setError('');
    } else {
      setSearchResult(null);
      setError('Order not found. Please check your order number.');
    }
    
    setIsLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const getTimelineIcon = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PROCESSED:
        return <Wrench className="h-5 w-5" />;
      case OrderStatus.DESIGN_COMPLETED:
        return <Palette className="h-5 w-5" />;
      case OrderStatus.PRODUCTION_FINISHED:
        return <Package className="h-5 w-5" />;
      case OrderStatus.PICKED_UP:
        return <Truck className="h-5 w-5" />;
      case OrderStatus.ON_THE_WAY:
        return <Truck className="h-5 w-5" />;
      case OrderStatus.DELIVERED:
        return <Home className="h-5 w-5" />;
    }
  };

  const getTimelineLabel = (status: OrderStatus) => {
    return ORDER_STATUS_LABELS[status].label;
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-slate-950/80 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-indigo-600" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">TYU Custom Gifts</h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/admin')}
            className="text-slate-600 dark:text-slate-400"
          >
            Admin
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-3xl">
        {/* Search Section */}
        <Card className="mb-8 shadow-lg border-0 bg-white/70 backdrop-blur-sm dark:bg-slate-900/70">
          <CardHeader className="text-center pb-4">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Track Your Order</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Enter your order number to track your custom gift</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                type="text"
                placeholder="Enter order number, e.g., ORD123456"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1"
              />
              <Button type="submit" disabled={isLoading} className="px-6">
                {isLoading ? (
                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <>
                    <Search className="h-4 w-4 mr-2" />
                    Track
                  </>
                )}
              </Button>
            </form>
            {error && (
              <p className="mt-4 text-center text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
          </CardContent>
        </Card>

        {/* Search Result */}
        {searchResult && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Order Details Card */}
            <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm dark:bg-slate-900/70">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Order Number: {searchResult.id}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {searchResult.productName}
                    </p>
                  </div>
                  <Badge className={ORDER_STATUS_LABELS[searchResult.status].color}>
                    {ORDER_STATUS_LABELS[searchResult.status].label}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Custom Requirements</p>
                    <p className="text-slate-900 dark:text-white font-medium mt-1">
                      {searchResult.customRequirements}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Order Date</p>
                    <p className="text-slate-900 dark:text-white font-medium mt-1">
                      {formatDisplayDate(searchResult.orderDate) || 'N/A'}
                    </p>
                  </div>
                </div>
                {searchResult.productImage && (
                  <div className="mt-4">
                    <p className="text-slate-500 dark:text-slate-400 mb-2 text-sm">Product Image</p>
                    <img
                      src={searchResult.productImage}
                      alt="Product"
                      className="w-full h-48 object-cover rounded-lg"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Timeline */}
            <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm dark:bg-slate-900/70">
              <CardHeader>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Order Progress</h3>
              </CardHeader>
              <CardContent>
                <div className="relative pl-4">
                  {searchResult.timeline.map((node, index) => (
                    <div key={node.status} className="relative pb-6 last:pb-0">
                      {index !== searchResult.timeline.length - 1 && (
                        <div className="absolute left-[19px] top-8 h-full w-0.5 bg-slate-200 dark:bg-slate-700" />
                      )}
                      <div className="flex items-start gap-4">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                          formatDisplayDate(node.date)
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                        }`}>
                          {getTimelineIcon(node.status)}
                        </div>
                        <div className="flex-1 pt-1">
                          <div className="flex items-center justify-between">
                            <p className={`font-medium ${
                              formatDisplayDate(node.date)
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}>
                              {getTimelineLabel(node.status)}
                            </p>
                            {formatDisplayDate(node.date) && (
                              <p className="text-sm text-slate-600 dark:text-slate-400">
                                {formatDisplayDate(node.date)}
                              </p>
                            )}
                          </div>
                          {node.status === OrderStatus.ON_THE_WAY && node.trackingNumber && (
                            <div className="mt-2 text-sm">
                              <p className="text-slate-500 dark:text-slate-400">
                                Local Tracking Number: <span className="font-medium text-slate-900 dark:text-white">{node.trackingNumber}</span>
                              </p>
                              {node.carrier && (
                                <>
                                  <p className="text-slate-500 dark:text-slate-400">
                                    Carrier: <span className="font-medium text-slate-900 dark:text-white">{node.carrier}</span>
                                  </p>
                                  {(() => {
                                    const trackingUrl = getCarrierTrackingUrl(node.carrier!, node.trackingNumber);
                                    if (trackingUrl) {
                                      return (
                                        <a
                                          href={trackingUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center mt-2 text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 font-medium transition-colors"
                                        >
                                          Track Package
                                          <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                          </svg>
                                        </a>
                                      );
                                    }
                                    return null;
                                  })()}
                                </>
                              )}
                            </div>
                          )}
                          {!formatDisplayDate(node.date) && (
                            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">Pending</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
