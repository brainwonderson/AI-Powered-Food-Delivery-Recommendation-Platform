import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LogOut, 
  User, 
  Mail, 
  UtensilsCrossed, 
  Star, 
  MapPin, 
  Clock, 
  Store, 
  Plus, 
  Eye, 
  Edit2,
  Trash2,
  TrendingUp, 
  DollarSign, 
  ShoppingBag, 
  AlertCircle, 
  Sparkles, 
  Power,
  ChevronRight,
  ShieldCheck,
  Coffee,
  LayoutGrid,
  Tag,
  Zap,
  Brain,
  MessageSquare
} from 'lucide-react';
import api from '../api/axios';
import { formatRupiah } from '../utils/currency';

const RestaurantDashboard = () => {
  const { user, setUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'menu', 'categories', 'orders', 'promos', 'flash_sales', 'analytics'
  
  // Local restaurant states derived from the user context
  const restaurant = user?.restaurant || null;
  const [restaurantActive, setRestaurantActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Orders and Sales states for US-019
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [revenueSummary, setRevenueSummary] = useState(null);
  const [revenueLoading, setRevenueLoading] = useState(true);

  // Menu items CRUD state for US-020 (Unconditional Hook)
  const [menuItems, setMenuItems] = useState([]);

  // Categories states for US-021
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryFormName, setCategoryFormName] = useState('');
  const [categoryFormLoading, setCategoryFormLoading] = useState(false);
  const [categoryFormError, setCategoryFormError] = useState('');

  // Promos states for US-024
  const [promos, setPromos] = useState([]);
  const [promosLoading, setPromosLoading] = useState(true);
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);
  const [promoFormCode, setPromoFormCode] = useState('');
  const [promoFormType, setPromoFormType] = useState('percentage');
  const [promoFormValue, setPromoFormValue] = useState('');
  const [promoFormMinOrder, setPromoFormMinOrder] = useState('');
  const [promoFormIsActive, setPromoFormIsActive] = useState(true);
  const [promoFormLoading, setPromoFormLoading] = useState(false);
  const [promoFormError, setPromoFormError] = useState('');

  // Flash Sales states for US-025
  const [flashSales, setFlashSales] = useState([]);
  const [flashSalesLoading, setFlashSalesLoading] = useState(true);
  const [isFlashSaleModalOpen, setIsFlashSaleModalOpen] = useState(false);
  const [editingFlashSale, setEditingFlashSale] = useState(null);
  const [flashSaleFormMenuItemId, setFlashSaleFormMenuItemId] = useState('');
  const [flashSaleFormPrice, setFlashSaleFormPrice] = useState('');
  const [flashSaleFormStartTime, setFlashSaleFormStartTime] = useState('');
  const [flashSaleFormEndTime, setFlashSaleFormEndTime] = useState('');
  const [flashSaleFormError, setFlashSaleFormError] = useState('');
  const [flashSaleFormLoading, setFlashSaleFormLoading] = useState(false);

  // Restaurant Profile Edit states
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileFormName, setProfileFormName] = useState('');
  const [profileFormDescription, setProfileFormDescription] = useState('');
  const [profileFormCategory, setProfileFormCategory] = useState('');
  const [profileFormAddress, setProfileFormAddress] = useState('');
  const [profileFormLatitude, setProfileFormLatitude] = useState('');
  const [profileFormLongitude, setProfileFormLongitude] = useState('');
  const [profileFormImageFile, setProfileFormImageFile] = useState(null);
  const [profileFormImagePreview, setProfileFormImagePreview] = useState('');
  const [profileLocationLoading, setProfileLocationLoading] = useState(false);
  const [profileFormLoading, setProfileFormLoading] = useState(false);
  const [profileFormError, setProfileFormError] = useState('');

  useEffect(() => {
    if (!profileFormImageFile) return undefined;

    const previewUrl = URL.createObjectURL(profileFormImageFile);
    setProfileFormImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [profileFormImageFile]);

  const openEditProfileModal = () => {
    if (!restaurant) return;
    setProfileFormName(restaurant.name || '');
    setProfileFormDescription(restaurant.description || '');
    setProfileFormCategory(restaurant.category || '');
    setProfileFormAddress(restaurant.address || '');
    setProfileFormLatitude(restaurant.latitude ?? '');
    setProfileFormLongitude(restaurant.longitude ?? '');
    setProfileFormImageFile(null);
    setProfileFormImagePreview(restaurant.image_url || '');
    setProfileFormError('');
    setIsProfileModalOpen(true);
  };

  const handleSetRestaurantLocation = () => {
    setProfileFormError('');
    if (!navigator.geolocation) {
      setProfileFormError('Browser ini tidak mendukung akses lokasi. Masukkan koordinat secara manual.');
      return;
    }

    setProfileLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setProfileFormLatitude(String(coords.latitude));
        setProfileFormLongitude(String(coords.longitude));
        setProfileLocationLoading(false);
      },
      (error) => {
        console.error('Unable to get restaurant location:', error);
        setProfileFormError('Lokasi tidak dapat diakses. Izinkan akses lokasi atau masukkan koordinat secara manual.');
        setProfileLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleProfileFormSubmit = async (e) => {
    e.preventDefault();
    setProfileFormError('');
    setProfileFormLoading(true);

    const formData = new FormData();
    formData.append('name', profileFormName);
    formData.append('description', profileFormDescription || '');
    formData.append('category', profileFormCategory);
    formData.append('address', profileFormAddress);
    formData.append('latitude', profileFormLatitude);
    formData.append('longitude', profileFormLongitude);

    if (profileFormImageFile) {
      formData.append('image', profileFormImageFile);
    }

    try {
      const response = await api.post('/restaurant/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (response.data.status === 'success') {
        const updatedRestaurant = response.data.data;
        const updatedUser = { ...user, restaurant: updatedRestaurant };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setSuccess('Restaurant profile updated successfully!');
        setIsProfileModalOpen(false);
      }
    } catch (err) {
      console.error(err);
      setProfileFormError(err.response?.data?.message || 'Failed to update restaurant profile.');
    } finally {
      setProfileFormLoading(false);
    }
  };

  // AI Review Analysis states for US-030
  const [reviewsList, setReviewsList] = useState([]);
  const [reviewsSummary, setReviewsSummary] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  const fetchReviews = async () => {
    try {
      setReviewsLoading(true);
      const response = await api.get('/restaurant/reviews');
      if (response.data.status === 'success') {
        setReviewsList(response.data.data.reviews);
        setReviewsSummary(response.data.data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch restaurant reviews:", err);
    } finally {
      setReviewsLoading(false);
    }
  };

  // AI Advisor States for US-027, US-028, US-029
  const [salesPrediction, setSalesPrediction] = useState(null);
  const [salesPredictionLoading, setSalesPredictionLoading] = useState(true);
  const [stockPrediction, setStockPrediction] = useState([]);
  const [stockPredictionLoading, setStockPredictionLoading] = useState(true);
  const [menuRecommendations, setMenuRecommendations] = useState([]);
  const [menuRecommendationsLoading, setMenuRecommendationsLoading] = useState(true);
  const [aiSubTab, setAiSubTab] = useState('sales');

  const fetchSalesPrediction = async () => {
    try {
      setSalesPredictionLoading(true);
      const response = await api.get('/restaurant/ai/sales-prediction');
      if (response.data.status === 'success') {
        setSalesPrediction(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch sales prediction:", err);
    } finally {
      setSalesPredictionLoading(false);
    }
  };

  const fetchStockPrediction = async () => {
    try {
      setStockPredictionLoading(true);
      const response = await api.get('/restaurant/ai/stock-prediction');
      if (response.data.status === 'success') {
        setStockPrediction(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch stock prediction:", err);
    } finally {
      setStockPredictionLoading(false);
    }
  };

  const fetchMenuRecommendations = async () => {
    try {
      setMenuRecommendationsLoading(true);
      const response = await api.get('/restaurant/ai/menu-recommendations');
      if (response.data.status === 'success') {
        setMenuRecommendations(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch menu recommendations:", err);
    } finally {
      setMenuRecommendationsLoading(false);
    }
  };

  const handleAddRecommendedMenuItem = async (recommendation) => {
    setError('');
    setSuccess('');
    try {
      let categoryId = categories[0]?.id || 1;
      const matchedCategory = categories.find(c => c.name.toLowerCase() === recommendation.category.toLowerCase());
      if (matchedCategory) {
        categoryId = matchedCategory.id;
      }

      const formData = new FormData();
      formData.append('name', recommendation.name);
      formData.append('description', recommendation.description);
      formData.append('price', recommendation.recommended_price);
      formData.append('category_id', categoryId);
      formData.append('is_available', 1);

      const response = await api.post('/restaurant/menu-items', formData);
      if (response.data.status === 'success') {
        const newItem = response.data.data;
        setMenuItems([...menuItems, newItem]);
        setSuccess(`Recommended dish "${recommendation.name}" added to your menu!`);
        setMenuRecommendations(menuRecommendations.filter(r => r.name !== recommendation.name));
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to add recommended menu item.');
    }
  };

  useEffect(() => {
    if (activeTab === 'ai_advisor' && restaurant) {
      fetchSalesPrediction();
      fetchStockPrediction();
      fetchMenuRecommendations();
    }
    if (activeTab === 'reviews' && restaurant) {
      fetchReviews();
    }
  }, [activeTab, restaurant]);

  const fetchCategories = async () => {
    try {
      const response = await api.get('/restaurant/categories');
      if (response.data.status === 'success') {
        setCategories(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchPromos = async () => {
    try {
      setPromosLoading(true);
      const response = await api.get('/restaurant/promos');
      if (response.data.status === 'success') {
        setPromos(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch promos:", err);
    } finally {
      setPromosLoading(false);
    }
  };

  const fetchFlashSales = async () => {
    try {
      setFlashSalesLoading(true);
      const response = await api.get('/restaurant/flash-sales');
      if (response.data.status === 'success') {
        setFlashSales(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch flash sales:", err);
    } finally {
      setFlashSalesLoading(false);
    }
  };

  useEffect(() => {
    if (restaurant) {
      setMenuItems(restaurant.menu_items || []);
      fetchCategories();
      fetchPromos();
      fetchFlashSales();
      fetchRevenueSummary();
    }
  }, [restaurant]);

  const fetchOrders = async () => {
    try {
      const response = await api.get('/restaurant/orders');
      if (response.data.status === 'success') {
        setOrders(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch restaurant orders:", err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const fetchRevenueSummary = async () => {
    try {
      setRevenueLoading(true);
      const response = await api.get('/restaurant/revenue');
      if (response.data.status === 'success') {
        setRevenueSummary(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch restaurant revenue:', err);
      setError(err.response?.data?.message || 'Failed to fetch revenue summary.');
    } finally {
      setRevenueLoading(false);
    }
  };

  useEffect(() => {
    if (restaurant) {
      setRestaurantActive(!!restaurant.is_active);
      fetchOrders();
    }
  }, [restaurant]);

  const handleToggleStatus = async () => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const nextStatus = !restaurantActive;
      const response = await api.put('/restaurant/status', { is_active: nextStatus });
      
      if (response.data.status === 'success') {
        setRestaurantActive(nextStatus);
        setSuccess(`Restaurant is now ${nextStatus ? 'Online' : 'Offline'}!`);
        
        // Update user object in local storage to persist the role session
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          if (parsedUser.restaurant) {
            parsedUser.restaurant.is_active = nextStatus ? 1 : 0;
            localStorage.setItem('user', JSON.stringify(parsedUser));
          }
        }
      } else {
        setError('Failed to update restaurant status.');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Error updating status.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    setError('');
    setSuccess('');
    setUpdatingOrderId(orderId);
    try {
      const response = await api.put(`/orders/${orderId}/status`, { status: nextStatus });
      if (response.data.status === 'success') {
        setSuccess(`Order #${orderId} status successfully updated to ${nextStatus}.`);
        fetchOrders();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Menu Item CRUD States for US-020
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategory, setFormCategory] = useState('Main Course');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formImageFile, setFormImageFile] = useState(null);
  const [formIsAvailable, setFormIsAvailable] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormDescription('');
    setFormPrice('');
    setFormCategory(categories.length > 0 ? categories[0].name : 'Main Course');
    setFormImageUrl('');
    setFormImageFile(null);
    setFormIsAvailable(true);
    setFormError('');
    setIsModalOpen(true);
  };

  // Category CRUD Handlers for US-021
  const openAddCategoryModal = () => {
    setEditingCategory(null);
    setCategoryFormName('');
    setCategoryFormError('');
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat) => {
    setEditingCategory(cat);
    setCategoryFormName(cat.name || '');
    setCategoryFormError('');
    setIsCategoryModalOpen(true);
  };

  const handleCategoryFormSubmit = async (e) => {
    e.preventDefault();
    setCategoryFormError('');
    setCategoryFormLoading(true);

    try {
      if (editingCategory) {
        // Edit category
        const response = await api.put(`/restaurant/categories/${editingCategory.id}`, {
          name: categoryFormName
        });
        if (response.data.status === 'success') {
          const updatedCat = response.data.data;
          setCategories(categories.map(c => c.id === editingCategory.id ? updatedCat : c));
          
          // Cascade update local menu items
          const oldName = editingCategory.name;
          const newName = updatedCat.name;
          setMenuItems(menuItems.map(item => item.category === oldName ? { ...item, category: newName } : item));

          setSuccess(`Category renamed to "${newName}" successfully!`);
          setIsCategoryModalOpen(false);
        }
      } else {
        // Add category
        const response = await api.post('/restaurant/categories', {
          name: categoryFormName
        });
        if (response.data.status === 'success') {
          const newCat = response.data.data;
          setCategories([...categories, newCat]);
          setSuccess(`Category "${categoryFormName}" created successfully!`);
          setIsCategoryModalOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      if (err.response?.data?.errors) {
        const errorMessages = Object.values(err.response.data.errors).flat().join(' ');
        setCategoryFormError(errorMessages || 'Failed to save category.');
      } else {
        setCategoryFormError(err.response?.data?.message || 'Failed to save category.');
      }
    } finally {
      setCategoryFormLoading(false);
    }
  };

  const handleDeleteCategory = async (catId, catName) => {
    if (!window.confirm(`Are you sure you want to delete category "${catName}"? This will set all dishes in this category to "Uncategorized".`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/restaurant/categories/${catId}`);
      if (response.data.status === 'success') {
        setCategories(categories.filter(c => c.id !== catId));
        setMenuItems(menuItems.map(item => item.category === catName ? { ...item, category: 'Uncategorized' } : item));
        setSuccess('Category deleted successfully!');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to delete category.');
    }
  };

  // Promo CRUD Handlers for US-024
  const openAddPromoModal = () => {
    setEditingPromo(null);
    setPromoFormCode('');
    setPromoFormType('percentage');
    setPromoFormValue('');
    setPromoFormMinOrder('');
    setPromoFormIsActive(true);
    setPromoFormError('');
    setIsPromoModalOpen(true);
  };

  const openEditPromoModal = (promo) => {
    setEditingPromo(promo);
    setPromoFormCode(promo.code || '');
    setPromoFormType(promo.discount_type || 'percentage');
    setPromoFormValue(promo.discount_value || '');
    setPromoFormMinOrder(promo.min_order_amount || '');
    setPromoFormIsActive(!!promo.is_active);
    setPromoFormError('');
    setIsPromoModalOpen(true);
  };

  const handlePromoFormSubmit = async (e) => {
    e.preventDefault();
    setPromoFormError('');
    setPromoFormLoading(true);

    const payload = {
      code: promoFormCode.toUpperCase(),
      discount_type: promoFormType,
      discount_value: parseFloat(promoFormValue),
      min_order_amount: parseFloat(promoFormMinOrder || 0),
      is_active: promoFormIsActive
    };

    try {
      if (editingPromo) {
        const response = await api.put(`/restaurant/promos/${editingPromo.id}`, payload);
        if (response.data.status === 'success') {
          const updated = response.data.data;
          setPromos(promos.map(p => p.id === editingPromo.id ? updated : p));
          setSuccess(`Promo "${promoFormCode}" updated successfully!`);
          setIsPromoModalOpen(false);
        }
      } else {
        const response = await api.post('/restaurant/promos', payload);
        if (response.data.status === 'success') {
          const newPromo = response.data.data;
          setPromos([newPromo, ...promos]);
          setSuccess(`Promo "${promoFormCode}" created successfully!`);
          setIsPromoModalOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      if (err.response?.data?.errors) {
        const errorMessages = Object.values(err.response.data.errors).flat().join(' ');
        setPromoFormError(errorMessages || 'Failed to save promo.');
      } else {
        setPromoFormError(err.response?.data?.message || 'Failed to save promo.');
      }
    } finally {
      setPromoFormLoading(false);
    }
  };

  const handleDeletePromo = async (promoId, promoCode) => {
    if (!window.confirm(`Are you sure you want to delete promo "${promoCode}"?`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/restaurant/promos/${promoId}`);
      if (response.data.status === 'success') {
        setPromos(promos.filter(p => p.id !== promoId));
        setSuccess('Promo deleted successfully!');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to delete promo.');
    }
  };

  // Flash Sale CRUD Handlers for US-025
  const openAddFlashSaleModal = () => {
    setEditingFlashSale(null);
    setFlashSaleFormMenuItemId(menuItems.length > 0 ? menuItems[0].id : '');
    setFlashSaleFormPrice('');
    setFlashSaleFormStartTime('');
    setFlashSaleFormEndTime('');
    setFlashSaleFormError('');
    setIsFlashSaleModalOpen(true);
  };

  const openEditFlashSaleModal = (sale) => {
    setEditingFlashSale(sale);
    setFlashSaleFormMenuItemId(sale.menu_item_id || '');
    setFlashSaleFormPrice(sale.flash_sale_price || '');
    const formatDateTime = (dtStr) => {
      if (!dtStr) return '';
      const d = new Date(dtStr);
      const tzoffset = d.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(d.getTime() - tzoffset)).toISOString().slice(0, 16);
      return localISOTime;
    };
    setFlashSaleFormStartTime(formatDateTime(sale.start_time));
    setFlashSaleFormEndTime(formatDateTime(sale.end_time));
    setFlashSaleFormError('');
    setIsFlashSaleModalOpen(true);
  };

  const handleFlashSaleFormSubmit = async (e) => {
    e.preventDefault();
    setFlashSaleFormError('');
    setFlashSaleFormLoading(true);

    const payload = {
      menu_item_id: parseInt(flashSaleFormMenuItemId),
      flash_sale_price: parseFloat(flashSaleFormPrice),
      start_time: flashSaleFormStartTime,
      end_time: flashSaleFormEndTime
    };

    try {
      if (editingFlashSale) {
        const response = await api.put(`/restaurant/flash-sales/${editingFlashSale.id}`, payload);
        if (response.data.status === 'success') {
          const updated = response.data.data;
          setFlashSales(flashSales.map(fs => fs.id === editingFlashSale.id ? updated : fs));
          setSuccess('Flash sale updated successfully!');
          setIsFlashSaleModalOpen(false);
        }
      } else {
        const response = await api.post('/restaurant/flash-sales', payload);
        if (response.data.status === 'success') {
          const newSale = response.data.data;
          setFlashSales([newSale, ...flashSales]);
          setSuccess('Flash sale submitted successfully!');
          setIsFlashSaleModalOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      if (err.response?.data?.errors) {
        const errorMessages = Object.values(err.response.data.errors).flat().join(' ');
        setFlashSaleFormError(errorMessages || 'Failed to save flash sale.');
      } else {
        setFlashSaleFormError(err.response?.data?.message || 'Failed to save flash sale.');
      }
    } finally {
      setFlashSaleFormLoading(false);
    }
  };

  const handleDeleteFlashSale = async (id) => {
    if (!window.confirm('Are you sure you want to delete this flash sale?')) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/restaurant/flash-sales/${id}`);
      if (response.data.status === 'success') {
        setFlashSales(flashSales.filter(fs => fs.id !== id));
        setSuccess('Flash sale deleted successfully!');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to delete flash sale.');
    }
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormName(item.name || '');
    setFormDescription(item.description || '');
    setFormPrice(item.price || '');
    setFormCategory(item.category || 'Main Course');
    setFormImageUrl(item.image_url || '');
    setFormImageFile(null);
    setFormIsAvailable(!!item.is_available);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    const formData = new FormData();
    formData.append('name', formName);
    formData.append('description', formDescription);
    formData.append('price', formPrice);
    formData.append('category', formCategory);
    formData.append('is_available', formIsAvailable ? '1' : '0');

    if (formImageFile) {
      formData.append('image', formImageFile);
    } else if (formImageUrl) {
      formData.append('image_url', formImageUrl);
    }

    try {
      if (editingItem) {
        // Spoof PUT method for Laravel form-data compatibility
        formData.append('_method', 'PUT');
        const response = await api.post(`/restaurant/menu-items/${editingItem.id}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        if (response.data.status === 'success') {
          const updatedItem = response.data.data;
          setMenuItems(menuItems.map(item => item.id === editingItem.id ? updatedItem : item));
          setSuccess(`Menu item "${formName}" updated successfully!`);
          setIsModalOpen(false);
        }
      } else {
        const response = await api.post('/restaurant/menu-items', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        if (response.data.status === 'success') {
          const newItem = response.data.data;
          setMenuItems([...menuItems, newItem]);
          setSuccess(`Menu item "${formName}" added successfully!`);
          setIsModalOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      if (err.response?.data?.errors) {
        const errorMessages = Object.values(err.response.data.errors).flat().join(' ');
        setFormError(errorMessages || 'Failed to submit form.');
      } else {
        setFormError(err.response?.data?.message || 'Failed to submit form.');
      }
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteMenuItem = async (itemId) => {
    setError('');
    setSuccess('');
    try {
      const response = await api.delete(`/restaurant/menu-items/${itemId}`);
      if (response.data.status === 'success') {
        setMenuItems(menuItems.filter(item => item.id !== itemId));
        setSuccess('Menu item deleted successfully!');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to delete menu item.');
    }
  };

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-[#0b0c10] flex items-center justify-center text-white p-4">
        <div className="text-center bg-[#16171e] p-8 rounded-2xl border border-white/5 shadow-2xl max-w-md w-full">
          <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4 animate-pulse" />
          <h2 className="text-xl font-bold mb-2">No Restaurant Linked</h2>
          <p className="text-gray-400 text-sm mb-6">
            This account has the seller role, but there is no restaurant associated with it in the system.
          </p>
          <button
            onClick={logout}
            className="px-6 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl font-semibold transition-colors flex items-center gap-2 mx-auto text-sm"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Calculate statistics from real orders for US-019 Sales Dashboard
  const completedOrders = orders.filter(o => o.status === 'completed');
  const totalRevenue = completedOrders.reduce((sum, o) => sum + parseFloat(o.grand_total || 0), 0);
  const totalOrdersCount = orders.length;
  const activeOrders = orders.filter(o => ['pending', 'preparing', 'ready', 'on_delivery'].includes(o.status));
  const activeOrdersCount = activeOrders.length;

  // Dynamic Best Sellers computation for US-026
  const menuItemSales = {};
  completedOrders.forEach(order => {
    order.order_items?.forEach(item => {
      const itemId = item.menu_item_id;
      const itemName = item.menu_item?.name || 'Unknown Item';
      const quantity = parseInt(item.quantity || 0);
      if (!menuItemSales[itemId]) {
        menuItemSales[itemId] = { name: itemName, quantity: 0, revenue: 0 };
      }
      menuItemSales[itemId].quantity += quantity;
      menuItemSales[itemId].revenue += quantity * parseFloat(item.price || 0);
    });
  });

  const bestSellers = Object.values(menuItemSales)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5); // Top 5 best sellers

  return (
    <div className="min-h-screen bg-[#0b0c10] text-gray-200 font-sans relative overflow-hidden flex flex-col md:flex-row">
      {/* Decorative gradient glow elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-gradient-to-br from-orange-600/10 to-transparent rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-gradient-to-tl from-rose-600/10 to-transparent rounded-full blur-[120px] pointer-events-none" />

      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#16171e]/90 backdrop-blur-xl border-b md:border-b-0 md:border-r border-white/5 flex flex-col justify-between shrink-0 relative z-20">
        <div>
          {/* Logo Section */}
          <div className="p-6 border-b border-white/5 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-orange-500 to-rose-500 rounded-xl shadow-lg shadow-orange-500/20">
              <UtensilsCrossed className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-500 text-lg tracking-tight">
                SmartFood
              </h1>
              <span className="text-[10px] text-orange-400/80 uppercase tracking-widest font-semibold">Seller Portal</span>
            </div>
          </div>

          {/* Seller Profile Summary */}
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
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-orange-500/10 text-orange-400 rounded-full text-[10px] font-semibold border border-orange-500/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Restaurant Owner</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'overview'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Store className="w-4 h-4" />
                <span className="text-sm">Restaurant Info</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('menu')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'menu'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Coffee className="w-4 h-4" />
                <span className="text-sm">Manage Menu ({menuItems.length})</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('categories')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'categories'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutGrid className="w-4 h-4" />
                <span className="text-sm">Manage Categories ({categories.length})</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'orders'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4" />
                <span className="text-sm">Incoming Orders ({orders.filter(o => !['completed', 'cancelled'].includes(o.status)).length})</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('promos')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'promos'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Tag className="w-4 h-4" />
                <span className="text-sm">Manage Promos ({promos.length})</span>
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
                <Zap className="w-4 h-4" />
                <span className="text-sm">Manage Flash Sales ({flashSales.length})</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'analytics'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm">Seller Insights</span>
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
                <span className="text-sm">Revenue & Commission</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('ai_advisor')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'ai_advisor'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Brain className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">AI Advisor Hub</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                activeTab === 'reviews'
                  ? 'bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-white border-l-4 border-orange-500 font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-semibold">Customer Reviews</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          </nav>
        </div>

        {/* Sidebar Footer / Sign Out */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={logout}
            className="w-full py-3 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 hover:border-rose-500/30 text-rose-400 hover:text-rose-300 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-6 md:p-8 relative z-10">
        {/* Top welcome banner */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              Welcome back, {user.name.split(' ')[0]}! <Sparkles className="w-5 h-5 text-orange-400" />
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              Manage your restaurant status, view catalog, and observe customer trends.
            </p>
          </div>

          {/* Quick status switch */}
          <div className="flex items-center gap-3 bg-[#16171e]/80 backdrop-blur border border-white/5 p-3 rounded-2xl">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider pl-1">
              Store Status:
            </span>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold ${restaurantActive ? 'text-emerald-400' : 'text-gray-500'}`}>
                {restaurantActive ? 'ONLINE' : 'OFFLINE'}
              </span>
              <button
                onClick={handleToggleStatus}
                disabled={loading}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  restaurantActive 
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500' 
                    : 'bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    restaurantActive ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </header>

        {/* Global Notifications */}
        {error && (
          <div className="mb-6 flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl text-rose-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-6 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-emerald-400 text-sm">
            <Sparkles className="w-5 h-5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Metric Dashboard Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#16171e]/40 border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-orange-500/30 transition-all">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-orange-500/10 to-transparent rounded-full blur-xl group-hover:scale-125 transition-transform" />
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-orange-500/10 rounded-xl text-orange-400">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-xs text-gray-400 font-semibold tracking-wide uppercase">Total Revenue</span>
            </div>
            <div className="flex items-baseline mt-3">
              <span className="text-2xl font-extrabold text-white">{formatRupiah(totalRevenue)}</span>
            </div>
            <div className="flex items-center gap-1 text-emerald-400 text-xs mt-2">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Completed orders value</span>
            </div>
          </div>

          <div className="bg-[#16171e]/40 border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-orange-500/30 transition-all">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-orange-500/10 to-transparent rounded-full blur-xl group-hover:scale-125 transition-transform" />
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-orange-500/10 rounded-xl text-orange-400">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span className="text-xs text-gray-400 font-semibold tracking-wide uppercase">Active Orders</span>
            </div>
            <div className="flex items-baseline mt-3">
              <span className="text-2xl font-extrabold text-white">{activeOrdersCount}</span>
              <span className="text-xs text-gray-500 ml-1">in prep / transit</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Needs store action</p>
          </div>

          <div className="bg-[#16171e]/40 border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-orange-500/30 transition-all">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-rose-500/10 to-transparent rounded-full blur-xl group-hover:scale-125 transition-transform" />
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-rose-500/10 rounded-xl text-rose-400">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-xs text-gray-400 font-semibold tracking-wide uppercase">Total Orders</span>
            </div>
            <div className="flex items-baseline mt-3">
              <span className="text-2xl font-extrabold text-white">{totalOrdersCount}</span>
              <span className="text-xs text-gray-500 ml-1">orders placed</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Historical store orders</p>
          </div>

          <div className="bg-[#16171e]/40 border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-orange-500/30 transition-all">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-rose-500/10 to-transparent rounded-full blur-xl group-hover:scale-125 transition-transform" />
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-rose-500/10 rounded-xl text-rose-400">
                <Store className="w-5 h-5" />
              </div>
              <span className="text-xs text-gray-400 font-semibold tracking-wide uppercase">Store Rating</span>
            </div>
            <div className="flex items-baseline mt-3">
              <span className="text-2xl font-extrabold text-white">{parseFloat(restaurant.rating || 0).toFixed(2)}</span>
              <span className="text-xs text-gray-500 ml-1">/ 5.0</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Rating based on customer reviews</p>
          </div>
        </section>

        {activeTab === 'revenue' && (
          <section className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-white uppercase tracking-wider">Revenue & Commission</h3>
              <p className="text-xs text-gray-400 mt-1">Pembagian dihitung dari nilai makanan pada pesanan selesai; ongkir tidak termasuk.</p>
            </div>

            {revenueLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {[
                    ['Pendapatan kotor', revenueSummary?.gross_sales, 'text-white'],
                    ['Komisi SmartFood AI (10%)', revenueSummary?.platform_commission, 'text-orange-400'],
                    ['Hak pendapatan restoran', revenueSummary?.restaurant_earnings, 'text-emerald-400'],
                    ['Potongan promo', revenueSummary?.discounts, 'text-rose-400'],
                    ['Belum dicairkan', revenueSummary?.pending_payout, 'text-amber-400'],
                    ['Sudah dicairkan', revenueSummary?.paid_out, 'text-sky-400'],
                    ['Pesanan selesai', revenueSummary?.completed_orders, 'text-white', true],
                  ].map(([label, amount, color, isCount]) => (
                    <div key={label} className="bg-[#16171e]/60 border border-white/5 rounded-2xl p-5">
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">{label}</p>
                      <p className={`text-xl font-black mt-2 ${color}`}>
                        {isCount ? amount || 0 : formatRupiah(amount || 0)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="bg-[#16171e]/40 border border-white/5 rounded-2xl p-5 text-xs text-gray-400 leading-relaxed">
                  Setiap Rp100.000 nilai makanan menghasilkan komisi platform Rp10.000 dan bagian restoran Rp90.000.
                  Pencairan dicatat oleh admin setelah transfer dilakukan. Potongan promo mengurangi saldo restoran;
                  ongkos kirim tidak termasuk dalam pembagian.
                </div>
              </>
            )}
          </section>
        )}

        {/* Tab Sections */}
        {activeTab === 'overview' && (
          <section className="space-y-6">
            {/* Restaurant Profile Card */}
            <div className="bg-[#16171e]/70 border border-white/5 rounded-3xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute top-6 right-6 z-10">
                <button
                  onClick={openEditProfileModal}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Info
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Image & Main Info */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-white/5 relative bg-[#1e202b]">
                    {restaurant.image_url ? (
                      <img
                        src={restaurant.image_url}
                        alt={restaurant.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Store className="w-12 h-12 text-gray-600" />
                      </div>
                    )}
                    <div className="absolute top-3 right-3">
                      <span className="px-3 py-1 bg-black/60 backdrop-blur text-white text-xs font-semibold rounded-full border border-white/10">
                        {restaurant.category}
                      </span>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{restaurant.name}</h3>
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      {restaurant.address}
                    </p>
                  </div>
                </div>

                {/* Details Section */}
                <div className="lg:col-span-2 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">About the Restaurant</h4>
                    <p className="text-sm text-gray-300 leading-relaxed bg-[#1e202b]/40 border border-white/5 p-5 rounded-2xl">
                      {restaurant.description || 'No description available for this restaurant. Provide restaurant description to attract customers.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-[#1e202b]/60 border border-white/5 rounded-2xl">
                      <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Owner Account</h5>
                      <p className="text-sm font-semibold text-white">{user.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{user.email}</p>
                    </div>

                    <div className="p-4 bg-[#1e202b]/60 border border-white/5 rounded-2xl flex flex-col justify-center">
                      <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Operational Mode</h5>
                      <div className="flex items-center gap-2 mt-1">
                        <div className={`w-2.5 h-2.5 rounded-full ${restaurantActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        <span className="text-xs font-semibold text-white">
                          {restaurantActive ? 'Accepting Customer Orders' : 'Store Closed'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'menu' && (
          <section className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white">Food Catalog</h3>
                <p className="text-xs text-gray-400 mt-0.5">Manage your menu items list and prices.</p>
              </div>
              <button
                onClick={openAddModal}
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl text-xs font-semibold text-white transition-all flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Add Dish
              </button>
            </div>

            {menuItems.length === 0 ? (
              <div className="text-center bg-[#16171e]/40 border border-white/5 p-12 rounded-3xl">
                <Coffee className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h4 className="text-white font-bold mb-1">No Menu Items Found</h4>
                <p className="text-gray-400 text-xs mb-4">You have not seeded or added any dishes to your restaurant yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {menuItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#16171e]/50 border border-white/5 rounded-2xl overflow-hidden hover:border-orange-500/20 transition-all flex flex-col"
                  >
                    {/* Item Image */}
                    <div className="aspect-video relative overflow-hidden bg-[#1e202b]">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <UtensilsCrossed className="w-8 h-8 text-gray-600" />
                        </div>
                      )}
                      <div className="absolute top-2 right-2">
                        <span className="px-2.5 py-0.5 bg-black/60 backdrop-blur text-white text-[10px] font-semibold rounded-full border border-white/10">
                          {item.category}
                        </span>
                      </div>
                      <div className="absolute bottom-2 left-2">
                        <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                          item.is_available 
                            ? 'bg-emerald-500/25 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-rose-500/25 text-rose-400 border border-rose-500/20'
                        }`}>
                          {item.is_available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <h4 className="font-bold text-white text-base leading-tight">{item.name}</h4>
                        <p className="text-gray-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                          {item.description || 'No description provided.'}
                        </p>
                      </div>

                      <div className="flex justify-between items-center pt-3 border-t border-white/5">
                        <div>
                          <span className="text-gray-500 text-[10px] uppercase font-semibold tracking-wider block">Price</span>
                          <span className="text-orange-400 font-extrabold text-lg">
                            {formatRupiah(item.price)}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-colors"
                            title="Edit dish details"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to DELETE "${item.name}"?`)) {
                                handleDeleteMenuItem(item.id);
                              }
                            }}
                            className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-rose-400 hover:text-rose-300 transition-colors"
                            title="Delete dish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'categories' && (
          <section className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  Food Categories <Sparkles className="w-4 h-4 text-orange-400" />
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Define custom food categories for your restaurant.</p>
              </div>
              <button
                onClick={openAddCategoryModal}
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl text-xs font-semibold text-white transition-all flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Add Category
              </button>
            </div>

            {categoriesLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-2xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : categories.length === 0 ? (
              <div className="text-center bg-[#16171e]/40 border border-white/5 p-12 rounded-3xl">
                <LayoutGrid className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h4 className="text-white font-bold mb-1">No Custom Categories</h4>
                <p className="text-gray-400 text-xs mb-4">You haven't added any custom categories yet. Your menu will use default placeholders.</p>
                <button
                  onClick={openAddCategoryModal}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-white border border-white/5 transition-all"
                >
                  Create Your First Category
                </button>
              </div>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden max-w-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Category Name</th>
                        <th className="p-4">Slug</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map(cat => (
                        <tr key={cat.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                          <td className="p-4 font-bold text-white text-sm">{cat.name}</td>
                          <td className="p-4 text-gray-500 font-mono text-[10px]">{cat.slug}</td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => openEditCategoryModal(cat)}
                                className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-colors"
                                title="Rename Category"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-rose-400 hover:text-rose-300 transition-colors"
                                title="Delete Category"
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

        {activeTab === 'orders' && (
          <section className="space-y-8">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Incoming Orders <ShoppingBag className="w-4 h-4 text-orange-400" />
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Manage customer orders and progress their states in real-time.</p>
            </div>

            {/* Active Orders List */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                Active Incoming Orders ({activeOrdersCount})
              </h4>
              
              {ordersLoading ? (
                <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-2xl">
                  <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : activeOrders.length === 0 ? (
                <div className="text-center bg-[#16171e]/40 border border-white/5 p-12 rounded-3xl">
                  <ShoppingBag className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <h5 className="text-white font-bold mb-1">No Active Orders</h5>
                  <p className="text-gray-400 text-xs">Waiting for customer checkouts. Keep your store status ONLINE!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {activeOrders.map(order => {
                    let nextStatus = '';
                    let actionText = '';
                    if (order.status === 'pending') {
                      nextStatus = 'preparing';
                      actionText = 'Accept & Prepare';
                    } else if (order.status === 'preparing') {
                      nextStatus = 'ready';
                      actionText = 'Mark as Ready';
                    } else if (order.status === 'ready') {
                      nextStatus = 'on_delivery';
                      actionText = 'Dispatch Driver';
                    } else if (order.status === 'on_delivery') {
                      nextStatus = 'completed';
                      actionText = 'Complete Order';
                    }

                    return (
                      <div key={order.id} className="bg-[#16171e]/80 border border-white/5 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between space-y-4 group hover:border-orange-500/20 transition-all">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-orange-500/5 to-transparent rounded-full blur-xl" />
                        <div>
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold block">Order ID</span>
                              <span className="text-sm font-bold text-white">#{order.id}</span>
                            </div>
                            <span className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase rounded-full border ${
                              order.status === 'pending' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20 animate-pulse' :
                              order.status === 'preparing' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                              order.status === 'ready' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                              'bg-purple-500/10 text-purple-400 border-purple-500/20'
                            }`}>
                              {order.status}
                            </span>
                          </div>

                          <div className="space-y-1 mb-4 bg-white/[0.01] border border-white/5 p-3.5 rounded-xl text-xs">
                            <p className="text-gray-300 font-semibold">Customer: {order.user?.name || 'Guest'}</p>
                            <p className="text-gray-400 flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                              <span className="truncate">{order.delivery_address}</span>
                            </p>
                            <div className="flex justify-between mt-1 text-[9px] uppercase font-bold text-gray-400">
                              <span>Payment: {order.payment_method}</span>
                              {order.promo_code && <span className="text-orange-400">Promo: {order.promo_code}</span>}
                            </div>
                          </div>

                          <div className="space-y-1.5 mb-4 pl-1">
                            <span className="text-[9px] text-gray-500 uppercase tracking-widest font-extrabold block mb-1">Dishes Ordered</span>
                            {order.order_items?.map(item => (
                              <div key={item.id} className="flex justify-between text-xs text-gray-300">
                                <span className="font-semibold">{item.quantity}x {item.menu_item?.name || 'Dish'}</span>
                                <span className="text-gray-400">{formatRupiah(item.price)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-white/5 flex flex-col space-y-3">
                          {order.discount_amount > 0 && (
                            <div className="flex justify-between text-xs text-gray-400">
                              <span>Discount</span>
                              <span>-{formatRupiah(order.discount_amount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between items-baseline">
                            <span className="text-xs text-gray-500 font-semibold uppercase">Grand Total</span>
                            <span className="text-orange-400 font-black text-lg">{formatRupiah(order.grand_total)}</span>
                          </div>

                          <div className="flex gap-2">
                            {nextStatus && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, nextStatus)}
                                disabled={updatingOrderId === order.id}
                                className="flex-1 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 disabled:from-gray-700 disabled:to-gray-800 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/5 hover:shadow-orange-500/10 active:scale-95"
                              >
                                {updatingOrderId === order.id ? (
                                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                  actionText
                                )}
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (window.confirm("Are you sure you want to CANCEL this order?")) {
                                  handleUpdateOrderStatus(order.id, 'cancelled');
                                }
                              }}
                              disabled={updatingOrderId === order.id}
                              className="px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 font-semibold rounded-xl text-xs transition-all active:scale-95"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Past Orders History Log */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                Order History Log
              </h4>

              {ordersLoading ? (
                <div className="flex justify-center p-8 bg-[#16171e]/40 border border-white/5 rounded-2xl">
                  <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : orders.filter(o => ['completed', 'cancelled'].includes(o.status)).length === 0 ? (
                <p className="text-xs text-gray-500 bg-[#16171e]/20 border border-white/5 p-4 rounded-xl text-center">
                  No orders have been completed or cancelled yet.
                </p>
              ) : (
                <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                          <th className="p-4">Order ID</th>
                          <th className="p-4">Customer</th>
                          <th className="p-4">Total Price</th>
                          <th className="p-4">Date Placed</th>
                          <th className="p-4">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.filter(o => ['completed', 'cancelled'].includes(o.status)).map(order => (
                          <tr key={order.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                            <td className="p-4 font-bold text-white">#{order.id}</td>
                            <td className="p-4">{order.user?.name || 'Guest'}</td>
                            <td className="p-4 text-orange-400 font-bold">{formatRupiah(order.grand_total)}</td>
                            <td className="p-4 text-gray-500">{new Date(order.created_at).toLocaleDateString()}</td>
                            <td className="p-4">
                              <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full ${
                                order.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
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
              )}
            </div>
          </section>
        )}

        {activeTab === 'promos' && (
          <section className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  Restaurant Promos <Tag className="w-4 h-4 text-orange-400" />
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Create and manage coupon discount codes for your customers.</p>
              </div>
              <button
                onClick={openAddPromoModal}
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl text-xs font-semibold text-white transition-all flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Create Promo
              </button>
            </div>

            {promosLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-2xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : promos.length === 0 ? (
              <div className="text-center bg-[#16171e]/40 border border-white/5 p-12 rounded-3xl">
                <Tag className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h4 className="text-white font-bold mb-1">No Active Promos</h4>
                <p className="text-gray-400 text-xs mb-4">You haven't created any promotional codes yet. Offer discount codes to boost sales!</p>
                <button
                  onClick={openAddPromoModal}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-white border border-white/5 transition-all"
                >
                  Create Your First Promo
                </button>
              </div>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Promo Code</th>
                        <th className="p-4">Discount Type</th>
                        <th className="p-4">Value</th>
                        <th className="p-4">Min. Purchase</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {promos.map(promo => (
                        <tr key={promo.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                          <td className="p-4 font-mono font-bold text-white text-sm tracking-wider">{promo.code}</td>
                          <td className="p-4 capitalize">{promo.discount_type}</td>
                          <td className="p-4 font-bold text-orange-400">
                            {promo.discount_type === 'percentage' ? `${promo.discount_value}%` : formatRupiah(promo.discount_value)}
                          </td>
                          <td className="p-4">{formatRupiah(promo.min_order_amount || 0)}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border ${
                              promo.is_active 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                            }`}>
                              {promo.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => openEditPromoModal(promo)}
                                className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-colors"
                                title="Edit Promo"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeletePromo(promo.id, promo.code)}
                                className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-rose-400 hover:text-rose-300 transition-colors"
                                title="Delete Promo"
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

        {activeTab === 'flash_sales' && (
          <section className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  Manage Flash Sales <Zap className="w-4 h-4 text-orange-400" />
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Submit, schedule, and view special flash sale discount requests.</p>
              </div>
              <button
                onClick={openAddFlashSaleModal}
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 rounded-xl text-xs font-semibold text-white transition-all flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Submit Flash Sale
              </button>
            </div>

            {flashSalesLoading ? (
              <div className="flex justify-center p-12 bg-[#16171e]/40 border border-white/5 rounded-2xl">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : flashSales.length === 0 ? (
              <div className="text-center bg-[#16171e]/40 border border-white/5 p-12 rounded-3xl">
                <Zap className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h4 className="text-white font-bold mb-1">No Flash Sales Submitted</h4>
                <p className="text-gray-400 text-xs mb-4">You haven't requested any flash sales yet. Drive high traffic to your store with time-limited discounts!</p>
                <button
                  onClick={openAddFlashSaleModal}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-white border border-white/5 transition-all"
                >
                  Create Your First Flash Sale
                </button>
              </div>
            ) : (
              <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Dish</th>
                        <th className="p-4">Regular Price</th>
                        <th className="p-4">Flash Sale Price</th>
                        <th className="p-4">Duration</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {flashSales.map(sale => {
                        const now = new Date();
                        const start = new Date(sale.start_time);
                        const end = new Date(sale.end_time);
                        const isLive = now >= start && now <= end && sale.status === 'approved';
                        const isUpcoming = now < start && sale.status === 'approved';
                        const isEnded = now > end || sale.status === 'rejected';

                        return (
                          <tr key={sale.id} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                            <td className="p-4 font-bold text-white text-sm">{sale.menu_item?.name || 'Deleted Dish'}</td>
                            <td className="p-4 text-gray-400">{formatRupiah(sale.menu_item?.price || 0)}</td>
                            <td className="p-4 font-extrabold text-orange-400">{formatRupiah(sale.flash_sale_price)}</td>
                            <td className="p-4">
                              <span className="block text-gray-300">{new Date(sale.start_time).toLocaleString()}</span>
                              <span className="block text-gray-500 mt-0.5">to {new Date(sale.end_time).toLocaleString()}</span>
                            </td>
                            <td className="p-4">
                              <div className="flex flex-col gap-1 items-start">
                                <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border uppercase tracking-wider ${
                                  sale.status === 'approved' 
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                    : sale.status === 'rejected'
                                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                }`}>
                                  {sale.status}
                                </span>
                                {isLive && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-orange-400 animate-pulse mt-0.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                                    LIVE NOW
                                  </span>
                                )}
                                {isUpcoming && (
                                  <span className="text-[9px] text-blue-400 font-semibold mt-0.5">UPCOMING</span>
                                )}
                                {isEnded && (
                                  <span className="text-[9px] text-gray-500 font-semibold mt-0.5">ENDED</span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => openEditFlashSaleModal(sale)}
                                  className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-colors"
                                  title="Edit Flash Sale"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteFlashSale(sale.id)}
                                  className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-rose-400 hover:text-rose-300 transition-colors"
                                  title="Delete Flash Sale"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'analytics' && (
          <section className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Seller Insights & Analytics <TrendingUp className="w-4 h-4 text-orange-400" />
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Observe purchase statistics, average order values, and AI recommendations.</p>
            </div>

            {/* SmartFood AI Advisor */}
            <div className="bg-gradient-to-r from-orange-500/10 to-rose-500/10 border border-orange-500/15 p-6 rounded-3xl space-y-4">
              <h4 className="font-extrabold text-white text-base flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange-400" /> SmartFood Sales AI Advisor
              </h4>
              <p className="text-sm text-gray-300 leading-relaxed">
                {totalOrdersCount === 0 ? (
                  `Anda belum memiliki riwayat penjualan di SmartFood. Aktifkan status toko Anda untuk dapat menerima pesanan pelanggan, lalu sediakan hidangan terbaik untuk melatih rekomendasi AI!`
                ) : (
                  `Berdasarkan data ${totalOrdersCount} pesanan Anda, rata-rata nilai keranjang belanja pelanggan (Average Order Value) Anda adalah ${formatRupiah(totalRevenue / (completedOrders.length || 1))}. Tingkatkan penjualan Anda sebesar 15% dengan menyarankan paket promo bundling atau melampirkan minuman bersoda di setiap menu hidangan utama!`
                )}
              </p>
            </div>

            {/* Simple Insights Widgets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <h4 className="text-white text-sm font-bold mb-3 uppercase tracking-wider text-gray-400">Order Status Distribution</h4>
                <div className="space-y-3.5 text-xs text-gray-300">
                  <div className="flex justify-between items-center">
                    <span>Completed Orders</span>
                    <span className="font-mono text-emerald-400 font-bold">{completedOrders.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Active Incoming Orders</span>
                    <span className="font-mono text-orange-400 font-bold">{activeOrdersCount}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Cancelled Orders</span>
                    <span className="font-mono text-rose-500 font-bold">{orders.filter(o => o.status === 'cancelled').length}</span>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                <h4 className="text-white text-sm font-bold mb-3 uppercase tracking-wider text-gray-400">Financial Performance</h4>
                <div className="space-y-3.5 text-xs text-gray-300">
                  <div className="flex justify-between items-center">
                    <span>Gross Sales Revenue</span>
                    <span className="font-mono text-white font-bold">{formatRupiah(totalRevenue)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Delivery Fees Generated</span>
                    <span className="font-mono text-gray-400">{formatRupiah(orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + parseFloat(o.delivery_fee), 0))}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Avg. Customer Order Value</span>
                    <span className="font-mono text-orange-400 font-bold">{formatRupiah(totalRevenue / (completedOrders.length || 1))}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Best Seller Leaderboard (US-026) */}
            <div className="bg-[#16171e]/40 border border-white/5 p-6 rounded-3xl space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-orange-400" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">Best Seller Leaderboard</h4>
              </div>
              
              {bestSellers.length === 0 ? (
                <div className="text-center p-6 bg-white/[0.01] rounded-2xl border border-white/5">
                  <p className="text-xs text-gray-500">No sales transactions completed yet to determine best sellers.</p>
                </div>
              ) : (
                <div className="bg-[#16171e]/60 border border-white/5 rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                        <th className="p-4">Rank</th>
                        <th className="p-4">Dish Name</th>
                        <th className="p-4 text-center">Quantity Sold</th>
                        <th className="p-4 text-right">Total Sales Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bestSellers.map((item, idx) => (
                        <tr key={idx} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                          <td className="p-4">
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                              idx === 0 ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                              idx === 1 ? 'bg-gray-400/20 text-gray-300 border border-gray-400/30' :
                              idx === 2 ? 'bg-amber-700/20 text-amber-500 border border-amber-700/30' :
                              'bg-white/5 text-gray-400'
                            }`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="p-4 font-bold text-white text-sm">{item.name}</td>
                          <td className="p-4 text-center font-mono font-bold text-gray-400">{item.quantity} units</td>
                          <td className="p-4 text-right font-mono font-bold text-orange-400">{formatRupiah(item.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'ai_advisor' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  AI Restaurant Advisor Hub <Sparkles className="w-5 h-5 text-orange-400" />
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Generative AI forecasts and predictive insights powered by Gemini.</p>
              </div>

              {/* Sub tabs selector */}
              <div className="flex bg-[#16171e] p-1 rounded-2xl border border-white/5 self-start">
                <button
                  onClick={() => setAiSubTab('sales')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    aiSubTab === 'sales' ? 'bg-orange-500 text-white shadow-md' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Sales Forecast
                </button>
                <button
                  onClick={() => setAiSubTab('stock')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    aiSubTab === 'stock' ? 'bg-orange-500 text-white shadow-md' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Stock Predictor
                </button>
                <button
                  onClick={() => setAiSubTab('menu')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    aiSubTab === 'menu' ? 'bg-orange-500 text-white shadow-md' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Menu Recommendations
                </button>
              </div>
            </div>

            {/* Sales Forecast Sub Tab */}
            {aiSubTab === 'sales' && (
              <div className="space-y-6">
                {salesPredictionLoading ? (
                  <div className="flex flex-col justify-center items-center p-16 bg-[#16171e]/40 border border-white/5 rounded-3xl gap-3">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-gray-400 font-bold animate-pulse">Running predictive modeling...</span>
                  </div>
                ) : !salesPrediction ? (
                  <div className="text-center p-8 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                    <p className="text-xs text-gray-500">Failed to load sales forecast analytics.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Header advisor card */}
                    <div className="bg-gradient-to-r from-orange-500/10 to-rose-500/10 border border-orange-500/15 p-6 rounded-3xl space-y-3">
                      <h4 className="font-extrabold text-white text-sm flex items-center gap-1.5">
                        <Brain className="w-4 h-4 text-orange-400" /> Tomorrow's Sales Prognosis
                      </h4>
                      <p className="text-xs text-gray-300 leading-relaxed font-semibold">
                        {salesPrediction.analysis}
                      </p>
                    </div>

                    {/* Stats overview */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-2 flex flex-col justify-between">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Forecasted Revenue</span>
                        <div className="text-2xl font-black text-white">{formatRupiah(salesPrediction.predicted_revenue)}</div>
                        <span className="text-[9px] text-gray-500 font-bold">Projected gross sales for tomorrow</span>
                      </div>

                      <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-2 flex flex-col justify-between">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Expected Order Volume</span>
                        <div className="text-2xl font-black text-orange-400">{salesPrediction.predicted_orders} orders</div>
                        <span className="text-[9px] text-gray-500 font-bold">Estimated order checkout counts</span>
                      </div>

                      <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-2 flex flex-col justify-between">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">AI Confidence Rate</span>
                        <div className="flex items-center gap-2">
                          <div className="text-2xl font-black text-emerald-400">{salesPrediction.confidence_score}%</div>
                          <div className="flex-1 bg-white/5 h-2 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${salesPrediction.confidence_score}%` }} />
                          </div>
                        </div>
                        <span className="text-[9px] text-gray-500 font-bold">Accuracy confidence index based on transaction history</span>
                      </div>
                    </div>

                    {/* Modifiers factors */}
                    <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-4">
                      <h4 className="text-sm font-bold text-white uppercase tracking-wider">Key Impact Factors Modifiers</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {salesPrediction.modifier_factors.map((mod, idx) => (
                          <div key={idx} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-start gap-3">
                            <span className="w-5 h-5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center text-xs font-bold shrink-0">
                              {idx + 1}
                            </span>
                            <span className="text-xs text-gray-300 font-medium leading-relaxed">{mod}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Stock Predictor Sub Tab */}
            {aiSubTab === 'stock' && (
              <div className="space-y-6">
                {stockPredictionLoading ? (
                  <div className="flex flex-col justify-center items-center p-16 bg-[#16171e]/40 border border-white/5 rounded-3xl gap-3">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-gray-400 font-bold animate-pulse">Running predictive inventory model...</span>
                  </div>
                ) : stockPrediction.length === 0 ? (
                  <div className="text-center p-8 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                    <p className="text-xs text-gray-500">No ingredients predicted. Ensure you have menu items and sales history.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-r from-orange-500/10 to-rose-500/10 border border-orange-500/15 p-6 rounded-3xl space-y-2">
                      <h4 className="font-extrabold text-white text-sm">💡 Intelligent Kitchen Supply Recommendation</h4>
                      <p className="text-xs text-gray-300 leading-relaxed font-semibold">
                        Sistem menganalisis menu hidangan terlaris Anda dan memecahnya menjadi kebutuhan bahan pokok mentah untuk meminimalisir sisa bahan terbuang (waste reduction).
                      </p>
                    </div>

                    <div className="bg-[#16171e]/40 border border-white/5 rounded-3xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-white/[0.02] text-gray-400 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                              <th className="p-4">Raw Ingredient Name</th>
                              <th className="p-4">Predicted Needed Quantity</th>
                              <th className="p-4">Risk Status</th>
                              <th className="p-4">AI Logistical Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockPrediction.map((item, idx) => (
                              <tr key={idx} className="border-b border-white/5 hover:bg-white/[0.01] text-gray-300">
                                <td className="p-4 font-bold text-white text-sm">{item.ingredient}</td>
                                <td className="p-4 font-mono font-bold text-orange-400 text-sm">{item.quantity_needed} {item.unit}</td>
                                <td className="p-4">
                                  <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border uppercase tracking-wider ${
                                    item.risk_level === 'high' 
                                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                                      : item.risk_level === 'moderate'
                                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  }`}>
                                    {item.risk_level} risk
                                  </span>
                                </td>
                                <td className="p-4 text-gray-400 leading-relaxed max-w-xs">{item.recommendation}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Menu Recommendations Sub Tab */}
            {aiSubTab === 'menu' && (
              <div className="space-y-6">
                {menuRecommendationsLoading ? (
                  <div className="flex flex-col justify-center items-center p-16 bg-[#16171e]/40 border border-white/5 rounded-3xl gap-3">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-gray-400 font-bold animate-pulse">Running market trend analysis...</span>
                  </div>
                ) : menuRecommendations.length === 0 ? (
                  <div className="text-center p-8 bg-[#16171e]/40 border border-white/5 rounded-3xl">
                    <p className="text-xs text-gray-500">No suggestions left! You have added all recommendations to your menu.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {menuRecommendations.map((item, idx) => (
                      <div key={idx} className="bg-[#16171e]/40 border border-white/5 p-6 rounded-3xl flex flex-col justify-between space-y-4 hover:border-orange-500/20 transition-all">
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <span className="text-[10px] bg-orange-500/10 border border-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                              {item.category}
                            </span>
                            <span className="text-sm font-extrabold text-emerald-400 font-mono">
                              Rec. Price: {formatRupiah(item.recommended_price)}
                            </span>
                          </div>

                          <h4 className="text-base font-black text-white leading-tight">{item.name}</h4>
                          <p className="text-xs text-gray-400 leading-relaxed font-medium">{item.description}</p>
                        </div>

                        <div className="pt-4 border-t border-white/5 space-y-3">
                          <div className="bg-white/[0.02] border border-white/5 p-3.5 rounded-2xl">
                            <span className="block text-[8px] uppercase tracking-wider text-gray-500 font-extrabold mb-1">Market Reasoning</span>
                            <p className="text-[10px] text-gray-300 font-medium leading-relaxed">{item.reasoning}</p>
                          </div>

                          <button
                            onClick={() => handleAddRecommendedMenuItem(item)}
                            className="w-full py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-orange-500/5 active:scale-95 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add to Menu
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {activeTab === 'reviews' && (
          <section className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Customer Reviews Sentiment Analysis <MessageSquare className="w-5 h-5 text-orange-400" />
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Analyze customer feedback, star ratings, and automatically generated AI sentiment tags.</p>
            </div>

            {reviewsLoading ? (
              <div className="flex flex-col justify-center items-center p-16 bg-[#16171e]/40 border border-white/5 rounded-3xl gap-3">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-gray-400 font-bold animate-pulse">Running AI sentiment processing...</span>
              </div>
            ) : reviewsList.length === 0 ? (
              <div className="text-center bg-[#16171e]/40 border border-white/5 p-12 rounded-3xl">
                <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h4 className="text-white font-bold mb-1">No Reviews Placed Yet</h4>
                <p className="text-gray-400 text-xs">Customer feedback and ratings will appear here once orders are completed and reviewed.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* AI Review Summary banner */}
                {reviewsSummary && (
                  <div className="bg-gradient-to-r from-orange-500/10 to-rose-500/10 border border-orange-500/15 p-6 rounded-3xl space-y-3">
                    <h4 className="font-extrabold text-white text-sm flex items-center gap-1.5">
                      <Sparkles className="w-4.5 h-4.5 text-orange-400" /> SmartFood AI Reviews Summary
                    </h4>
                    <p className="text-xs text-gray-300 leading-relaxed font-semibold">
                      {reviewsSummary.ai_summary}
                    </p>
                  </div>
                )}

                {/* Sentiment breakdown cards */}
                {reviewsSummary && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-1">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Feedbacks</span>
                      <div className="text-2xl font-black text-white">{reviewsSummary.total_count} reviews</div>
                    </div>

                    <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-1">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Positive Sentiment</span>
                      <div className="text-2xl font-black text-emerald-400 flex items-center gap-2">
                        {reviewsSummary.positive_count}
                        <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-500/10 rounded-full border border-emerald-500/20 text-emerald-400">
                          {((reviewsSummary.positive_count / (reviewsSummary.total_count || 1)) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-1">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Neutral Sentiment</span>
                      <div className="text-2xl font-black text-amber-400 flex items-center gap-2">
                        {reviewsSummary.neutral_count}
                        <span className="text-xs font-semibold px-2 py-0.5 bg-amber-500/10 rounded-full border border-amber-500/20 text-amber-400">
                          {((reviewsSummary.neutral_count / (reviewsSummary.total_count || 1)) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-1">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Negative Sentiment</span>
                      <div className="text-2xl font-black text-rose-400 flex items-center gap-2">
                        {reviewsSummary.negative_count}
                        <span className="text-xs font-semibold px-2 py-0.5 bg-rose-500/10 rounded-full border border-rose-500/20 text-rose-400">
                          {((reviewsSummary.negative_count / (reviewsSummary.total_count || 1)) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Progress bar ratio breakdown */}
                {reviewsSummary && (
                  <div className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl space-y-3">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">AI Sentiment Ratio Breakdown</span>
                    <div className="w-full bg-white/5 h-4 rounded-full overflow-hidden border border-white/5 flex">
                      <div 
                        className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-full transition-all duration-500" 
                        style={{ width: `${(reviewsSummary.positive_count / (reviewsSummary.total_count || 1)) * 100}%` }}
                        title={`Positive: ${((reviewsSummary.positive_count / (reviewsSummary.total_count || 1)) * 100).toFixed(0)}%`}
                      />
                      <div 
                        className="bg-gradient-to-r from-amber-500 to-amber-400 h-full transition-all duration-500" 
                        style={{ width: `${(reviewsSummary.neutral_count / (reviewsSummary.total_count || 1)) * 100}%` }}
                        title={`Neutral: ${((reviewsSummary.neutral_count / (reviewsSummary.total_count || 1)) * 100).toFixed(0)}%`}
                      />
                      <div 
                        className="bg-gradient-to-r from-rose-500 to-rose-400 h-full transition-all duration-500" 
                        style={{ width: `${(reviewsSummary.negative_count / (reviewsSummary.total_count || 1)) * 100}%` }}
                        title={`Negative: ${((reviewsSummary.negative_count / (reviewsSummary.total_count || 1)) * 100).toFixed(0)}%`}
                      />
                    </div>
                    <div className="flex gap-4 text-[10px] text-gray-400 font-semibold justify-end">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Positive</span>
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" /> Neutral</span>
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> Negative</span>
                    </div>
                  </div>
                )}

                {/* List of reviews */}
                <div className="space-y-4">
                  <span className="text-xs font-bold text-white uppercase tracking-wider block">Customer Reviews Feed</span>
                  <div className="grid grid-cols-1 gap-4">
                    {reviewsList.map((review) => (
                      <div key={review.id} className="p-6 bg-[#16171e]/40 border border-white/5 rounded-3xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-white/10 transition-colors">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3">
                            <span className="font-extrabold text-white text-sm">{review.user_name}</span>
                            <span className="text-[10px] text-gray-500 font-medium">Order #{review.order_id}</span>
                            <span className="text-[10px] text-gray-500">{new Date(review.created_at).toLocaleDateString()}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star 
                                key={star} 
                                className={`w-3.5 h-3.5 ${
                                  star <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'
                                }`} 
                              />
                            ))}
                          </div>

                          <p className="text-xs text-gray-300 italic font-medium leading-relaxed font-sans">
                            "{review.comment || 'No comment provided.'}"
                          </p>
                        </div>

                        <span className={`px-3 py-1 text-[10px] font-black uppercase rounded-full border tracking-widest shrink-0 ${
                          review.sentiment === 'Positive' 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                            : review.sentiment === 'Negative'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}>
                          {review.sentiment}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Menu Item CRUD Modal for US-020 */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#16171e] border border-white/5 p-6 rounded-3xl shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
              <Sparkles className="w-4 h-4 text-orange-400" />
            </h3>

            {formError && (
              <div className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl text-rose-400 text-xs">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Dish Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Garlic Butter Naan"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Price (Rp)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="e.g. 4.50"
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs appearance-none font-bold"
                  >
                    {categories.length > 0 ? (
                      categories.map(cat => (
                        <option key={cat.id} value={cat.name} className="bg-[#16171e]">{cat.name}</option>
                      ))
                    ) : (
                      <>
                        <option value="Appetizer" className="bg-[#16171e]">Appetizer</option>
                        <option value="Main Course" className="bg-[#16171e]">Main Course</option>
                        <option value="Dessert" className="bg-[#16171e]">Dessert</option>
                        <option value="Drink" className="bg-[#16171e]">Drink</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Description
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="e.g. Soft naan bread brushed with fresh garlic butter."
                  rows="3"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Dish Image
                </label>
                <div className="flex items-center gap-4">
                  {/* Preview Box */}
                  <div className="w-16 h-16 rounded-xl border border-white/5 bg-[#1e202b]/60 overflow-hidden flex items-center justify-center shrink-0">
                    {formImageFile ? (
                      <img
                        src={URL.createObjectURL(formImageFile)}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : formImageUrl ? (
                      <img
                        src={formImageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UtensilsCrossed className="w-6 h-6 text-gray-600" />
                    )}
                  </div>

                  {/* Custom upload button */}
                  <label className="flex-1 flex flex-col items-center justify-center px-4 py-3 bg-[#1e202b]/60 border border-dashed border-white/10 rounded-xl cursor-pointer hover:border-orange-500/30 hover:bg-[#1e202b]/80 transition-all">
                    <span className="text-xs text-orange-400 font-bold">Choose Image File</span>
                    <span className="text-[10px] text-gray-500 mt-0.5">PNG, JPG up to 10MB</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setFormImageFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="formIsAvailable"
                  checked={formIsAvailable}
                  onChange={(e) => setFormIsAvailable(e.target.checked)}
                  className="w-4 h-4 rounded border-white/5 bg-[#1e202b]/60 text-orange-500 focus:ring-0 focus:ring-offset-0"
                />
                <label htmlFor="formIsAvailable" className="text-xs text-gray-300 font-semibold select-none cursor-pointer">
                  Available for customers to order
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/5 hover:shadow-orange-500/10 active:scale-95"
                >
                  {formLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingItem ? 'Save Changes' : 'Add Dish'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white font-bold rounded-xl text-xs transition-all active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Category CRUD Modal for US-021 */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#16171e] border border-white/5 p-6 rounded-3xl shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              {editingCategory ? 'Rename Category' : 'Add New Category'}
              <LayoutGrid className="w-4 h-4 text-orange-400" />
            </h3>

            {categoryFormError && (
              <div className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl text-rose-400 text-xs">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{categoryFormError}</span>
              </div>
            )}

            <form onSubmit={handleCategoryFormSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={categoryFormName}
                  onChange={(e) => setCategoryFormName(e.target.value)}
                  placeholder="e.g. Sushi Rolls"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button
                  type="submit"
                  disabled={categoryFormLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/5 hover:shadow-orange-500/10 active:scale-95"
                >
                  {categoryFormLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingCategory ? 'Save Changes' : 'Create Category'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white font-bold rounded-xl text-xs transition-all active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Promo CRUD Modal for US-024 */}
      {isPromoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#16171e] border border-white/5 p-6 rounded-3xl shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              {editingPromo ? 'Edit Promo Code' : 'Create New Promo Code'}
              <Tag className="w-4 h-4 text-orange-400" />
            </h3>

            {promoFormError && (
              <div className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl text-rose-400 text-xs">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{promoFormError}</span>
              </div>
            )}

            <form onSubmit={handlePromoFormSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Promo Code
                </label>
                <input
                  type="text"
                  required
                  value={promoFormCode}
                  onChange={(e) => setPromoFormCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SAVEMORE10"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Discount Type
                  </label>
                  <select
                    value={promoFormType}
                    onChange={(e) => setPromoFormType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs appearance-none font-bold"
                  >
                    <option value="percentage" className="bg-[#16171e]">Percentage (%)</option>
                    <option value="fixed" className="bg-[#16171e]">Fixed Amount (Rp)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Discount Value
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={promoFormValue}
                    onChange={(e) => setPromoFormValue(e.target.value)}
                    placeholder={promoFormType === 'percentage' ? 'e.g. 15' : 'e.g. 5.00'}
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Min. Order Amount (Rp)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={promoFormMinOrder}
                  onChange={(e) => setPromoFormMinOrder(e.target.value)}
                  placeholder="e.g. 10.00"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                />
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="promoFormIsActive"
                  checked={promoFormIsActive}
                  onChange={(e) => setPromoFormIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-white/5 bg-[#1e202b]/60 text-orange-500 focus:ring-0 focus:ring-offset-0"
                />
                <label htmlFor="promoFormIsActive" className="text-xs text-gray-300 font-semibold select-none cursor-pointer">
                  Promo is active and redeemable
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button
                  type="submit"
                  disabled={promoFormLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/5 hover:shadow-orange-500/10 active:scale-95"
                >
                  {promoFormLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingPromo ? 'Save Changes' : 'Create Promo'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPromoModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white font-bold rounded-xl text-xs transition-all active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Flash Sale CRUD Modal for US-025 */}
      {isFlashSaleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#16171e] border border-white/5 p-6 rounded-3xl shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              {editingFlashSale ? 'Edit Flash Sale Request' : 'Submit Flash Sale Request'}
              <Zap className="w-4 h-4 text-orange-400" />
            </h3>

            {flashSaleFormError && (
              <div className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl text-rose-400 text-xs">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{flashSaleFormError}</span>
              </div>
            )}

            <form onSubmit={handleFlashSaleFormSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Select Menu Dish
                </label>
                <select
                  value={flashSaleFormMenuItemId}
                  onChange={(e) => setFlashSaleFormMenuItemId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs appearance-none font-bold"
                >
                  {menuItems.map(item => (
                    <option key={item.id} value={item.id} className="bg-[#16171e]">
                      {item.name} ({formatRupiah(item.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Flash Sale Price (Rp)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={flashSaleFormPrice}
                  onChange={(e) => setFlashSaleFormPrice(e.target.value)}
                  placeholder="e.g. 2.99"
                  className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Start Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={flashSaleFormStartTime}
                    onChange={(e) => setFlashSaleFormStartTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    End Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={flashSaleFormEndTime}
                    onChange={(e) => setFlashSaleFormEndTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all text-xs"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button
                  type="submit"
                  disabled={flashSaleFormLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/5 hover:shadow-orange-500/10 active:scale-95"
                >
                  {flashSaleFormLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingFlashSale ? 'Save Changes' : 'Submit Request'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFlashSaleModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white font-bold rounded-xl text-xs transition-all active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restaurant Profile Edit Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/5 bg-[#16171e] p-5 shadow-2xl relative sm:p-6">
            <h3 className="mb-4 flex shrink-0 items-center gap-2 text-lg font-bold text-white">
              Edit Restaurant Info
              <Store className="w-4 h-4 text-orange-400" />
            </h3>

            {profileFormError && (
              <div className="mb-3 flex shrink-0 items-start gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-400">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{profileFormError}</span>
              </div>
            )}

            <form onSubmit={handleProfileFormSubmit} className="min-h-0 space-y-3 overflow-y-auto text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Restaurant Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileFormName}
                    onChange={(e) => setProfileFormName(e.target.value)}
                    placeholder="e.g. Sushi Master"
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Category Tag
                  </label>
                  <input
                    type="text"
                    required
                    value={profileFormCategory}
                    onChange={(e) => setProfileFormCategory(e.target.value)}
                    placeholder="e.g. Japanese"
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Address details
                  </label>
                  <input
                    type="text"
                    required
                    value={profileFormAddress}
                    onChange={(e) => setProfileFormAddress(e.target.value)}
                    placeholder="e.g. Tokyo St. No. 42"
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="-90"
                      max="90"
                      value={profileFormLatitude}
                      onChange={(e) => setProfileFormLatitude(e.target.value)}
                      placeholder="-6.20000000"
                      className="w-full rounded-xl border border-white/5 bg-[#1e202b]/60 px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:border-orange-500/50 focus:outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="-180"
                      max="180"
                      value={profileFormLongitude}
                      onChange={(e) => setProfileFormLongitude(e.target.value)}
                      placeholder="106.80000000"
                      className="w-full rounded-xl border border-white/5 bg-[#1e202b]/60 px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:border-orange-500/50 focus:outline-none transition-all"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSetRestaurantLocation}
                    disabled={profileLocationLoading}
                    className="flex items-center justify-center gap-2 rounded-xl border border-orange-500/20 bg-orange-500/10 px-3 py-2 text-xs font-bold text-orange-300 transition-colors hover:bg-orange-500/20 disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
                  >
                    <MapPin className="h-4 w-4" />
                    {profileLocationLoading ? 'Mengambil lokasi...' : 'Gunakan lokasi restoran saat ini'}
                  </button>
                  <p className="text-[11px] text-gray-500 sm:col-span-2">
                    Ambil koordinat saat Anda berada di lokasi restoran. Koordinat dipakai untuk menghitung jarak garis lurus.
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Description / About
                  </label>
                  <textarea
                    value={profileFormDescription}
                    onChange={(e) => setProfileFormDescription(e.target.value)}
                    placeholder="Tell customers about your kitchen..."
                    rows="2"
                    className="w-full px-3.5 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all text-xs resize-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Upload Restaurant Photo
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProfileFormImageFile(e.target.files[0])}
                    className="w-full min-w-0 text-xs text-gray-400 file:mr-2 file:rounded-xl file:border-0 file:bg-white/5 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white file:cursor-pointer hover:file:bg-white/10"
                  />
                  {profileFormImagePreview && (
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/5 bg-[#1e202b]/60 p-2.5">
                      <img
                        src={profileFormImagePreview}
                        alt="Restaurant photo preview"
                        className="h-20 w-28 rounded-lg object-cover"
                      />
                      <span className="min-w-0 truncate text-xs text-gray-400">
                        {profileFormImageFile?.name || 'Foto restoran saat ini'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="sticky bottom-0 flex gap-3 border-t border-white/5 bg-[#16171e] pt-3">
                <button
                  type="submit"
                  disabled={profileFormLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 cursor-pointer"
                >
                  {profileFormLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    'Save Profile'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white font-bold rounded-xl text-xs transition-all active:scale-95 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantDashboard;
