import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LogOut,
  Store,
  User,
  Image,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Power,
  ShieldCheck,
  Check,
  ChevronRight,
  ExternalLink,
  Zap,
  LayoutDashboard,
  ClipboardList,
  FileSpreadsheet,
  TrendingUp,
  DollarSign,
  Activity,
  ShoppingBag,
  Download,
  Search,
  Calendar,
  Filter,
  ArrowUpRight,
  X,
  Users
} from 'lucide-react';
import api from '../api/axios';
import { formatRupiah } from '../utils/currency';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'restaurants', 'customers', 'users', 'banners', 'flash_sales', 'monitoring_orders', 'reports'

  // Global messages
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dashboard Overview States
  const [dashboardStats, setDashboardStats] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [revenueData, setRevenueData] = useState(null);
  const [revenueLoading, setRevenueLoading] = useState(false);
  const [payoutAmounts, setPayoutAmounts] = useState({});
  const [payoutSubmittingId, setPayoutSubmittingId] = useState(null);

  // Monitoring Orders States
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderRestaurantFilter, setOrderRestaurantFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingOrderStatus, setUpdatingOrderStatus] = useState(false);

  // Laporan / Reports States
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportStartDate, setReportStartDate] = useState(
    (() => {
      const d = new Date();
      return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
    })()
  );
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportRestaurantId, setReportRestaurantId] = useState('');

  // Restaurants management states
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(true);

  // Customers management states
  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(true);

  // US-040 User Management states
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userFormName, setUserFormName] = useState('');
  const [userFormEmail, setUserFormEmail] = useState('');
  const [userFormPassword, setUserFormPassword] = useState('');
  const [userFormRole, setUserFormRole] = useState('customer');
  const [userFormLoading, setUserFormLoading] = useState(false);
  const [userFormError, setUserFormError] = useState('');

  // Banners management states
  const [banners, setBanners] = useState([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [bannerFormTitle, setBannerFormTitle] = useState('');
  const [bannerFormLinkUrl, setBannerFormLinkUrl] = useState('');
  const [bannerFormImageUrl, setBannerFormImageUrl] = useState('');
  const [bannerFormFile, setBannerFormFile] = useState(null);
  const [bannerFormIsActive, setBannerFormIsActive] = useState(true);
  const [bannerFormLoading, setBannerFormLoading] = useState(false);
  const [bannerFormError, setBannerFormError] = useState('');

  // Flash Sales management states
  const [flashSales, setFlashSales] = useState([]);
  const [flashSalesLoading, setFlashSalesLoading] = useState(true);

  // Fetch functions
  const fetchDashboardStats = async () => {
    try {
      setDashboardLoading(true);
      const response = await api.get('/admin/dashboard/stats');
      if (response.data.status === 'success') {
        setDashboardStats(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard statistics.');
    } finally {
      setDashboardLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      setOrdersLoading(true);
      const params = {};
      if (orderStatusFilter) params.status = orderStatusFilter;
      if (orderRestaurantFilter) params.restaurant_id = orderRestaurantFilter;
      if (orderSearch) params.search = orderSearch;

      const response = await api.get('/admin/orders', { params });
      if (response.data.status === 'success') {
        setOrders(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch orders.');
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setError('');
    setSuccess('');
    try {
      setUpdatingOrderStatus(true);
      const response = await api.put(`/admin/orders/${orderId}/status`, { status: newStatus });
      if (response.data.status === 'success') {
        setOrders(orders.map(o => o.id === orderId ? response.data.data : o));
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(response.data.data);
        }
        setSuccess('Order status updated successfully.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to update order status.');
    } finally {
      setUpdatingOrderStatus(false);
    }
  };

  const fetchReports = async () => {
    try {
      setReportLoading(true);
      const params = {
        start_date: reportStartDate,
        end_date: reportEndDate
      };
      if (reportRestaurantId) params.restaurant_id = reportRestaurantId;

      const response = await api.get('/admin/reports', { params });
      if (response.data.status === 'success') {
        setReportData(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to generate report.');
    } finally {
      setReportLoading(false);
    }
  };

  const fetchRevenue = async () => {
    try {
      setRevenueLoading(true);
      const response = await api.get('/admin/revenue');
      if (response.data.status === 'success') {
        setRevenueData(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to fetch revenue and commission data.');
    } finally {
      setRevenueLoading(false);
    }
  };

  const handleRecordPayout = async (restaurantId) => {
    const amount = payoutAmounts[restaurantId];
    if (!amount || Number(amount) <= 0) {
      setError('Enter a payout amount greater than zero.');
      return;
    }

    setError('');
    setSuccess('');
    setPayoutSubmittingId(restaurantId);
    try {
      const response = await api.post(`/admin/restaurants/${restaurantId}/payouts`, { amount });
      if (response.data.status === 'success') {
        setSuccess('Payout recorded. Update the amount only after the transfer is complete.');
        setPayoutAmounts({ ...payoutAmounts, [restaurantId]: '' });
        await fetchRevenue();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to record payout.');
    } finally {
      setPayoutSubmittingId(null);
    }
  };

  const renderTrendChart = () => {
    if (!dashboardStats || !dashboardStats.sales_trend || dashboardStats.sales_trend.length === 0) return null;
    const data = dashboardStats.sales_trend;
    const maxRev = Math.max(...data.map(d => d.revenue), 10);
    const chartWidth = 600;
    const chartHeight = 220;
    const paddingLeft = 60;
    const paddingRight = 20;
    const paddingTop = 30;
    const paddingBottom = 40;

    const graphWidth = chartWidth - paddingLeft - paddingRight;
    const graphHeight = chartHeight - paddingTop - paddingBottom;

    // Calculate coordinates
    const coords = data.map((d, idx) => {
      const x = paddingLeft + (idx / (data.length - 1)) * graphWidth;
      // y increases downwards, so we subtract from bottom
      const y = (chartHeight - paddingBottom) - (d.revenue / maxRev) * graphHeight;
      return { x, y, val: d.revenue, orders: d.orders_count, label: d.label };
    });

    // Generate line path d attribute: M x0 y0 L x1 y1 ...
    const linePath = coords.reduce((acc, c, idx) => {
      return acc + (idx === 0 ? `M ${c.x} ${c.y}` : ` L ${c.x} ${c.y}`);
    }, '');

    // Area path d attribute: starts at line path, goes to bottom-right, then bottom-left, then close
    const areaPath = linePath ? `${linePath} L ${coords[coords.length - 1].x} ${chartHeight - paddingBottom} L ${coords[0].x} ${chartHeight - paddingBottom} Z` : '';

    return (
      <div className="relative bg-[#16171e]/40 border border-white/5 p-6 rounded-3xl backdrop-blur-md">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-orange-400" />
            <h4 className="font-extrabold text-white text-sm uppercase tracking-wider">Weekly Revenue & Order Trends</h4>
          </div>
          <div className="text-[10px] text-gray-400 font-semibold flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span>Revenue (Rp)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>Orders</span>
            </div>
          </div>
        </div>

        <div className="relative">
          <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible">
            <defs>
              <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid lines (horizontal) */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const y = paddingTop + ratio * graphHeight;
              const value = maxRev - ratio * maxRev;
              return (
                <g key={idx}>
                  <line 
                    x1={paddingLeft} 
                    y1={y} 
                    x2={chartWidth - paddingRight} 
                    y2={y} 
                    stroke="rgba(255,255,255,0.05)" 
                    strokeDasharray="4 4" 
                  />
                  <text 
                    x={paddingLeft - 8} 
                    y={y + 4} 
                    fill="rgba(156,163,175,0.6)" 
                    fontSize="9" 
                    textAnchor="end"
                    className="font-semibold"
                  >
                    {formatRupiah(value)}
                  </text>
                </g>
              );
            })}

            {/* Area under the line */}
            <path d={areaPath} fill="url(#chartGrad)" />

            {/* Trend line */}
            <path 
              d={linePath} 
              fill="none" 
              stroke="url(#lineGrad)" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
            />

            {/* Gradients defs for line */}
            <defs>
              <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#f43f5e" />
              </linearGradient>
            </defs>

            {/* Points (Circles) */}
            {coords.map((c, idx) => (
              <g key={idx}>
                {/* Active glow on hover */}
                {hoveredPoint === idx && (
                  <circle 
                    cx={c.x} 
                    cy={c.y} 
                    r="9" 
                    fill="#f97316" 
                    opacity="0.3" 
                    className="animate-ping" 
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r="5"
                  fill="#16171e"
                  stroke={hoveredPoint === idx ? '#ffffff' : '#f97316'}
                  strokeWidth="2.5"
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredPoint(idx)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
                {/* X axis labels */}
                <text
                  x={c.x}
                  y={chartHeight - 12}
                  fill="rgba(156,163,175,0.7)"
                  fontSize="9"
                  textAnchor="middle"
                  className="font-semibold"
                >
                  {c.label.split(',')[0]}
                </text>
              </g>
            ))}
          </svg>

          {/* Interactive Tooltip Card overlay */}
          {hoveredPoint !== null && coords[hoveredPoint] && (
            <div 
              className="absolute bg-[#1e202b]/95 border border-white/10 p-3 rounded-2xl shadow-xl backdrop-blur-xl pointer-events-none text-xs z-30 transition-all duration-150"
              style={{
                left: `${(coords[hoveredPoint].x / chartWidth) * 100}%`,
                top: `${(coords[hoveredPoint].y / chartHeight) * 100 - 32}%`,
                transform: 'translate(-50%, -100%)',
              }}
            >
              <div className="font-bold text-[10px] text-gray-400 mb-1">{coords[hoveredPoint].label}</div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-3 justify-between">
                  <span className="text-gray-400 text-[10px]">Revenue:</span>
                  <span className="font-extrabold text-orange-400">{formatRupiah(coords[hoveredPoint].val)}</span>
                </div>
                <div className="flex items-center gap-3 justify-between">
                  <span className="text-gray-400 text-[10px]">Orders:</span>
                  <span className="font-extrabold text-white">{coords[hoveredPoint].orders} orders</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const handleExportCSV = () => {
    if (!reportData) return;
    const summary = reportData.summary;
    const type = reportRestaurantId ? 'Restaurant_Specific' : 'Global_Platform';
    let csvContent = "data:text/csv;charset=utf-8,";
    
    // Add report header
    csvContent += `SmartFood Platform Report\n`;
    csvContent += `Date Range,${reportStartDate} to ${reportEndDate}\n`;
    csvContent += `Scope,${type}\n\n`;
    
    // Summary Stats
    csvContent += `Summary Statistics\n`;
    csvContent += `Total Orders,${summary.total_orders}\n`;
    csvContent += `Completed Orders,${summary.completed_orders}\n`;
    csvContent += `Cancelled Orders,${summary.cancelled_orders}\n`;
    csvContent += `Gross Sales (Rp),${summary.gross_sales}\n`;
    csvContent += `Promo Discounts (Rp),${summary.discounts}\n`;
    csvContent += `Net Sales (Rp),${summary.net_sales}\n`;
    csvContent += `Delivery Fees (Rp),${summary.delivery_fees}\n`;
    csvContent += `Total Platform Commission (10%) (Rp),${summary.commission}\n`;
    csvContent += `Average Order Value (Rp),${summary.average_order_value}\n\n`;
    
    // Detail table header & data
    if (reportRestaurantId) {
      // Specific restaurant daily log
      csvContent += `Daily Breakdown\n`;
      csvContent += `Date,Total Orders,Completed Orders,Gross Sales (Rp),Discounts (Rp),Platform Commission (10%) (Rp),Net Sales (Rp)\n`;
      reportData.daily_breakdown.forEach(row => {
        csvContent += `${row.order_date},${row.total_orders},${row.completed_orders},${row.gross_sales},${row.discounts},${row.commission},${row.net_sales}\n`;
      });
    } else {
      // Multi restaurant performance summary
      csvContent += `Restaurant Performance Summary\n`;
      csvContent += `Restaurant Name,Category,Total Orders,Completed Orders,Gross Sales (Rp),Discounts (Rp),Platform Commission (10%) (Rp),Net Sales (Rp)\n`;
      reportData.restaurant_breakdown.forEach(row => {
        csvContent += `"${row.name.replace(/"/g, '""')}",${row.category},${row.total_orders},${row.completed_orders},${row.gross_sales},${row.discounts},${row.commission},${row.net_sales}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `smartfood_report_${reportStartDate}_to_${reportEndDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const fetchRestaurants = async () => {
    try {
      setRestaurantsLoading(true);
      const response = await api.get('/admin/restaurants');
      if (response.data.status === 'success') {
        setRestaurants(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch restaurants list.');
    } finally {
      setRestaurantsLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      setCustomersLoading(true);
      const response = await api.get('/admin/customers');
      if (response.data.status === 'success') {
        setCustomers(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch customers list.');
    } finally {
      setCustomersLoading(false);
    }
  };

  const fetchBanners = async () => {
    try {
      setBannersLoading(true);
      const response = await api.get('/admin/banners');
      if (response.data.status === 'success') {
        setBanners(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch promotional banners.');
    } finally {
      setBannersLoading(false);
    }
  };

  const fetchFlashSales = async () => {
    try {
      setFlashSalesLoading(true);
      const response = await api.get('/admin/flash-sales');
      if (response.data.status === 'success') {
        setFlashSales(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch flash sales list.');
    } finally {
      setFlashSalesLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const params = {};
      if (userSearchQuery) params.search = userSearchQuery;
      if (userRoleFilter) params.role = userRoleFilter;

      const response = await api.get('/admin/users', { params });
      if (response.data.status === 'success') {
        setUsers(response.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch users list.');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleUpdateFlashSaleStatus = async (id, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      const response = await api.put(`/admin/flash-sales/${id}/status`, {
        status: nextStatus
      });
      if (response.data.status === 'success') {
        setFlashSales(flashSales.map(fs => fs.id === id ? { ...fs, status: nextStatus } : fs));
        setSuccess(`Flash sale status successfully updated to ${nextStatus}!`);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to update flash sale status.');
    }
  };

  // Trigger loads on tab change
  useEffect(() => {
    if (activeTab === 'dashboard') {
      fetchDashboardStats();
      fetchRestaurants(); // needed for dropdown filters in orders / reports
    }
    if (activeTab === 'restaurants') fetchRestaurants();
    if (activeTab === 'customers') fetchCustomers();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'banners') fetchBanners();
    if (activeTab === 'flash_sales') fetchFlashSales();
    if (activeTab === 'monitoring_orders') {
      fetchOrders();
      fetchRestaurants();
    }
    if (activeTab === 'reports') {
      fetchReports();
      fetchRestaurants();
    }
    if (activeTab === 'revenue') fetchRevenue();
  }, [activeTab]);

  // Restaurant action handlers
  const handleToggleRestaurantStatus = async (id, currentStatus) => {
    setError('');
    setSuccess('');
    try {
      const nextStatus = !currentStatus;
      const response = await api.put(`/admin/restaurants/${id}/status`, {
        is_active: nextStatus
      });
      if (response.data.status === 'success') {
        setRestaurants(restaurants.map(r => r.id === id ? { ...r, is_active: nextStatus } : r));
        setSuccess(`Restaurant is now ${nextStatus ? 'Online' : 'Offline'}!`);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to toggle restaurant status.');
    }
  };

  const handleDeleteRestaurant = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete restaurant "${name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/admin/restaurants/${id}`);
      if (response.data.status === 'success') {
        setRestaurants(restaurants.filter(r => r.id !== id));
        setSuccess('Restaurant deleted successfully!');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to delete restaurant.');
    }
  };

  // Customer action handlers
  const handleDeleteCustomer = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete customer account "${name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/admin/customers/${id}`);
      if (response.data.status === 'success') {
        setCustomers(customers.filter(c => c.id !== id));
        setSuccess('Customer account deleted successfully!');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to delete customer.');
    }
  };

  // User action handlers (US-040)
  const openAddUserModal = () => {
    setEditingUser(null);
    setUserFormName('');
    setUserFormEmail('');
    setUserFormPassword('');
    setUserFormRole('customer');
    setUserFormError('');
    setIsUserModalOpen(true);
  };

  const openEditUserModal = (userObj) => {
    setEditingUser(userObj);
    setUserFormName(userObj.name || '');
    setUserFormEmail(userObj.email || '');
    setUserFormPassword('');
    setUserFormRole(userObj.role || 'customer');
    setUserFormError('');
    setIsUserModalOpen(true);
  };

  const handleUserFormSubmit = async (e) => {
    e.preventDefault();
    setUserFormError('');
    setUserFormLoading(true);

    const payload = {
      name: userFormName,
      email: userFormEmail,
      role: userFormRole,
    };

    if (userFormPassword) {
      payload.password = userFormPassword;
    } else if (!editingUser) {
      setUserFormError('Password is required for new users.');
      setUserFormLoading(false);
      return;
    }

    try {
      if (editingUser) {
        const response = await api.put(`/admin/users/${editingUser.id}`, payload);
        if (response.data.status === 'success') {
          setUsers(users.map(u => u.id === editingUser.id ? response.data.data : u));
          setSuccess('User updated successfully.');
          setIsUserModalOpen(false);
        }
      } else {
        const response = await api.post('/admin/users', payload);
        if (response.data.status === 'success') {
          setUsers([response.data.data, ...users]);
          setSuccess('User created successfully.');
          setIsUserModalOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      setUserFormError(err.response?.data?.message || 'Failed to save user details.');
    } finally {
      setUserFormLoading(false);
    }
  };

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Are you sure you want to permanently delete user "${name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/admin/users/${id}`);
      if (response.data.status === 'success') {
        setUsers(users.filter(u => u.id !== id));
        setSuccess('User account deleted successfully.');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  // Banner action handlers
  const openAddBannerModal = () => {
    setEditingBanner(null);
    setBannerFormTitle('');
    setBannerFormLinkUrl('');
    setBannerFormImageUrl('');
    setBannerFormFile(null);
    setBannerFormIsActive(true);
    setBannerFormError('');
    setIsBannerModalOpen(true);
  };

  const openEditBannerModal = (banner) => {
    setEditingBanner(banner);
    setBannerFormTitle(banner.title || '');
    setBannerFormLinkUrl(banner.link_url || '');
    setBannerFormImageUrl(banner.image_url || '');
    setBannerFormFile(null);
    setBannerFormIsActive(banner.is_active);
    setBannerFormError('');
    setIsBannerModalOpen(true);
  };

  const handleBannerFormSubmit = async (e) => {
    e.preventDefault();
    setBannerFormLoading(true);
    setBannerFormError('');

    const formData = new FormData();
    formData.append('title', bannerFormTitle);
    formData.append('link_url', bannerFormLinkUrl);
    formData.append('is_active', bannerFormIsActive ? '1' : '0');

    if (bannerFormFile) {
      formData.append('image', bannerFormFile);
    } else {
      formData.append('image_url', bannerFormImageUrl);
    }

    try {
      if (editingBanner) {
        // Use POST with _method=PUT or directly hit our POST update handler endpoint
        const response = await api.post(`/admin/banners/${editingBanner.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (response.data.status === 'success') {
          setBanners(banners.map(b => b.id === editingBanner.id ? response.data.data : b));
          setSuccess('Promo banner updated successfully!');
          setIsBannerModalOpen(false);
        }
      } else {
        const response = await api.post('/admin/banners', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (response.data.status === 'success') {
          setBanners([response.data.data, ...banners]);
          setSuccess('Promo banner created successfully!');
          setIsBannerModalOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      setBannerFormError(err.response?.data?.message || 'Failed to submit banner form.');
    } finally {
      setBannerFormLoading(false);
    }
  };

  const handleDeleteBanner = async (id) => {
    if (!window.confirm('Are you sure you want to delete this promo banner?')) return;
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/admin/banners/${id}`);
      if (response.data.status === 'success') {
        setBanners(banners.filter(b => b.id !== id));
        setSuccess('Promo banner deleted successfully!');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to delete promo banner.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0c10] text-gray-200 font-sans relative overflow-hidden flex flex-col md:flex-row">
      {/* Glow decorations */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-gradient-to-br from-orange-600/10 to-transparent rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-gradient-to-tl from-rose-600/10 to-transparent rounded-full blur-[120px] pointer-events-none" />

      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#16171e]/90 backdrop-blur-xl border-b md:border-b-0 md:border-r border-white/5 flex flex-col justify-between shrink-0 relative z-20">
        <div>
          {/* Logo Section */}
          <div className="p-6 border-b border-white/5 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-orange-500 to-rose-500 rounded-xl shadow-lg shadow-orange-500/20">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-500 text-lg tracking-tight">
                SmartFood
              </h1>
              <span className="text-[10px] text-orange-400/80 uppercase tracking-widest font-semibold">Admin Panel</span>
            </div>
          </div>

          {/* Admin Profile Summary */}
          <div className="p-6 border-b border-white/5 bg-white/[0.01]">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-500/20 to-rose-500/20 border border-white/10 flex items-center justify-center text-orange-400 font-bold uppercase">
                {user.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <h4 className="font-bold text-sm truncate text-white">{user.name}</h4>
                <p className="text-xs text-gray-400 truncate">{user.email}</p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-500/10 text-red-400 rounded-full text-[10px] font-semibold border border-red-500/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Super Administrator</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Dashboard Overview</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              onClick={() => setActiveTab('restaurants')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'restaurants'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Store className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Manage Restaurants</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              onClick={() => setActiveTab('customers')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'customers'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <User className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Manage Customers</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'users'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Manage Users</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              onClick={() => setActiveTab('banners')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'banners'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Image className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Manage Banners</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              onClick={() => setActiveTab('flash_sales')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'flash_sales'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Zap className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Approval Flash Sale</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              onClick={() => setActiveTab('monitoring_orders')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'monitoring_orders'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <ClipboardList className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Monitoring Orders</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'reports'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Laporan / Reports</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('revenue')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'revenue'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-semibold">Revenue & Commission</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          </nav>
        </div>

        {/* Sign Out */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={logout}
            className="w-full py-3 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 hover:border-rose-500/30 text-rose-400 hover:text-rose-300 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-6 md:p-8 relative z-10">
        {/* Welcome Section */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-white">System Admin Hub</h2>
            <p className="text-xs text-gray-400 mt-1">Configure active restaurants, manage customer security details, and adjust banners.</p>
          </div>
        </div>

        {/* Global Notifications */}
        {success && (
          <div className="mb-6 flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl text-emerald-400 text-sm shadow-lg animate-fade-in font-medium">
            <Check className="w-5 h-5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl text-rose-400 text-sm shadow-lg animate-fade-in">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <section className="space-y-8">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white uppercase tracking-wider">Dashboard Overview</h3>
              <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">Real-time statistics</span>
            </div>

            {dashboardLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !dashboardStats ? (
              <p className="text-xs text-gray-500 bg-[#16171e]/20 border border-white/5 p-6 rounded-2xl text-center">
                Failed to load dashboard metrics.
              </p>
            ) : (
              <>
                {/* 4 Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Total Revenue Card */}
                  <div className="bg-gradient-to-br from-[#1d1f2b] to-[#16171e] border border-orange-500/20 p-6 rounded-3xl relative overflow-hidden shadow-xl group hover:border-orange-500/40 transition-all">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 rounded-bl-full pointer-events-none group-hover:bg-orange-500/10 transition-all" />
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] text-orange-400 font-extrabold uppercase tracking-widest">Net Revenue</span>
                      <div className="p-2 bg-orange-500/10 text-orange-400 rounded-xl">
                        <DollarSign className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-white">{formatRupiah(dashboardStats.metrics.total_revenue)}</h3>
                    <p className="text-[10px] text-gray-400 mt-1">Total completed order volume</p>
                  </div>

                  {/* Total Orders Card */}
                  <div className="bg-gradient-to-br from-[#1d1f2b] to-[#16171e] border border-rose-500/20 p-6 rounded-3xl relative overflow-hidden shadow-xl group hover:border-rose-500/40 transition-all">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-bl-full pointer-events-none group-hover:bg-rose-500/10 transition-all" />
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] text-rose-400 font-extrabold uppercase tracking-widest">Total Orders</span>
                      <div className="p-2 bg-rose-500/10 text-rose-400 rounded-xl">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-white">{dashboardStats.metrics.total_orders}</h3>
                    <p className="text-[10px] text-gray-400 mt-1">Orders processed on platform</p>
                  </div>

                  {/* Active Restaurants Card */}
                  <div className="bg-gradient-to-br from-[#1d1f2b] to-[#16171e] border border-emerald-500/20 p-6 rounded-3xl relative overflow-hidden shadow-xl group hover:border-emerald-500/40 transition-all">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full pointer-events-none group-hover:bg-emerald-500/10 transition-all" />
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest">Active Restaurants</span>
                      <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
                        <Store className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-white">{dashboardStats.metrics.active_restaurants}</h3>
                    <p className="text-[10px] text-gray-400 mt-1">Online partners available</p>
                  </div>

                  {/* Active Customers Card */}
                  <div className="bg-gradient-to-br from-[#1d1f2b] to-[#16171e] border border-cyan-500/20 p-6 rounded-3xl relative overflow-hidden shadow-xl group hover:border-cyan-500/40 transition-all">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-bl-full pointer-events-none group-hover:bg-cyan-500/10 transition-all" />
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] text-cyan-400 font-extrabold uppercase tracking-widest">Registered Customers</span>
                      <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-xl">
                        <User className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-white">{dashboardStats.metrics.active_customers}</h3>
                    <p className="text-[10px] text-gray-400 mt-1">Customer profiles configured</p>
                  </div>
                </div>

                {/* SVG Revenue Line Chart */}
                {renderTrendChart()}

                {/* Order Status Distribution Progress Bar */}
                <div className="bg-[#16171e]/40 border border-white/5 p-6 rounded-3xl relative overflow-hidden shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Order Status Distribution</h4>
                    <span className="text-[10px] text-gray-400 font-semibold">Volume split</span>
                  </div>
                  <div className="space-y-4">
                    <div className="flex h-3 w-full bg-white/5 rounded-full overflow-hidden">
                      {Object.entries(dashboardStats.status_distribution).map(([status, count]) => {
                        const total = Object.values(dashboardStats.status_distribution).reduce((a, b) => a + b, 0) || 1;
                        const percentage = (count / total) * 100;
                        if (percentage === 0) return null;

                        const colors = {
                          pending: 'bg-gray-500',
                          preparing: 'bg-purple-500',
                          ready: 'bg-amber-500',
                          on_delivery: 'bg-cyan-500',
                          completed: 'bg-emerald-500',
                          cancelled: 'bg-rose-500'
                        };

                        return (
                          <div 
                            key={status} 
                            style={{ width: `${percentage}%` }}
                            className={`${colors[status] || 'bg-blue-500'} h-full transition-all`}
                            title={`${status.replace('_', ' ')}: ${count} (${percentage.toFixed(1)}%)`}
                          />
                        );
                      })}
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                      {Object.entries(dashboardStats.status_distribution).map(([status, count]) => {
                        const colorsText = {
                          pending: 'text-gray-400',
                          preparing: 'text-purple-400',
                          ready: 'text-amber-400',
                          on_delivery: 'text-cyan-400',
                          completed: 'text-emerald-400',
                          cancelled: 'text-rose-400'
                        };
                        return (
                          <div key={status} className="bg-black/20 p-2.5 rounded-xl border border-white/[0.02] flex items-center justify-between text-[10px]">
                            <span className="capitalize font-semibold text-gray-400">{status.replace('_', ' ')}</span>
                            <span className={`font-bold ${colorsText[status] || 'text-white'}`}>{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Slices of Data: Top Restaurants and Best Sellers */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Top Restaurants */}
                  <div className="bg-[#16171e]/40 border border-white/5 p-6 rounded-3xl shadow-xl space-y-4">
                    <h4 className="font-extrabold text-white text-xs uppercase tracking-wider border-b border-white/5 pb-3 flex items-center gap-1.5">
                      <Store className="w-4 h-4 text-orange-400" />
                      Top Performing Partners
                    </h4>
                    <div className="space-y-3">
                      {dashboardStats.top_restaurants.map((rest, index) => (
                        <div key={rest.id} className="flex items-center justify-between bg-black/10 p-3 rounded-2xl border border-white/[0.02]">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-black text-orange-500/80 w-4">#{index + 1}</span>
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center text-orange-400 font-bold uppercase shrink-0">
                              {rest.image_url ? (
                                <img src={rest.image_url} alt={rest.name} className="w-full h-full object-cover" />
                              ) : rest.name.charAt(0)}
                            </div>
                            <div>
                              <h5 className="font-bold text-xs text-white truncate max-w-[150px]">{rest.name}</h5>
                              <span className="text-[10px] text-gray-500">{rest.category} • {rest.orders_count} orders</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-black text-xs text-orange-400">{formatRupiah(rest.total_sales)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Best Selling Dishes */}
                  <div className="bg-[#16171e]/40 border border-white/5 p-6 rounded-3xl shadow-xl space-y-4">
                    <h4 className="font-extrabold text-white text-xs uppercase tracking-wider border-b border-white/5 pb-3 flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-orange-400" />
                      Best Selling Dishes
                    </h4>
                    <div className="space-y-3">
                      {dashboardStats.best_sellers.map((item, index) => (
                        <div key={item.id} className="flex items-center justify-between bg-black/10 p-3 rounded-2xl border border-white/[0.02]">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-black text-rose-500/80 w-4">#{index + 1}</span>
                            <div>
                              <h5 className="font-bold text-xs text-white truncate max-w-[180px]">{item.name}</h5>
                              <span className="text-[10px] text-gray-500">{formatRupiah(item.price)} unit price</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-black text-xs text-white">{item.total_qty} sold</div>
                            <span className="text-[9px] text-gray-400">{formatRupiah(item.total_sales)} sales</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recent Activities */}
                <div className="bg-[#16171e]/40 border border-white/5 p-6 rounded-3xl shadow-xl space-y-4">
                  <h4 className="font-extrabold text-white text-xs uppercase tracking-wider border-b border-white/5 pb-3 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-orange-400" />
                    Recent Order Activity
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="text-gray-500 border-b border-white/5 text-[9px] uppercase tracking-wider font-bold">
                          <th className="pb-3">Order ID</th>
                          <th className="pb-3">Time</th>
                          <th className="pb-3">Customer</th>
                          <th className="pb-3">Restaurant</th>
                          <th className="pb-3">Total Amount</th>
                          <th className="pb-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardStats.recent_orders.map(order => (
                          <tr key={order.id} className="border-b border-white/5 hover:bg-white/[0.01]">
                            <td className="py-3 font-semibold text-gray-400">#{order.id}</td>
                            <td className="py-3 text-gray-500">{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                            <td className="py-3 font-bold text-white">{order.user?.name || 'Customer'}</td>
                            <td className="py-3 text-gray-300">{order.restaurant?.name || 'Restaurant'}</td>
                            <td className="py-3 font-bold text-orange-400">{formatRupiah(order.grand_total)}</td>
                            <td className="py-3 text-right">
                              <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border uppercase tracking-wider ${
                                order.status === 'completed' 
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                  : order.status === 'cancelled'
                                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                  : 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                              }`}>
                                {order.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {activeTab === 'revenue' && (
          <section className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-white uppercase tracking-wider">Revenue & Commission</h3>
              <p className="text-xs text-gray-400 mt-1">Ringkasan transaksi selesai untuk semua restoran. Ongkir tidak termasuk komisi.</p>
            </div>

            {revenueLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : revenueData ? (
              <>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                  {[
                    ['Pendapatan kotor', revenueData.summary.gross_sales, 'text-white'],
                    ['Komisi platform (10%)', revenueData.summary.platform_commission, 'text-orange-400'],
                    ['Hak pendapatan restoran', revenueData.summary.restaurant_earnings, 'text-emerald-400'],
                    ['Saldo belum dicairkan', revenueData.summary.pending_payout, 'text-amber-400'],
                    ['Total sudah dicairkan', revenueData.summary.paid_out, 'text-sky-400'],
                    ['Potongan promo', revenueData.summary.discounts, 'text-rose-400'],
                    ['Pesanan selesai', revenueData.summary.completed_orders, 'text-white', true],
                  ].map(([label, amount, color, isCount]) => (
                    <div key={label} className="bg-[#16171e]/60 border border-white/5 rounded-2xl p-5">
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">{label}</p>
                      <p className={`text-xl font-black mt-2 ${color}`}>
                        {isCount ? amount || 0 : formatRupiah(amount || 0)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                  <div className="p-5 border-b border-white/5">
                    <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Saldo per restoran</h4>
                    <p className="text-[10px] text-gray-500 mt-1">Catat pencairan hanya setelah transfer eksternal berhasil.</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                          <th className="p-4">Restoran</th>
                          <th className="p-4">Pendapatan kotor</th>
                          <th className="p-4 text-orange-400">Komisi platform</th>
                          <th className="p-4">Hak restoran</th>
                          <th className="p-4 text-sky-400">Sudah dicairkan</th>
                          <th className="p-4 text-amber-400">Belum dicairkan</th>
                          <th className="p-4">Catat pencairan (Rp)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {revenueData.restaurants.map((restaurant) => (
                          <tr key={restaurant.id} className="border-b border-white/5 text-gray-300">
                            <td className="p-4 font-bold text-white">{restaurant.name}</td>
                            <td className="p-4">{formatRupiah(restaurant.gross_sales)}</td>
                            <td className="p-4 text-orange-400">{formatRupiah(restaurant.platform_commission)}</td>
                            <td className="p-4 text-emerald-400">{formatRupiah(restaurant.restaurant_earnings)}</td>
                            <td className="p-4 text-sky-400">{formatRupiah(restaurant.paid_out)}</td>
                            <td className="p-4 text-amber-400 font-bold">{formatRupiah(restaurant.pending_payout)}</td>
                            <td className="p-4">
                              <div className="flex min-w-[220px] gap-2">
                                <input
                                  type="number"
                                  min="0.01"
                                  max={restaurant.pending_payout}
                                  step="0.01"
                                  value={payoutAmounts[restaurant.id] || ''}
                                  onChange={(event) => setPayoutAmounts({
                                    ...payoutAmounts,
                                    [restaurant.id]: event.target.value,
                                  })}
                                  placeholder="Jumlah"
                                  className="w-28 px-3 py-2 bg-[#1e202b] border border-white/10 rounded-lg text-white"
                                />
                                <button
                                  onClick={() => handleRecordPayout(restaurant.id)}
                                  disabled={payoutSubmittingId === restaurant.id || restaurant.pending_payout <= 0}
                                  className="px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg font-bold disabled:opacity-40"
                                >
                                  {payoutSubmittingId === restaurant.id ? '...' : 'Catat'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {revenueData.restaurants.length === 0 && (
                          <tr>
                            <td colSpan="7" className="p-8 text-center text-gray-500">Belum ada data restoran.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="bg-[#16171e]/40 border border-white/5 rounded-2xl p-5 text-xs text-gray-400">
                  Setiap Rp100.000 nilai makanan menghasilkan komisi platform Rp10.000 dan bagian restoran Rp90.000.
                  Potongan promo mengurangi saldo restoran; biaya pengiriman tidak masuk perhitungan pembagian.
                </div>
              </>
            ) : null}
          </section>
        )}

        {/* Monitoring Orders Tab */}
        {activeTab === 'monitoring_orders' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <h3 className="text-base font-bold text-white uppercase tracking-wider">Order Monitoring</h3>
              
              {/* Filters Panel */}
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                {/* Search box */}
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search ID/Customer..."
                    className="pl-9 pr-4 py-2 bg-[#16171e]/60 border border-white/5 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 w-full sm:w-48"
                  />
                </div>

                {/* Restaurant Dropdown */}
                <select
                  value={orderRestaurantFilter}
                  onChange={(e) => setOrderRestaurantFilter(e.target.value)}
                  className="px-3 py-2 bg-[#16171e]/60 border border-white/5 rounded-xl text-xs text-gray-300 focus:outline-none focus:border-orange-500/50"
                >
                  <option value="">All Restaurants</option>
                  {restaurants.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>

                {/* Status Dropdown */}
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-[#16171e]/60 border border-white/5 rounded-xl text-xs text-gray-300 focus:outline-none focus:border-orange-500/50"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready</option>
                  <option value="on_delivery">On Delivery</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                <button
                  onClick={fetchOrders}
                  className="p-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl text-white transition-all text-xs font-semibold"
                  title="Apply Filters"
                >
                  <Filter className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {ordersLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : orders.length === 0 ? (
              <p className="text-xs text-gray-500 bg-[#16171e]/20 border border-white/5 p-6 rounded-2xl text-center">
                No orders match your filter criteria.
              </p>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Order ID</th>
                        <th className="p-4">Placed At</th>
                        <th className="p-4">Customer Details</th>
                        <th className="p-4">Restaurant</th>
                        <th className="p-4">Total Price</th>
                        <th className="p-4">Payment</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(order => (
                        <tr key={order.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                          <td className="p-4 font-bold text-gray-400">#{order.id}</td>
                          <td className="p-4">{new Date(order.created_at).toLocaleString()}</td>
                          <td className="p-4">
                            <div className="font-semibold text-white">{order.user?.name || 'Deleted Account'}</div>
                            <div className="text-[10px] text-gray-500">{order.user?.email || 'N/A'}</div>
                          </td>
                          <td className="p-4 font-semibold text-gray-200">{order.restaurant?.name || 'Deleted Partner'}</td>
                          <td className="p-4 font-black text-orange-400">{formatRupiah(order.grand_total)}</td>
                          <td className="p-4 text-[10px] text-gray-400 font-semibold">{order.payment_method}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border uppercase tracking-wider ${
                              order.status === 'completed' 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : order.status === 'cancelled'
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                : order.status === 'pending'
                                ? 'bg-gray-500/10 text-gray-400 border-white/10'
                                : order.status === 'preparing'
                                ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                : order.status === 'ready'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                            }`}>
                              {order.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => setSelectedOrder(order)}
                              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white rounded-xl text-[10px] font-bold transition-all"
                            >
                              View Detail
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Laporan / Reports Tab */}
        {activeTab === 'reports' && (
          <section className="space-y-6">
            <h3 className="text-base font-bold text-white uppercase tracking-wider">System Reports Generator</h3>

            {/* Date Filters & Scope */}
            <div className="bg-[#16171e]/60 border border-white/5 p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-end gap-4">
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Start Date</label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">End Date</label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Restaurant Scope</label>
                  <select
                    value={reportRestaurantId}
                    onChange={(e) => setReportRestaurantId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
                  >
                    <option value="">Global Platform (All)</option>
                    {restaurants.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="w-full md:w-auto flex gap-3">
                <button
                  onClick={fetchReports}
                  disabled={reportLoading}
                  className="flex-1 md:flex-initial px-5 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-orange-500/10 flex items-center justify-center gap-1.5"
                >
                  {reportLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    'Generate Report'
                  )}
                </button>

                {reportData && (
                  <button
                    onClick={handleExportCSV}
                    className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                )}
              </div>
            </div>

            {/* Generated Report Output */}
            {reportLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !reportData ? (
              <div className="text-center bg-[#16171e]/20 border border-white/5 p-12 rounded-3xl">
                <FileSpreadsheet className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h4 className="text-white font-bold mb-1">Generate Sales Report</h4>
                <p className="text-gray-400 text-xs">Pick a date range and partner scope above to output financial breakdown logs.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Financial Summary KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="bg-[#16171e]/60 border border-white/5 p-4 rounded-2xl">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Gross Sales</span>
                    <h4 className="text-base font-black text-white mt-1">{formatRupiah(reportData.summary.gross_sales)}</h4>
                  </div>
                  <div className="bg-[#16171e]/60 border border-white/5 p-4 rounded-2xl">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Promo Discounts</span>
                    <h4 className="text-base font-black text-rose-400 mt-1">{formatRupiah(reportData.summary.discounts)}</h4>
                  </div>
                  <div className="bg-[#16171e]/60 border border-white/5 p-4 rounded-2xl">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Net Sales</span>
                    <h4 className="text-base font-black text-emerald-400 mt-1">{formatRupiah(reportData.summary.net_sales)}</h4>
                  </div>
                  <div className="bg-[#16171e]/60 border border-white/5 p-4 rounded-2xl border-orange-500/20 shadow-lg shadow-orange-500/5">
                    <span className="text-[9px] text-orange-400 font-extrabold uppercase tracking-wider">Platform Commission (10%)</span>
                    <h4 className="text-base font-black text-orange-400 mt-1">{formatRupiah(reportData.summary.commission)}</h4>
                  </div>
                  <div className="bg-[#16171e]/60 border border-white/5 p-4 rounded-2xl col-span-2 lg:col-span-1">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Completed Orders (AOV)</span>
                    <h4 className="text-base font-black text-white mt-1">
                      {reportData.summary.completed_orders} <span className="text-[10px] text-gray-500 font-normal">({formatRupiah(reportData.summary.average_order_value)})</span>
                    </h4>
                  </div>
                </div>

                {/* Detail Breakdown Tables */}
                {reportRestaurantId ? (
                  /* Restaurant Daily breakdown */
                  <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                    <div className="p-5 border-b border-white/5 flex items-center justify-between">
                      <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Daily performance logs</h4>
                      <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/20 rounded-full">ACTIVE SCOPE</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                            <th className="p-4">Date</th>
                            <th className="p-4">Total Orders</th>
                            <th className="p-4">Completed Orders</th>
                            <th className="p-4">Gross Sales</th>
                            <th className="p-4">Discounts</th>
                            <th className="p-4 text-orange-400">Commission (10%)</th>
                            <th className="p-4 text-right">Net Sales</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.daily_breakdown.map(row => (
                            <tr key={row.order_date} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                              <td className="p-4 font-bold text-white">{new Date(row.order_date).toLocaleDateString([], { dateStyle: 'medium' })}</td>
                              <td className="p-4">{row.total_orders}</td>
                              <td className="p-4">{row.completed_orders}</td>
                              <td className="p-4">{formatRupiah(row.gross_sales)}</td>
                              <td className="p-4 text-rose-400">-{formatRupiah(row.discounts)}</td>
                              <td className="p-4 text-orange-400 font-bold">{formatRupiah(row.commission)}</td>
                              <td className="p-4 text-right font-black text-white">{formatRupiah(row.net_sales)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  /* Restaurant Comparison Breakdown */
                  <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                    <div className="p-5 border-b border-white/5 flex items-center justify-between">
                      <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Restaurant performance summary</h4>
                      <span className="text-[9px] text-gray-400 font-bold uppercase">Ranked by revenue</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                            <th className="p-4">Restaurant</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Total Orders</th>
                            <th className="p-4">Completed Orders</th>
                            <th className="p-4">Gross Sales</th>
                            <th className="p-4">Discounts</th>
                            <th className="p-4 text-orange-400">Commission (10%)</th>
                            <th className="p-4 text-right">Net Sales</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.restaurant_breakdown.map(row => (
                            <tr key={row.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                              <td className="p-4 font-bold text-white">{row.name}</td>
                              <td className="p-4">
                                <span className="px-2 py-0.5 bg-orange-500/10 border border-orange-500/20 text-orange-400 rounded-full font-bold text-[9px] uppercase">
                                  {row.category}
                                </span>
                              </td>
                              <td className="p-4">{row.total_orders}</td>
                              <td className="p-4">{row.completed_orders}</td>
                              <td className="p-4">{formatRupiah(row.gross_sales)}</td>
                              <td className="p-4 text-rose-400">-{formatRupiah(row.discounts)}</td>
                              <td className="p-4 text-orange-400 font-bold">{formatRupiah(row.commission)}</td>
                              <td className="p-4 text-right font-black text-white">{formatRupiah(row.net_sales)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Restaurants Tab */}
        {activeTab === 'restaurants' && (
          <section className="space-y-6">
            <h3 className="text-base font-bold text-white uppercase tracking-wider">Restaurants List</h3>

            {restaurantsLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : restaurants.length === 0 ? (
              <p className="text-xs text-gray-500 bg-[#16171e]/20 border border-white/5 p-6 rounded-2xl text-center">
                No restaurants are registered in the platform database.
              </p>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Restaurant</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Owner Account</th>
                        <th className="p-4">System Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {restaurants.map(rest => (
                        <tr key={rest.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center text-orange-400 font-bold uppercase shrink-0">
                                {rest.image_url ? (
                                  <img src={rest.image_url} alt={rest.name} className="w-full h-full object-cover" />
                                ) : rest.name.charAt(0)}
                              </div>
                              <div>
                                <h4 className="font-extrabold text-white text-sm">{rest.name}</h4>
                                <span className="text-[10px] text-gray-500 mt-0.5 block">★ {Number(rest.rating || 0).toFixed(1)} Rating</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-0.5 bg-orange-500/10 border border-orange-500/20 text-orange-400 rounded-full font-bold text-[10px] uppercase">
                              {rest.category}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="text-gray-300 font-semibold">{rest.owner?.name || 'No Owner'}</div>
                            <div className="text-gray-500 text-[10px] mt-0.5">{rest.owner?.email || 'N/A'}</div>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border uppercase tracking-wider ${
                              rest.is_active 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}>
                              {rest.is_active ? 'Active / Online' : 'Inactive / Offline'}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleToggleRestaurantStatus(rest.id, rest.is_active)}
                                className={`p-2 rounded-xl border transition-all ${
                                  rest.is_active 
                                    ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20 text-rose-400' 
                                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20 text-emerald-400'
                                }`}
                                title={rest.is_active ? "Mark Inactive" : "Mark Active"}
                              >
                                <Power className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteRestaurant(rest.id, rest.name)}
                                className="p-2 bg-white/5 hover:bg-white/10 border border-white/5 text-rose-400 hover:text-rose-300 rounded-xl"
                                title="Delete Restaurant"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Customers Tab */}
        {activeTab === 'customers' && (
          <section className="space-y-6">
            <h3 className="text-base font-bold text-white uppercase tracking-wider">Customer Accounts</h3>

            {customersLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : customers.length === 0 ? (
              <p className="text-xs text-gray-500 bg-[#16171e]/20 border border-white/5 p-6 rounded-2xl text-center">
                No customer accounts have registered in the database.
              </p>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Customer</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Authentication Source</th>
                        <th className="p-4">Joined Date</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map(cust => (
                        <tr key={cust.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-tr from-orange-500/10 to-rose-500/10 border border-white/5 flex items-center justify-center text-orange-400 font-bold uppercase shrink-0">
                                {cust.avatar ? (
                                  <img src={cust.avatar} alt={cust.name} className="w-full h-full object-cover" />
                                ) : cust.name.charAt(0)}
                              </div>
                              <span className="font-extrabold text-white text-sm">{cust.name}</span>
                            </div>
                          </td>
                          <td className="p-4 font-medium">{cust.email}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                              cust.google_id 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                            }`}>
                              {cust.google_id ? 'Google Verified Connection' : 'Standard Password Account'}
                            </span>
                          </td>
                          <td className="p-4 text-gray-500">{new Date(cust.created_at).toLocaleDateString()}</td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleDeleteCustomer(cust.id, cust.name)}
                              className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-rose-400 hover:text-rose-300 transition-colors"
                              title="Delete Customer Account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Manage Users Tab (US-040) */}
        {activeTab === 'users' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">User Management</h3>
                <p className="text-xs text-gray-400 mt-1">Create, edit, search, and manage all system account credentials and roles.</p>
              </div>
              <button
                onClick={openAddUserModal}
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl text-xs font-semibold text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Plus className="w-4 h-4" /> Add New User
              </button>
            </div>

            {/* Filters Bar */}
            <div className="flex flex-col md:flex-row gap-4 bg-[#16171e]/40 border border-white/5 p-4 rounded-2xl">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search user name or email..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all"
                />
              </div>

              <div className="flex gap-3">
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-xs text-gray-400 font-bold focus:outline-none focus:border-orange-500/50 appearance-none min-w-[120px]"
                >
                  <option value="">All Roles</option>
                  <option value="customer">Customer</option>
                  <option value="restaurant">Restaurant Owner</option>
                  <option value="admin">Administrator</option>
                </select>

                <button
                  onClick={fetchUsers}
                  className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <Filter className="w-4 h-4" /> Apply Filters
                </button>
              </div>
            </div>

            {usersLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : users.length === 0 ? (
              <p className="text-xs text-gray-500 bg-[#16171e]/20 border border-white/5 p-6 rounded-2xl text-center">
                No users matched your search criteria.
              </p>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">User</th>
                        <th className="p-4">Email Address</th>
                        <th className="p-4">Account Role</th>
                        <th className="p-4">Created Date</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => (
                        <tr key={u.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-orange-500/10 to-rose-500/10 border border-white/5 flex items-center justify-center text-orange-400 font-extrabold uppercase shrink-0">
                                {u.name.charAt(0)}
                              </div>
                              <span className="font-extrabold text-white text-sm">{u.name}</span>
                            </div>
                          </td>
                          <td className="p-4 font-semibold">{u.email}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${
                              u.role === 'admin' 
                                ? 'bg-rose-500/15 text-rose-400 border-rose-500/25' 
                                : u.role === 'restaurant'
                                ? 'bg-orange-500/15 text-orange-400 border-orange-500/25'
                                : 'bg-blue-500/15 text-blue-400 border-blue-500/25'
                            }`}>
                              {u.role === 'restaurant' ? 'Restaurant Owner' : u.role}
                            </span>
                          </td>
                          <td className="p-4 text-gray-500">{new Date(u.created_at).toLocaleDateString()}</td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => openEditUserModal(u)}
                                className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-colors cursor-pointer"
                                title="Edit User Account"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u.id, u.name)}
                                disabled={u.id === user.id}
                                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                                  u.id === user.id 
                                    ? 'opacity-40 cursor-not-allowed bg-white/5 text-gray-500' 
                                    : 'bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 hover:text-rose-300'
                                }`}
                                title={u.id === user.id ? "Cannot delete yourself" : "Delete User Account"}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Banners Tab */}
        {activeTab === 'banners' && (
          <section className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-white uppercase tracking-wider">Promotional Banners</h3>
              <button
                onClick={openAddBannerModal}
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl text-xs font-semibold text-white transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Banner
              </button>
            </div>

            {bannersLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : banners.length === 0 ? (
              <div className="text-center bg-[#16171e]/40 border border-white/5 p-12 rounded-3xl">
                <Image className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h4 className="text-white font-bold mb-1">No Promo Banners Configured</h4>
                <p className="text-gray-400 text-xs mb-4">Add scrolling promotional slide banner images to display at the top of the customer app.</p>
                <button
                  onClick={openAddBannerModal}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-white border border-white/5 transition-all"
                >
                  Create Your First Banner
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {banners.map(banner => (
                  <div 
                    key={banner.id} 
                    className="bg-[#16171e]/60 border border-white/5 rounded-3xl overflow-hidden shadow-xl flex flex-col justify-between"
                  >
                    <div className="h-40 overflow-hidden relative bg-black/40">
                      <img src={banner.image_url} alt={banner.title || 'Promo Banner'} className="w-full h-full object-cover" />
                      <div className="absolute top-4 right-4 flex gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${
                          banner.is_active 
                            ? 'bg-emerald-500/90 text-white border-emerald-500' 
                            : 'bg-gray-500/90 text-white border-gray-500'
                        }`}>
                          {banner.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 space-y-4">
                      <div>
                        <h4 className="font-extrabold text-white text-base truncate">{banner.title || 'Untitled Banner Slide'}</h4>
                        {banner.link_url && (
                          <a 
                            href={banner.link_url} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="text-[10px] text-orange-400 hover:underline flex items-center gap-1 mt-1 font-semibold"
                          >
                            <ExternalLink className="w-3 h-3" /> Link: {banner.link_url}
                          </a>
                        )}
                      </div>

                      <div className="flex gap-3 pt-3 border-t border-white/5">
                        <button
                          onClick={() => openEditBannerModal(banner)}
                          className="flex-1 py-2 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteBanner(banner.id)}
                          className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                          title="Delete Banner"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Flash Sales Tab */}
        {activeTab === 'flash_sales' && (
          <section className="space-y-6">
            <h3 className="text-base font-bold text-white uppercase tracking-wider">Approval Flash Sales</h3>

            {flashSalesLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : flashSales.length === 0 ? (
              <p className="text-xs text-gray-500 bg-[#16171e]/20 border border-white/5 p-6 rounded-2xl text-center">
                No flash sales have been submitted.
              </p>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Restaurant</th>
                        <th className="p-4">Dish Name</th>
                        <th className="p-4">Regular Price</th>
                        <th className="p-4">Flash Sale Price</th>
                        <th className="p-4">Duration</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {flashSales.map(sale => (
                        <tr key={sale.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                          <td className="p-4 font-bold text-white">{sale.restaurant?.name || 'N/A'}</td>
                          <td className="p-4">{sale.menu_item?.name || 'Deleted Item'}</td>
                          <td className="p-4 text-gray-500">{formatRupiah(sale.menu_item?.price || 0)}</td>
                          <td className="p-4 font-extrabold text-orange-400">{formatRupiah(sale.flash_sale_price)}</td>
                          <td className="p-4">
                            <span className="block">{new Date(sale.start_time).toLocaleString()}</span>
                            <span className="block text-gray-500 text-[10px] mt-0.5">to {new Date(sale.end_time).toLocaleString()}</span>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border uppercase tracking-wider ${
                              sale.status === 'approved' 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : sale.status === 'rejected'
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}>
                              {sale.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            {sale.status === 'pending' ? (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => handleUpdateFlashSaleStatus(sale.id, 'approved')}
                                  className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl text-[10px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
                                  title="Approve Flash Sale"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleUpdateFlashSaleStatus(sale.id, 'rejected')}
                                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-[10px] font-bold text-rose-400 hover:text-rose-300 transition-colors"
                                  title="Reject Flash Sale"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-500 font-semibold italic">Processed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Banner CRUD Modal */}
      {isBannerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[#16171e] border border-white/5 p-6 rounded-3xl shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              {editingBanner ? 'Edit Promo Banner' : 'Create Promo Banner'}
              <Image className="w-4 h-4 text-orange-400" />
            </h3>

            {bannerFormError && (
              <div className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl text-rose-400 text-xs">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{bannerFormError}</span>
              </div>
            )}

            <form onSubmit={handleBannerFormSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Banner Title
                </label>
                <input
                  type="text"
                  value={bannerFormTitle}
                  onChange={(e) => setBannerFormTitle(e.target.value)}
                  placeholder="e.g. 50% Off Your First Sushi Order!"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Link Destination URL (Optional)
                </label>
                <input
                  type="text"
                  value={bannerFormLinkUrl}
                  onChange={(e) => setBannerFormLinkUrl(e.target.value)}
                  placeholder="e.g. https://google.com or route link"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Upload Banner Image File
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setBannerFormFile(e.target.files[0])}
                    className="w-full text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-white/5 file:text-white hover:file:bg-white/10 file:cursor-pointer"
                  />
                </div>

                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-white/5"></div>
                  <span className="flex-shrink mx-4 text-gray-500 text-[10px] uppercase font-bold tracking-widest">OR</span>
                  <div className="flex-grow border-t border-white/5"></div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Image URL Link
                  </label>
                  <input
                    type="text"
                    value={bannerFormImageUrl}
                    onChange={(e) => setBannerFormImageUrl(e.target.value)}
                    disabled={!!bannerFormFile}
                    placeholder="e.g. https://images.unsplash.com/photo-..."
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="bannerFormIsActive"
                  checked={bannerFormIsActive}
                  onChange={(e) => setBannerFormIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-white/5 bg-[#1e202b]/60 text-orange-500 focus:ring-0 focus:ring-offset-0"
                />
                <label htmlFor="bannerFormIsActive" className="text-xs text-gray-300 font-semibold select-none cursor-pointer">
                  Banner is active and visible to customers
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button
                  type="submit"
                  disabled={bannerFormLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 cursor-pointer"
                >
                  {bannerFormLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingBanner ? 'Save Changes' : 'Create Banner'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsBannerModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white font-bold rounded-xl text-xs transition-all active:scale-95 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User CRUD Modal (US-040) */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[#16171e] border border-white/5 p-6 rounded-3xl shadow-2xl relative">
            
            {/* Close button */}
            <button 
              onClick={() => setIsUserModalOpen(false)}
              className="absolute top-4 right-4 p-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-full transition-all animate-none cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              {editingUser ? 'Edit User Details' : 'Register New User Account'}
              <Users className="w-4 h-4 text-orange-400" />
            </h3>

            {userFormError && (
              <div className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl text-rose-400 text-xs">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{userFormError}</span>
              </div>
            )}

            <form onSubmit={handleUserFormSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={userFormName}
                  onChange={(e) => setUserFormName(e.target.value)}
                  placeholder="e.g. Alice Carter"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={userFormEmail}
                  onChange={(e) => setUserFormEmail(e.target.value)}
                  placeholder="e.g. alice@example.com"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Password {editingUser && '(leave blank to keep current)'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={userFormPassword}
                  onChange={(e) => setUserFormPassword(e.target.value)}
                  placeholder={editingUser ? "••••••••" : "Minimum 6 characters"}
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Account Role
                </label>
                <select
                  value={userFormRole}
                  onChange={(e) => setUserFormRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50 transition-all text-xs appearance-none font-bold"
                >
                  <option value="customer" className="bg-[#16171e]">Customer</option>
                  <option value="restaurant" className="bg-[#16171e]">Restaurant Owner</option>
                  <option value="admin" className="bg-[#16171e]">Administrator</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button
                  type="submit"
                  disabled={userFormLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 cursor-pointer"
                >
                  {userFormLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingUser ? 'Save Changes' : 'Create Account'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white font-bold rounded-xl text-xs transition-all active:scale-95 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#16171e] border border-white/10 p-6 rounded-3xl shadow-2xl relative my-8">
            
            {/* Close Button */}
            <button 
              onClick={() => setSelectedOrder(null)}
              className="absolute top-4 right-4 p-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-full transition-all"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="border-b border-white/5 pb-4 mb-4">
              <span className="text-[10px] text-orange-400 font-extrabold uppercase tracking-widest">Order Detail Info</span>
              <h3 className="text-lg font-black text-white flex items-center gap-2 mt-1">
                Order #{selectedOrder.id}
                <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border uppercase tracking-wider ${
                  selectedOrder.status === 'completed' 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : selectedOrder.status === 'cancelled'
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    : 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                }`}>
                  {selectedOrder.status}
                </span>
              </h3>
              <p className="text-[10px] text-gray-500 mt-1">Placed on {new Date(selectedOrder.created_at).toLocaleString()}</p>
            </div>

            {/* Core Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 text-xs">
              {/* Customer details */}
              <div className="bg-black/20 p-4 rounded-2xl border border-white/[0.02]">
                <h4 className="font-extrabold text-white text-[10px] uppercase tracking-wider mb-2 text-orange-400">Customer Details</h4>
                <div className="space-y-1 text-gray-300">
                  <div><span className="text-gray-500">Name:</span> {selectedOrder.user?.name || 'Deleted Account'}</div>
                  <div><span className="text-gray-500">Email:</span> {selectedOrder.user?.email || 'N/A'}</div>
                  <div><span className="text-gray-500">Delivery Address:</span> {selectedOrder.delivery_address}</div>
                </div>
              </div>

              {/* Restaurant details */}
              <div className="bg-black/20 p-4 rounded-2xl border border-white/[0.02]">
                <h4 className="font-extrabold text-white text-[10px] uppercase tracking-wider mb-2 text-orange-400">Restaurant Details</h4>
                <div className="space-y-1 text-gray-300">
                  <div><span className="text-gray-500">Name:</span> {selectedOrder.restaurant?.name || 'Deleted Partner'}</div>
                  <div><span className="text-gray-500">Category:</span> {selectedOrder.restaurant?.category || 'N/A'}</div>
                  <div><span className="text-gray-500">Restaurant Address:</span> {selectedOrder.restaurant?.address || 'N/A'}</div>
                </div>
              </div>
            </div>

            {/* Order Items Table */}
            <div className="bg-black/20 rounded-2xl border border-white/[0.02] overflow-hidden mb-6 text-xs">
              <div className="p-3 bg-white/[0.02] border-b border-white/5 font-bold text-[10px] text-gray-400 uppercase tracking-wider">
                Cart Items
              </div>
              <div className="p-4 space-y-3">
                {selectedOrder.order_items?.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">{item.menu_item?.name || 'Deleted Item'}</div>
                      <div className="text-[10px] text-gray-500">{formatRupiah(item.price)} x {item.quantity}</div>
                    </div>
                    <span className="font-bold text-gray-300">{formatRupiah(Number(item.price) * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pricing details & Status controls */}
            <div className="flex flex-col md:flex-row gap-6 items-start justify-between text-xs pt-4 border-t border-white/5">
              {/* Cost summary */}
              <div className="w-full md:w-64 space-y-1.5 text-gray-400">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-white">{formatRupiah(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.promo_code && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount ({selectedOrder.promo_code}):</span>
                    <span>-{formatRupiah(selectedOrder.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee:</span>
                  <span className="font-semibold text-white">{formatRupiah(selectedOrder.delivery_fee)}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-orange-400 pt-1.5 border-t border-white/5">
                  <span>Grand Total:</span>
                  <span>{formatRupiah(selectedOrder.grand_total)}</span>
                </div>
                <div className="text-[10px] text-gray-500 pt-1">
                  Payment Method: <span className="font-semibold text-gray-400">{selectedOrder.payment_method}</span>
                </div>
              </div>

              {/* Status Update (Admin override) */}
              <div className="w-full md:w-64 bg-white/[0.01] border border-white/5 p-4 rounded-2xl space-y-3">
                <h5 className="font-extrabold text-white text-[10px] uppercase tracking-wider text-orange-400">Admin Controls</h5>
                
                <div>
                  <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">Modify Order Status</label>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) => handleUpdateOrderStatus(selectedOrder.id, e.target.value)}
                    disabled={updatingOrderStatus}
                    className="w-full px-3 py-2 bg-[#1e202b]/60 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:border-orange-500/50"
                  >
                    <option value="pending">Pending</option>
                    <option value="preparing">Preparing</option>
                    <option value="ready">Ready</option>
                    <option value="on_delivery">On Delivery</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                
                <p className="text-[9px] text-gray-500 leading-normal">
                  * Note: Overriding status triggers real-time customer and restaurant delivery pipeline updates.
                </p>
              </div>
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
