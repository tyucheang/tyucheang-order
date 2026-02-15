'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { ArrowLeft, Upload, Edit, Trash2, Plus, Save, Download, FileText, Package, Truck, CheckCircle, Info } from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  getAllOrders,
  createOrder,
  updateOrder,
  deleteOrder,
  updateTimelineForOrders,
  createOrdersFromExcel,
} from '@/lib/orderStorage';
import { Order, OrderStatus, ORDER_STATUS_INFO, ExcelUploadType, EXCEL_UPLOAD_CONFIG } from '@/types/order';

// 上传类型分组配置
const UPLOAD_GROUPS = [
  {
    title: '基础导入',
    description: '批量导入新订单的基础信息',
    types: ['basic' as ExcelUploadType],
    icon: <FileText className="h-5 w-5" />,
    color: 'bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800',
  },
  {
    title: '生产流程',
    description: '更新订单的生产进度状态',
    types: ['processed' as ExcelUploadType, 'design' as ExcelUploadType, 'production' as ExcelUploadType],
    icon: <Package className="h-5 w-5" />,
    color: 'bg-purple-50 border-purple-200 dark:bg-purple-950 dark:border-purple-800',
  },
  {
    title: '物流流程',
    description: '更新订单的物流追踪信息',
    types: ['picked_up' as ExcelUploadType, 'on_the_way' as ExcelUploadType, 'delivered' as ExcelUploadType],
    icon: <Truck className="h-5 w-5" />,
    color: 'bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800',
  },
];

// 获取上传类型的详细说明
const getUploadTypeDescription = (type: ExcelUploadType): { title: string; description: string; fields: Array<{ name: string; example: string; required: boolean }> } => {
  const descriptions: Record<ExcelUploadType, any> = {
    basic: {
      title: '批量导入订单',
      description: '用于批量创建新订单，包含订单的基本信息。上传后会创建新订单记录。',
      fields: [
        { name: '订单号', example: 'ORD123456', required: true },
        { name: '产品名', example: '定制马克杯', required: true },
        { name: '定制需求', example: '印制公司LOGO', required: false },
        { name: '订单状态', example: '订单已处理', required: false },
        { name: '下单日期', example: '2025-01-15', required: false },
        { name: '产品图片', example: 'https://...', required: false },
      ],
    },
    processed: {
      title: '更新：订单已处理',
      description: '标记订单已处理完成，设置处理日期。',
      fields: [
        { name: '订单号', example: 'ORD123456', required: true },
        { name: '处理日期', example: '2025-01-16', required: true },
      ],
    },
    design: {
      title: '更新：设计已完成',
      description: '标记订单的设计工作已完成，设置完成日期。',
      fields: [
        { name: '订单号', example: 'ORD123456', required: true },
        { name: '完成日期', example: '2025-01-18', required: true },
      ],
    },
    production: {
      title: '更新：生产已完成',
      description: '标记订单的生产制造已完成，设置完成日期。',
      fields: [
        { name: '订单号', example: 'ORD123456', required: true },
        { name: '完成日期', example: '2025-01-20', required: true },
      ],
    },
    picked_up: {
      title: '更新：货代已取货',
      description: '标记物流公司已取走货物，设置取货日期。',
      fields: [
        { name: '订单号', example: 'ORD123456', required: true },
        { name: '取货日期', example: '2025-01-21', required: true },
      ],
    },
    on_the_way: {
      title: '更新：当地单号已生成',
      description: '标记货物已到达目的国，生成当地追踪号和承运商信息。承运商字段可选，系统会根据追踪号格式自动识别。',
      fields: [
        { name: '订单号', example: 'ORD123456', required: true },
        { name: '运输日期', example: '2025-01-25', required: true },
        { name: '本地追踪号', example: 'US123456789', required: false },
        { name: '承运商', example: 'FedEx / UniUni / GOFO (可选，系统可自动识别)', required: false },
      ],
    },
    delivered: {
      title: '更新：已派送完成',
      description: '标记订单已成功送达客户，设置送达日期。',
      fields: [
        { name: '订单号', example: 'ORD123456', required: true },
        { name: '送达日期', example: '2025-01-28', required: true },
      ],
    },
  };
  return descriptions[type];
};

export default function AdminPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 订单表单状态
  const [formData, setFormData] = useState({
    id: '',
    productName: '',
    customRequirements: '',
    status: OrderStatus.PROCESSED,
    orderDate: new Date().toISOString().split('T')[0],
    productImage: '',
    trackingNumber: '',
    carrier: '',
  });

  // Excel上传状态
  const [uploadType, setUploadType] = useState<ExcelUploadType>('processed');
  const [uploadMessage, setUploadMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setMounted(true);
    loadOrders();
  }, []);

  const loadOrders = () => {
    const allOrders = getAllOrders();
    setOrders(allOrders);
  };

  const handleResetForm = () => {
    setFormData({
      id: '',
      productName: '',
      customRequirements: '',
      status: OrderStatus.PROCESSED,
      orderDate: new Date().toISOString().split('T')[0],
      productImage: '',
      trackingNumber: '',
      carrier: '',
    });
    setEditingOrder(null);
  };

  const handleOpenNewDialog = () => {
    handleResetForm();
    setIsDialogOpen(true);
  };

  const handleOpenEditDialog = (order: Order) => {
    setEditingOrder(order);
    // 从时间线中提取 ON_THE_WAY 节点的追踪号和承运商
    const onTheWayNode = order.timeline.find(t => t.status === OrderStatus.ON_THE_WAY);
    setFormData({
      id: order.id,
      productName: order.productName,
      customRequirements: order.customRequirements,
      status: order.status,
      orderDate: order.orderDate.split('T')[0],
      productImage: order.productImage || '',
      trackingNumber: onTheWayNode?.trackingNumber || '',
      carrier: onTheWayNode?.carrier || '',
    });
    setIsDialogOpen(true);
  };

  const handleSaveOrder = () => {
    if (!formData.id || !formData.productName) {
      alert('请填写必填字段（订单号、产品名）');
      return;
    }

    try {
      if (editingOrder) {
        // 更新订单基础信息
        updateOrder(formData.id, formData);
        
        // 如果追踪号或承运商发生变化，更新时间线
        const onTheWayNode = editingOrder.timeline.find(t => t.status === OrderStatus.ON_THE_WAY);
        if (onTheWayNode || formData.trackingNumber || formData.carrier) {
          // 获取当前 ON_THE_WAY 节点的日期，如果没有则使用当前订单日期
          const nodeDate = onTheWayNode?.date || formData.orderDate;
          updateTimelineForOrders(
            [formData.id],
            OrderStatus.ON_THE_WAY,
            nodeDate,
            formData.trackingNumber || onTheWayNode?.trackingNumber,
            formData.carrier || onTheWayNode?.carrier
          );
        }
      } else {
        // 创建新订单
        createOrder(formData);
      }
      loadOrders();
      setIsDialogOpen(false);
      handleResetForm();
      alert(editingOrder ? '订单更新成功！' : '订单创建成功！');
    } catch (error) {
      alert('操作失败：' + (error as Error).message);
    }
  };

  const handleDeleteOrder = () => {
    if (!deletingOrderId) return;

    try {
      deleteOrder(deletingOrderId);
      loadOrders();
      setIsDeleteDialogOpen(false);
      setDeletingOrderId(null);
      alert('订单删除成功！');
    } catch (error) {
      alert('删除失败：' + (error as Error).message);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        if (jsonData.length === 0) {
          setUploadMessage({ type: 'error', text: 'Excel文件为空或格式不正确' });
          return;
        }

        if (uploadType === 'basic') {
          // 批量创建订单
          const result = createOrdersFromExcel(jsonData);
          setUploadMessage({
            type: 'success',
            text: `成功导入 ${result.success} 个订单${result.failed.length > 0 ? `，失败 ${result.failed.length} 个` : ''}`,
          });
        } else {
          // 更新时间线节点
          const orderNumbers = jsonData.map(row => (row['订单号'] || row['Order Number'])?.toString().toUpperCase()).filter(Boolean);
          const date = jsonData[0]['处理日期'] || jsonData[0]['完成日期'] || jsonData[0]['取货日期'] || jsonData[0]['运输日期'] || jsonData[0]['送达日期'] || '';
          const trackingNumber = jsonData[0]['本地追踪号'] || jsonData[0]['Tracking Number'];
          const carrier = jsonData[0]['承运商'] || jsonData[0]['Carrier'];

          const statusMap: Record<ExcelUploadType, OrderStatus> = {
            processed: OrderStatus.PROCESSED,
            design: OrderStatus.DESIGN_COMPLETED,
            production: OrderStatus.PRODUCTION_FINISHED,
            picked_up: OrderStatus.PICKED_UP,
            on_the_way: OrderStatus.ON_THE_WAY,
            delivered: OrderStatus.DELIVERED,
            basic: OrderStatus.PROCESSED,
          };

          const result = updateTimelineForOrders(orderNumbers, statusMap[uploadType], date, trackingNumber, carrier);
          setUploadMessage({
            type: 'success',
            text: `成功更新 ${result.success} 个订单${result.failed.length > 0 ? `，失败 ${result.failed.length} 个` : ''}`,
          });
        }

        loadOrders();
        // 重置文件输入
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (error) {
        setUploadMessage({ type: 'error', text: '文件解析失败，请检查格式' });
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleUploadButtonClick = () => {
    if (fileInputRef.current?.files?.[0]) {
      handleFileUpload({ target: fileInputRef.current } as React.ChangeEvent<HTMLInputElement>);
    }
  };

  const downloadTemplate = (type: ExcelUploadType) => {
    const config = getUploadTypeDescription(type);
    const templateData = config.fields.map(field => ({ [field.name]: field.example }));
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `${config.title}_template.xlsx`);
  };

  if (!mounted) return null;

  const uploadTypeInfo = getUploadTypeDescription(uploadType);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* 顶部导航栏 */}
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-slate-950/80 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => router.push('/')}
            className="text-slate-600 dark:text-slate-400"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回查询端
          </Button>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">管理员后台</h1>
          <div className="w-24" /> {/* 占位保持居中 */}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <Tabs defaultValue="upload" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="upload">批量上传</TabsTrigger>
            <TabsTrigger value="orders">订单管理</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-6">
            {/* Excel批量上传区 */}
            <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm dark:bg-slate-900/70">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  批量更新订单状态
                </CardTitle>
                <CardDescription>
                  选择上传类型，下载模板后填写数据并上传
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* 上传类型选择器 */}
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 mb-2">
                    {UPLOAD_GROUPS.map((group) => (
                      <div key={group.title} className={`p-4 rounded-lg border ${group.color}`}>
                        <div className="flex items-center gap-2 mb-2">
                          {group.icon}
                          <h3 className="font-semibold text-sm">{group.title}</h3>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">{group.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {group.types.map((type) => (
                            <Button
                              key={type}
                              variant={uploadType === type ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => {
                                setUploadType(type);
                                setUploadMessage(null);
                              }}
                              className="text-xs"
                            >
                              {EXCEL_UPLOAD_CONFIG[type].label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 当前选中类型的详细信息 */}
                <div className="border-t pt-6">
                  <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 mb-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                          {uploadTypeInfo.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {uploadTypeInfo.description}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadTemplate(uploadType)}
                        className="shrink-0"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        下载模板
                      </Button>
                    </div>

                    {/* 字段说明 */}
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Excel 文件需要包含以下列：</p>
                      <div className="grid gap-2">
                        {uploadTypeInfo.fields.map((field, index) => (
                          <div key={index} className="flex items-start gap-3 text-sm bg-white dark:bg-slate-900 p-2 rounded">
                            {field.required ? (
                              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                            ) : (
                              <div className="h-4 w-4 mt-0.5 shrink-0" />
                            )}
                            <div className="flex-1">
                              <span className="font-medium">{field.name}</span>
                              {!field.required && <span className="text-slate-400 ml-2">(可选)</span>}
                            </div>
                            <span className="text-slate-400 text-xs">示例: {field.example}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 支持的承运商列表 */}
                    {uploadType === 'on_the_way' && (
                      <div className="mt-4 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg p-3">
                        <div className="flex items-start gap-2">
                          <Info className="h-4 w-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-indigo-900 dark:text-indigo-100 mb-1">
                              智能承运商识别
                            </p>
                            <p className="text-xs text-indigo-700 dark:text-indigo-300 mb-1">
                              <span className="font-semibold">支持自动识别：</span>不填写承运商时，系统会根据追踪号格式自动识别
                            </p>
                            <p className="text-xs text-indigo-600 dark:text-indigo-400">
                              <span className="font-semibold">支持承运商：</span>UniUni, GOFO, USPS, FedEx, Royal Mail, Australia Post, Aramex, Dragonfly, Canada Post
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 文件上传区 */}
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    <div className="flex-1">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleFileUpload}
                        className="w-full file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-indigo-900 dark:file:text-indigo-300 text-sm"
                      />
                    </div>
                    <Button
                      onClick={handleUploadButtonClick}
                      disabled={!fileInputRef.current?.files?.[0]}
                      className="shrink-0"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      上传文件
                    </Button>
                  </div>
                  {uploadMessage && (
                    <div className={`p-3 rounded-lg text-sm flex items-start gap-2 ${
                      uploadMessage.type === 'success'
                        ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {uploadMessage.type === 'success' ? (
                        <CheckCircle className="h-5 w-5 mt-0.5 shrink-0" />
                      ) : (
                        <Info className="h-5 w-5 mt-0.5 shrink-0" />
                      )}
                      <span>{uploadMessage.text}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="orders">
            {/* 订单管理区 */}
            <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm dark:bg-slate-900/70">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>订单管理</CardTitle>
                <Button onClick={handleOpenNewDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  新增订单
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b dark:border-slate-700">
                        <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">订单号</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">产品名</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">状态</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">追踪号/承运商</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">下单日期</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                            暂无订单数据
                          </td>
                        </tr>
                      ) : (
                        orders.map((order) => (
                          <tr key={order.id} className="border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{order.id}</td>
                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{order.productName}</td>
                            <td className="py-3 px-4">
                              <Badge className={ORDER_STATUS_INFO[order.status].color}>
                                {ORDER_STATUS_INFO[order.status].label}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-sm">
                              {(() => {
                                const onTheWayNode = order.timeline.find(t => t.status === 'on_the_way');
                                if (!onTheWayNode?.trackingNumber) {
                                  return <span className="text-slate-400 dark:text-slate-500">-</span>;
                                }
                                return (
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1">
                                      <span className="text-slate-700 dark:text-slate-300 font-mono text-xs">{onTheWayNode.trackingNumber}</span>
                                    </div>
                                    {onTheWayNode.carrier && (
                                      <Badge variant="outline" className="text-xs">
                                        {onTheWayNode.carrier}
                                      </Badge>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                              {new Date(order.orderDate).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleOpenEditDialog(order)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setDeletingOrderId(order.id);
                                    setIsDeleteDialogOpen(true);
                                  }}
                                  className="text-red-600 hover:text-red-700 dark:text-red-400"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* 订单编辑对话框 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingOrder ? '编辑订单' : '新增订单'}</DialogTitle>
            <DialogDescription>
              {editingOrder ? '修改订单信息' : '填写订单信息创建新订单'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="orderNumber">订单号 *</Label>
              <Input
                id="orderNumber"
                value={formData.id}
                onChange={(e) => setFormData({ ...formData, id: e.target.value.toUpperCase() })}
                placeholder="ORD123456"
                disabled={!!editingOrder}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="productName">产品名 *</Label>
              <Input
                id="productName"
                value={formData.productName}
                onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                placeholder="定制礼品"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="customRequirements">定制需求</Label>
              <Textarea
                id="customRequirements"
                value={formData.customRequirements}
                onChange={(e) => setFormData({ ...formData, customRequirements: e.target.value })}
                placeholder="请描述定制需求"
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">订单状态</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value as OrderStatus })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ORDER_STATUS_INFO).map(([status, info]) => (
                    <SelectItem key={status} value={status}>
                      {info.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="orderDate">下单日期</Label>
              <Input
                id="orderDate"
                type="date"
                value={formData.orderDate}
                onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="productImage">产品图片URL（可选）</Label>
              <Input
                id="productImage"
                value={formData.productImage}
                onChange={(e) => setFormData({ ...formData, productImage: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="border-t pt-4 mt-4">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">物流追踪信息</p>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="trackingNumber">本地追踪号</Label>
                  <Input
                    id="trackingNumber"
                    value={formData.trackingNumber}
                    onChange={(e) => setFormData({ ...formData, trackingNumber: e.target.value })}
                    placeholder="如：US123456789"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="carrier">承运商</Label>
                  <Input
                    id="carrier"
                    value={formData.carrier}
                    onChange={(e) => setFormData({ ...formData, carrier: e.target.value })}
                    placeholder="如：FedEx, USPS, UniUni（留空则自动识别）"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    提示：留空时系统会根据追踪号格式自动识别承运商
                  </p>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveOrder}>
              <Save className="h-4 w-4 mr-2" />
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除订单</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除订单 {deletingOrderId}，无法恢复。确定要继续吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteOrder} className="bg-red-600 hover:bg-red-700">
              <Trash2 className="h-4 w-4 mr-2" />
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
