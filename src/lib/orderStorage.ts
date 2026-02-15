import { Order, OrderStatus, TimelineNode, detectCarrierByTrackingNumber } from '@/types/order';

const STORAGE_KEY = 'tyu_order_tracking_data';

// 解析日期（支持多种格式：字符串、Excel 序列号、Date 对象）
function parseDate(value: any): string {
  if (!value) {
    return new Date().toISOString();
  }

  // 如果已经是 ISO 字符串格式
  if (typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}/)) {
    return value;
  }

  // 如果是数字（可能是 Excel 序列号）
  if (typeof value === 'number') {
    // Excel 序列号转日期
    // Excel 日期从 1899-12-30 开始（实际上从 1900-01-01，但有个 2 天的偏移）
    // 25569 是 1970-01-01 的 Excel 序列号
    const excelDate = value;
    const jsDate = new Date((excelDate - 25569) * 86400 * 1000);
    return jsDate.toISOString();
  }

  // 如果是 Date 对象
  if (value instanceof Date) {
    return value.toISOString();
  }

  // 如果是字符串，尝试解析
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  // 默认返回当前时间
  return new Date().toISOString();
}

// 获取所有订单
export function getAllOrders(): Order[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading orders from localStorage:', error);
    return [];
  }
}

// 保存订单列表
export function saveOrders(orders: Order[]): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch (error) {
    console.error('Error saving orders to localStorage:', error);
  }
}

// 根据订单号查询订单
export function getOrderByOrderNumber(orderNumber: string): Order | null {
  const orders = getAllOrders();
  return orders.find(order => order.id === orderNumber.toUpperCase()) || null;
}

// 创建新订单
export function createOrder(order: Omit<Order, 'timeline'>): Order {
  const newOrder: Order = {
    ...order,
    id: order.id.toUpperCase(),
    timeline: [],
  };
  
  // 初始化时间线
  newOrder.timeline = initializeTimeline(newOrder.status, newOrder.orderDate);
  
  const orders = getAllOrders();
  orders.push(newOrder);
  saveOrders(orders);
  
  return newOrder;
}

// 更新订单
export function updateOrder(orderNumber: string, updates: Partial<Order>): Order | null {
  const orders = getAllOrders();
  const index = orders.findIndex(o => o.id === orderNumber.toUpperCase());
  
  if (index === -1) return null;
  
  orders[index] = {
    ...orders[index],
    ...updates,
    id: orders[index].id, // 保持原有的ID
  };
  
  // 如果状态改变了，更新时间线
  if (updates.status && updates.status !== orders[index].status) {
    orders[index].timeline = initializeTimeline(updates.status, orders[index].orderDate);
  }
  
  saveOrders(orders);
  return orders[index];
}

// 删除订单
export function deleteOrder(orderNumber: string): boolean {
  const orders = getAllOrders();
  const filteredOrders = orders.filter(order => order.id !== orderNumber.toUpperCase());
  
  if (filteredOrders.length === orders.length) return false;
  
  saveOrders(filteredOrders);
  return true;
}

// 根据状态字符串获取 OrderStatus 枚举
export function parseOrderStatus(statusStr: string): OrderStatus {
  const statusLower = statusStr.toLowerCase();
  
  if (statusLower.includes('processed') || statusLower.includes('处理')) {
    return OrderStatus.PROCESSED;
  }
  if (statusLower.includes('design') || statusLower.includes('设计')) {
    return OrderStatus.DESIGN_COMPLETED;
  }
  if (statusLower.includes('production') || statusLower.includes('生产')) {
    return OrderStatus.PRODUCTION_FINISHED;
  }
  if (statusLower.includes('picked') || statusLower.includes('取货')) {
    return OrderStatus.PICKED_UP;
  }
  if (statusLower.includes('way') || statusLower.includes('运输') || statusLower.includes('on_the_way')) {
    return OrderStatus.ON_THE_WAY;
  }
  if (statusLower.includes('delivered') || statusLower.includes('送达')) {
    return OrderStatus.DELIVERED;
  }
  
  return OrderStatus.PROCESSED; // 默认
}

// 初始化时间线节点
function initializeTimeline(currentStatus: OrderStatus, orderDate: string): TimelineNode[] {
  const timeline: TimelineNode[] = [];
  const statusOrder = [
    OrderStatus.PROCESSED,
    OrderStatus.DESIGN_COMPLETED,
    OrderStatus.PRODUCTION_FINISHED,
    OrderStatus.PICKED_UP,
    OrderStatus.ON_THE_WAY,
    OrderStatus.DELIVERED,
  ];
  
  const currentIndex = statusOrder.indexOf(currentStatus);
  
  // 初始化所有6个时间线节点，未完成的节点不设置日期
  for (let i = 0; i < statusOrder.length; i++) {
    timeline.push({
      status: statusOrder[i],
      date: i <= currentIndex ? orderDate : undefined,
    });
  }
  
  return timeline;
}

// 批量更新订单时间线节点（支持自动创建不存在的订单）
export function updateTimelineForOrders(
  orderNumbers: string[],
  status: OrderStatus,
  date: any,
  trackingNumber?: string,
  carrier?: string
): { success: number; failed: string[] } {
  const orders = getAllOrders();
  let successCount = 0;
  const failedOrders: string[] = [];
  
  // 解析日期
  const parsedDate = parseDate(date);
  
  // 如果没有提供承运商，尝试根据追踪号自动识别
  let finalCarrier = carrier;
  if (!finalCarrier && trackingNumber) {
    finalCarrier = detectCarrierByTrackingNumber(trackingNumber) || undefined;
  }
  
  // 遍历所有要更新的订单号
  orderNumbers.forEach(orderNumber => {
    const upperOrderNumber = orderNumber.toUpperCase();
    
    // 查找订单是否存在
    const existingOrder = orders.find(o => o.id === upperOrderNumber);
    
    if (existingOrder) {
      // 订单存在，更新状态
      const timelineNode = existingOrder.timeline.find(t => t.status === status);
      if (timelineNode) {
        timelineNode.date = parsedDate;
        if (trackingNumber) timelineNode.trackingNumber = trackingNumber;
        if (finalCarrier) timelineNode.carrier = finalCarrier;
        existingOrder.status = status;
        successCount++;
      } else {
        failedOrders.push(orderNumber);
      }
    } else {
      // 订单不存在，自动创建订单
      const newOrder: Order = {
        id: upperOrderNumber,
        productName: 'Custom Gift', // 默认产品名
        customRequirements: '', // 默认为空
        status: status,
        orderDate: parsedDate, // 使用上传的日期作为订单日期
        productImage: '',
        timeline: initializeTimeline(status, parsedDate),
      };
      
      // 更新时间线节点日期
      const timelineNode = newOrder.timeline.find(t => t.status === status);
      if (timelineNode) {
        timelineNode.date = parsedDate;
        if (trackingNumber) timelineNode.trackingNumber = trackingNumber;
        if (finalCarrier) timelineNode.carrier = finalCarrier;
      }
      
      orders.push(newOrder);
      successCount++;
    }
  });
  
  saveOrders(orders);
  return { success: successCount, failed: failedOrders };
}

// 批量创建订单（Excel导入）
export function createOrdersFromExcel(data: any[]): { success: number; failed: string[] } {
  const orders = getAllOrders();
  let successCount = 0;
  const failedOrders: string[] = [];
  
  data.forEach(row => {
    try {
      const orderNumber = row['订单号'] || row['Order Number'];
      if (!orderNumber) {
        failedOrders.push('缺少订单号');
        return;
      }
      
      // 确保订单号是字符串
      const orderNumberStr = String(orderNumber);
      
      // 检查是否已存在
      if (orders.find(o => o.id === orderNumberStr.toUpperCase())) {
        failedOrders.push(`订单 ${orderNumberStr} 已存在`);
        return;
      }
      
      const newOrder: Order = {
        id: orderNumberStr.toUpperCase(),
        productName: row['产品名'] || row['Product Name'] || '',
        customRequirements: row['定制需求'] || row['Custom Requirements'] || '',
        status: parseOrderStatus(row['订单状态'] || row['Status'] || 'processed'),
        orderDate: parseDate(row['下单日期'] || row['Order Date']),
        productImage: row['产品图片'] || row['Product Image'] || '',
        timeline: [],
      };
      
      // 初始化时间线
      newOrder.timeline = initializeTimeline(newOrder.status, newOrder.orderDate);
      
      orders.push(newOrder);
      successCount++;
    } catch (error) {
      failedOrders.push(row['订单号'] || '未知');
    }
  });
  
  saveOrders(orders);
  return { success: successCount, failed: failedOrders };
}
