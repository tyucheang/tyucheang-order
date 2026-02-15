// 订单状态枚举
export enum OrderStatus {
  PROCESSED = 'processed', // 订单已处理
  DESIGN_COMPLETED = 'design_completed', // 设计已完成
  PRODUCTION_FINISHED = 'production_finished', // 生产已完成
  PICKED_UP = 'picked_up', // 货代已取货
  ON_THE_WAY = 'on_the_way', // 当地单号已生成（运输中）
  DELIVERED = 'delivered', // 已派送完成
}

// 订单状态显示信息
export const ORDER_STATUS_INFO: Record<OrderStatus, { label: string; color: string }> = {
  [OrderStatus.PROCESSED]: { label: '订单已处理', color: 'bg-blue-100 text-blue-700' },
  [OrderStatus.DESIGN_COMPLETED]: { label: '设计已完成', color: 'bg-purple-100 text-purple-700' },
  [OrderStatus.PRODUCTION_FINISHED]: { label: '生产已完成', color: 'bg-purple-100 text-purple-700' },
  [OrderStatus.PICKED_UP]: { label: '货代已取货', color: 'bg-yellow-100 text-yellow-700' },
  [OrderStatus.ON_THE_WAY]: { label: '运输中', color: 'bg-yellow-100 text-yellow-700' },
  [OrderStatus.DELIVERED]: { label: '已送达', color: 'bg-green-100 text-green-700' },
};

// 时间线节点定义
export type TimelineNode = {
  status: OrderStatus;
  date?: string; // 节点完成日期
  trackingNumber?: string; // 本地追踪号（仅运输中需要）
  carrier?: string; // 承运商（仅运输中需要）
};

// 订单基础信息
export type Order = {
  id: string; // 订单号
  productName: string; // 产品名
  customRequirements: string; // 定制需求
  status: OrderStatus; // 订单状态
  orderDate: string; // 下单日期
  productImage?: string; // 产品图片（可选）
  timeline: TimelineNode[]; // 时间线节点
};

// Excel上传类型
export type ExcelUploadType =
  | 'basic' // 基础订单信息
  | 'processed' // 订单已处理
  | 'design' // 设计已完成
  | 'production' // 生产已完成
  | 'picked_up' // 货代已取货
  | 'on_the_way' // 当地单号已生成
  | 'delivered'; // 已派送完成

// Excel上传配置
export const EXCEL_UPLOAD_CONFIG: Record<ExcelUploadType, { label: string; headers: string[] }> = {
  basic: {
    label: '基础订单信息',
    headers: ['订单号', '产品名', '定制需求', '订单状态', '下单日期', '产品图片'],
  },
  processed: {
    label: '订单已处理',
    headers: ['订单号', '处理日期'],
  },
  design: {
    label: '设计已完成',
    headers: ['订单号', '完成日期'],
  },
  production: {
    label: '生产已完成',
    headers: ['订单号', '完成日期'],
  },
  picked_up: {
    label: '货代已取货',
    headers: ['订单号', '取货日期'],
  },
  on_the_way: {
    label: '当地单号已生成',
    headers: ['订单号', '运输日期', '本地追踪号', '承运商'],
  },
  delivered: {
    label: '已派送完成',
    headers: ['订单号', '送达日期'],
  },
};

// 承运商追踪网址配置（跨境电商常用最后一公里派送商）
export const CARRIER_TRACKING_URLS: Record<string, string> = {
  // 最后一公里派送商
  'UniUni': 'https://uniuni.top/track?number={number}',
  'uniuni': 'https://uniuni.top/track?number={number}',
  'GOFO': 'https://track.gofo.ca/{number}',
  'gofo': 'https://track.gofo.ca/{number}',
  'USPS': 'https://tools.usps.com/go/TrackConfirmAction.action?tLabels={number}',
  'usps': 'https://tools.usps.com/go/TrackConfirmAction.action?tLabels={number}',
  'FedEx': 'https://www.fedex.com/apps/fedextrack/?action=track&trackingnumber={number}',
  'fedex': 'https://www.fedex.com/apps/fedextrack/?action=track&trackingnumber={number}',
  'Royal Mail': 'https://www.royalmail.com/track-your-item#/tracking-results/{number}',
  'royal mail': 'https://www.royalmail.com/track-your-item#/tracking-results/{number}',
  'Australia Post': 'https://auspost.com.au/mypackage/track.html#/tracking-details/{number}',
  'australia post': 'https://auspost.com.au/mypackage/track.html#/tracking-details/{number}',
  'Aramex': 'https://www.aramex.com/track/results?ShipmentNumber={number}',
  'aramex': 'https://www.aramex.com/track/results?ShipmentNumber={number}',
  'Dragonfly': 'https://www.dragonflydelivery.com/tracking/{number}',
  'dragonfly': 'https://www.dragonflydelivery.com/tracking/{number}',
  'Canada Post': 'https://www.canadapost-postescanada.ca/track-rep-en-ca#/details/{number}',
  'canada post': 'https://www.canadapost-postescanada.ca/track-rep-en-ca#/details/{number}',
  
  // 其他常见承运商
  'UPS': 'https://www.ups.com/track?loc=en_US&tracknum={number}',
  'ups': 'https://www.ups.com/track?loc=en_US&tracknum={number}',
  'DHL': 'https://www.dhl.com/us-en/home/tracking.html?track-id={number}',
  'dhl': 'https://www.dhl.com/us-en/home/tracking.html?track-id={number}',
  'DHL Express': 'https://www.dhl.com/us-en/home/tracking.html?track-id={number}',
  'TNT': 'https://www.tnt.com/express/en-us/site/tracking.html?searchType=con&cons={number}',
  'tnt': 'https://www.tnt.com/express/en-us/site/tracking.html?searchType=con&cons={number}',
};

// 获取承运商追踪网址
export function getCarrierTrackingUrl(carrier: string, trackingNumber: string): string | null {
  if (!carrier || !trackingNumber) return null;
  
  // 查找承运商（忽略大小写）
  const urlTemplate = Object.keys(CARRIER_TRACKING_URLS).find(
    key => key.toLowerCase() === carrier.toLowerCase()
  );
  
  if (!urlTemplate) return null;
  
  // 替换追踪号占位符
  return CARRIER_TRACKING_URLS[urlTemplate].replace(/{number}/g, trackingNumber);
}

// 根据运单号格式自动识别承运商
export function detectCarrierByTrackingNumber(trackingNumber: string): string | null {
  if (!trackingNumber) return null;
  
  const trimmed = trackingNumber.trim().toUpperCase();
  
  // USPS: 22位数字，通常以94开头
  if (/^94\d{20}$/.test(trimmed) || /^\d{22}$/.test(trimmed)) {
    return 'USPS';
  }
  
  // FedEx: 12位或15位数字
  if (/^\d{12}$/.test(trimmed) || /^\d{15}$/.test(trimmed)) {
    return 'FedEx';
  }
  
  // Royal Mail: 2字母+9数字+2字母 (如 AB123456789GB) 或 13位数字
  if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(trimmed)) {
    return 'Royal Mail';
  }
  
  // Canada Post: 2字母+9数字+2字母 (如 AB123456789CA) 或 16位数字
  if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(trimmed) && trimmed.endsWith('CA')) {
    return 'Canada Post';
  }
  if (/^\d{16}$/.test(trimmed)) {
    return 'Canada Post';
  }
  
  // Australia Post: 13位数字或类似 Royal Mail 格式但以 AU 结尾
  if (/^\d{13}$/.test(trimmed)) {
    return 'Australia Post';
  }
  if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(trimmed) && trimmed.endsWith('AU')) {
    return 'Australia Post';
  }
  
  // UniUni: 通常是11-12位数字，以1开头
  if (/^1\d{10,11}$/.test(trimmed)) {
    return 'UniUni';
  }
  
  // GOFO: 通常是10-12位数字
  if (/^\d{10,12}$/.test(trimmed)) {
    return 'GOFO';
  }
  
  // Dragonfly: 通常是10-12位数字
  if (/^\d{10,12}$/.test(trimmed)) {
    return 'Dragonfly';
  }
  
  // Aramex: 10-14位数字
  if (/^\d{10,14}$/.test(trimmed)) {
    return 'Aramex';
  }
  
  // UPS: 18位字符（包含字母和数字），通常以1Z开头
  if (/^1Z[A-Z0-9]{16}$/.test(trimmed)) {
    return 'UPS';
  }
  
  // DHL: 10-11位数字
  if (/^\d{10,11}$/.test(trimmed)) {
    return 'DHL';
  }
  
  // TNT: 9位数字
  if (/^\d{9}$/.test(trimmed)) {
    return 'TNT';
  }
  
  return null;
}
