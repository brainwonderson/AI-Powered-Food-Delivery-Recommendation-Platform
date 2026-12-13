import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, Mail, ShieldAlert, BadgeCheck, UtensilsCrossed, Edit2, Camera, Check, X, AlertCircle, Sparkles, Lock, Search, Star, MapPin, RotateCcw, ShoppingBag, SlidersHorizontal, Plus, Minus, Clock, Heart, Trash2, CreditCard, Package, Truck, MessageSquare, Bot, Send, Tag, ExternalLink } from 'lucide-react';
import api from '../api/axios';
import { formatRupiah } from '../utils/currency';
import { calculateDistanceKm } from '../utils/distance';

const Dashboard = () => {
  const { user, logout, updateProfile } = useAuth();
  
  // Tab control state
  const [activeTab, setActiveTab] = useState('restaurants'); // 'restaurants', 'food', or 'wishlist'

  // Profile settings state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editPasswordConfirmation, setEditPasswordConfirmation] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Profile alerts state
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState(null);

  // Restaurant list state
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [restaurantMenuItems, setRestaurantMenuItems] = useState([]);
  const [restaurantMenuLoading, setRestaurantMenuLoading] = useState(false);
  const [restaurantMenuError, setRestaurantMenuError] = useState('');
  const [restaurantMenuCategory, setRestaurantMenuCategory] = useState('All');
  const restaurantMenuRequestId = useRef(0);
  const [userLocation, setUserLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Food list state
  const [menuItems, setMenuItems] = useState([]);
  const [menuItemsLoading, setMenuItemsLoading] = useState(true);

  // Filter drawer states (US-005)
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [minRating, setMinRating] = useState('');
  const [maxDistance, setMaxDistance] = useState('');
  const [foodCategory, setFoodCategory] = useState('All');
  const [priceBracket, setPriceBracket] = useState('All');

  // Food Detail modal states (US-006)
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [detailLoading, setDetailLoading] = useState(false);

  // Wishlist state (US-007)
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // Cart states (US-008)
  const [cart, setCart] = useState([]);
  const [cartSummary, setCartSummary] = useState({ subtotal: 0, delivery_fee: 0, grand_total: 0, total_quantity: 0 });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartConflict, setCartConflict] = useState(null);
  const [selectedFoodForConflict, setSelectedFoodForConflict] = useState(null);
  const [quantityForConflict, setQuantityForConflict] = useState(1);

  // Checkout & Orders states (US-009)
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Promo states (US-024)
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);

  useEffect(() => {
    if (!isCheckoutOpen) {
      setPromoCodeInput('');
      setAppliedPromo(null);
      setPromoError('');
    }
  }, [isCheckoutOpen]);

  // Review states (US-013)
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [reviewOrderId, setReviewOrderId] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isReviewLoading, setIsReviewLoading] = useState(false);

  // Recommendation states (US-014)
  const [recommendations, setRecommendations] = useState([]);
  const [preferenceText, setPreferenceText] = useState('Explore dishes to train your AI recommendations!');
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  // Trending states (US-015)
  const [trendingItems, setTrendingItems] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(false);

  // Chatbot states (US-015)
  const [chatMessages, setChatMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Halo! Saya asisten AI SmartFood Anda. Mau makan apa hari ini? Tanyakan apa saja, atau gunakan saran di bawah ini! 😊',
      menuItems: []
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Categories list
  const categories = ['All', 'Japanese', 'Italian', 'Burgers', 'Healthy', 'Indian', 'Desserts', 'Chinese', 'Mexican', 'Indonesian'];
  const foodCategories = ['All', 'Appetizer', 'Main Course', 'Dessert', 'Drink'];
  
  // Prepopulate edit forms when user updates
  useEffect(() => {
    if (user) {
      setEditName(user.name || '');
      setEditEmail(user.email || '');
    }
  }, [user, isEditing]);

  // Banner promotion states for US-033
  const [banners, setBanners] = useState([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);

  const fetchBanners = async () => {
    try {
      setBannersLoading(true);
      const response = await api.get('/banners');
      if (response.data.status === 'success') {
        setBanners(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching promo banners:', err);
    } finally {
      setBannersLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBannerIndex((prevIndex) => (prevIndex + 1) % banners.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [banners]);

  const getDistanceFromUser = (restaurant) => {
    if (!userLocation || !restaurant) return null;
    return calculateDistanceKm(
      userLocation.latitude,
      userLocation.longitude,
      restaurant.latitude,
      restaurant.longitude
    );
  };

  const filterByDistance = (items, distanceLimit) => {
    if (!distanceLimit || !userLocation) return items;
    return items.filter((item) => {
      const distance = getDistanceFromUser(item.restaurant || item);
      return distance !== null && distance <= Number(distanceLimit);
    });
  };

  const formatRestaurantDistance = (restaurant) => {
    const distance = getDistanceFromUser(restaurant);
    if (distance === null) {
      return userLocation ? 'Lokasi restoran belum diatur' : 'Gunakan lokasi untuk melihat jarak';
    }
    return `${distance.toFixed(1)} km`;
  };

  // Fetch restaurants with search/filter query
  const fetchRestaurants = async (search = '', category = 'All', rating = '', distance = '') => {
    setRestaurantsLoading(true);
    try {
      const response = await api.get('/restaurants', {
        params: {
          search: search || undefined,
          category: category !== 'All' ? category : undefined,
          min_rating: rating || undefined,
        }
      });
      if (response.data.status === 'success') {
        setRestaurants(filterByDistance(response.data.data, distance));
      }
    } catch (err) {
      console.error('Error fetching restaurants:', err);
    } finally {
      setRestaurantsLoading(false);
    }
  };

  // Fetch menu items with search/filter query
  const fetchMenuItems = async (search = '', category = 'All', priceBrk = 'All', rating = '', distance = '') => {
    setMenuItemsLoading(true);
    
    // Parse price brackets into min/max prices
    let minPrice = undefined;
    let maxPrice = undefined;
    if (priceBrk === 'under-5') {
      maxPrice = 5.00;
    } else if (priceBrk === '5-10') {
      minPrice = 5.00;
      maxPrice = 10.00;
    } else if (priceBrk === '10-15') {
      minPrice = 10.00;
      maxPrice = 15.00;
    } else if (priceBrk === 'over-15') {
      minPrice = 15.00;
    }

    try {
      const response = await api.get('/menu-items', {
        params: {
          search: search || undefined,
          category: category !== 'All' ? category : undefined,
          min_price: minPrice,
          max_price: maxPrice,
          min_rating: rating || undefined,
        }
      });
      if (response.data.status === 'success') {
        setMenuItems(filterByDistance(response.data.data, distance));
      }
    } catch (err) {
      console.error('Error fetching menu items:', err);
    } finally {
      setMenuItemsLoading(false);
    }
  };

  const handleOpenRestaurantDetails = async (restaurant) => {
    const requestId = ++restaurantMenuRequestId.current;
    setSelectedRestaurant(restaurant);
    setRestaurantMenuItems([]);
    setRestaurantMenuCategory('All');
    setRestaurantMenuError('');
    setRestaurantMenuLoading(true);

    try {
      const response = await api.get('/menu-items', {
        params: { restaurant_id: restaurant.id },
      });

      if (requestId !== restaurantMenuRequestId.current) return;
      if (response.data.status === 'success') {
        setRestaurantMenuItems(response.data.data);
      } else {
        setRestaurantMenuError('Menu restoran tidak dapat dimuat saat ini.');
      }
    } catch (err) {
      console.error('Error fetching restaurant menu:', err);
      if (requestId === restaurantMenuRequestId.current) {
        setRestaurantMenuError(err.response?.data?.message || 'Menu restoran tidak dapat dimuat saat ini.');
      }
    } finally {
      if (requestId === restaurantMenuRequestId.current) {
        setRestaurantMenuLoading(false);
      }
    }
  };

  const handleCloseRestaurantDetails = () => {
    restaurantMenuRequestId.current += 1;
    setSelectedRestaurant(null);
    setRestaurantMenuItems([]);
    setRestaurantMenuError('');
  };

  // Fetch wishlist (US-007)
  const fetchWishlist = async () => {
    setWishlistLoading(true);
    try {
      const response = await api.get('/wishlist');
      if (response.data.status === 'success') {
        setWishlist(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching wishlist:', err);
    } finally {
      setWishlistLoading(false);
    }
  };

  // Fetch cart details (US-008)
  const fetchCart = async () => {
    try {
      const response = await api.get('/cart', {
        params: userLocation || undefined,
      });
      if (response.data.status === 'success') {
        setCart(response.data.data.items);
        setCartSummary(response.data.data.summary);
      }
    } catch (err) {
      console.error('Error fetching cart:', err);
    }
  };

  const handleUseCurrentLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Browser ini tidak mendukung akses lokasi.');
      return;
    }

    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserLocation({
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
        setLocationLoading(false);
      },
      (error) => {
        console.error('Unable to get customer location:', error);
        setLocationError('Lokasi tidak dapat diakses. Izinkan akses lokasi pada browser lalu coba lagi.');
        setLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  // Toggle favorite wishlist state (US-007)
  const handleToggleWishlist = async (e, itemId) => {
    e.stopPropagation(); // prevent card detail click trigger
    try {
      const response = await api.post('/wishlist/toggle', { menu_item_id: itemId });
      if (response.data.status === 'success') {
        const isFav = response.data.data.favorited;

        // Dynamically update menuItems list status
        setMenuItems(prev => prev.map(item => {
          if (item.id === itemId) {
            return { ...item, is_wishlisted: isFav };
          }
          return item;
        }));

        // Dynamically update selected food details modal status
        setSelectedFood(prev => {
          if (prev && prev.id === itemId) {
            return { ...prev, is_wishlisted: isFav };
          }
          return prev;
        });

        // Dynamically update wishlist list status
        if (activeTab === 'wishlist') {
          fetchWishlist();
        } else {
          // pre-fetch background so switching tab reflects current status
          const responseWish = await api.get('/wishlist');
          if (responseWish.data.status === 'success') {
            setWishlist(responseWish.data.data);
          }
        }
      }
    } catch (err) {
      console.error('Error toggling wishlist:', err);
    }
  };

  // Add to cart handler (US-008)
  const handleAddToCart = async (itemId, qty = 1, clearFirst = false) => {
    try {
      const response = await api.post('/cart', {
        menu_item_id: itemId,
        quantity: qty,
        clear_cart: clearFirst ? 1 : 0
      });

      if (response.data.status === 'success') {
        setSuccess('Added to cart successfully!');
        setTimeout(() => setSuccess(''), 4000);
        handleCloseFoodDetail(); // Close details modal
        setCartConflict(null); // Clear conflict dialog
        setSelectedFoodForConflict(null);
        fetchCart(); // Refresh cart summary
        setIsCartOpen(true); // Eagerly open slide-out cart drawer!
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.status === 'conflict') {
        // Enforce single restaurant policy
        setCartConflict(err.response.data.data);
        
        // Find dish info so conflict modal can render names
        const food = menuItems.find(item => item.id === itemId) || selectedFood;
        setSelectedFoodForConflict(food);
        setQuantityForConflict(qty);
      } else {
        console.error('Error adding to cart:', err);
        setError('Failed to add item to cart.');
      }
    }
  };

  // Update cart item quantity (US-008)
  const handleUpdateCartQty = async (cartItemId, newQty) => {
    try {
      const response = await api.put(`/cart/${cartItemId}`, { quantity: newQty });
      if (response.data.status === 'success') {
        fetchCart();
      }
    } catch (err) {
      console.error('Error updating cart quantity:', err);
    }
  };

  // Remove single item from cart (US-008)
  const handleRemoveFromCart = async (cartItemId) => {
    try {
      const response = await api.delete(`/cart/${cartItemId}`);
      if (response.data.status === 'success') {
        fetchCart();
      }
    } catch (err) {
      console.error('Error removing item from cart:', err);
    }
  };

  // Clear cart (US-008)
  const handleClearCart = async () => {
    try {
      const response = await api.delete('/cart');
      if (response.data.status === 'success') {
        fetchCart();
      }
    } catch (err) {
      console.error('Error clearing cart:', err);
    }
  };

  // Debounced effect for live search and filter tags based on active tab
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (activeTab === 'restaurants') {
        fetchRestaurants(searchTerm, activeCategory, minRating, maxDistance);
      } else if (activeTab === 'food') {
        fetchMenuItems(searchTerm, foodCategory, priceBracket, minRating, maxDistance);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchTerm, activeCategory, foodCategory, priceBracket, minRating, maxDistance, activeTab, userLocation]);

  // Load wishlist when tab becomes active
  useEffect(() => {
    if (activeTab === 'wishlist') {
      fetchWishlist();
    }
  }, [activeTab]);

  // Load orders when tab becomes active
  useEffect(() => {
    if (activeTab === 'orders') {
      fetchOrders();
    }
  }, [activeTab]);

  // Load cart on initial mount
  useEffect(() => {
    fetchCart();
  }, [userLocation]);

  // Fetch placed orders (US-009)
  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const response = await api.get('/orders');
      if (response.data.status === 'success') {
        setOrders(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError('Failed to load order history.');
    } finally {
      setOrdersLoading(false);
    }
  };

  // Fetch AI Recommendations (US-014)
  const fetchRecommendations = async () => {
    setRecommendationsLoading(true);
    try {
      const response = await api.get('/recommendations');
      if (response.data.status === 'success') {
        setRecommendations(response.data.recommendations);
        setPreferenceText(response.data.preference_text);
      }
    } catch (err) {
      console.error('Error fetching recommendations:', err);
    } finally {
      setRecommendationsLoading(false);
    }
  };

  // Fetch AI Trending items (US-015)
  const fetchTrending = async () => {
    setTrendingLoading(true);
    try {
      const response = await api.get('/trending');
      if (response.data.status === 'success') {
        setTrendingItems(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching trending:', err);
    } finally {
      setTrendingLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'food') {
      fetchRecommendations();
      fetchTrending();
    }
  }, [activeTab]);

  // Apply promo code (US-024)
  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!promoCodeInput.trim()) {
      setPromoError('Please enter a promo code.');
      return;
    }

    if (cart.length === 0) {
      setPromoError('Your cart is empty.');
      return;
    }
    const restaurantId = cart[0].menu_item?.restaurant_id;
    if (!restaurantId) {
      setPromoError('Invalid restaurant link.');
      return;
    }

    setPromoLoading(true);
    setPromoError('');
    try {
      const response = await api.post('/cart/apply-promo', {
        code: promoCodeInput,
        restaurant_id: restaurantId,
      });

      if (response.data.status === 'success') {
        setAppliedPromo(response.data.data);
        setPromoCodeInput('');
      }
    } catch (err) {
      console.error('Error applying promo:', err);
      setPromoError(err.response?.data?.message || 'Invalid promo code.');
      setAppliedPromo(null);
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCodeInput('');
    setPromoError('');
  };

  // Place order checkout (US-009)
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!deliveryAddress.trim()) {
      setError('Please provide a delivery address.');
      return;
    }
    if (!userLocation) {
      setError('Gunakan lokasi perangkat Anda agar jarak dan ongkir dapat dihitung sebelum memesan.');
      return;
    }
    if (getDistanceFromUser(cartRestaurant) === null) {
      setError('Lokasi restoran belum tersedia. Hubungi restoran agar mereka memperbarui titik lokasinya.');
      return;
    }
    setIsCheckoutLoading(true);
    setError('');
    setSuccess('');
    try {
      const response = await api.post('/orders', {
        delivery_address: deliveryAddress,
        payment_method: paymentMethod,
        promo_code: appliedPromo ? appliedPromo.code : null,
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
      });

      if (response.data.status === 'success') {
        setSuccess('Order placed successfully! Enjoy your meal!');
        setTimeout(() => setSuccess(''), 5000);
        setIsCheckoutOpen(false);
        setDeliveryAddress(''); // reset address
        setPaymentMethod('Cash on Delivery'); // reset payment
        fetchCart(); // refresh/clear cart summary
        setActiveTab('orders'); // navigate to My Orders tab
      }
    } catch (err) {
      console.error('Error placing order:', err);
      setError(err.response?.data?.message || 'Failed to place order.');
    } finally {
      setIsCheckoutLoading(false);
    }
  };

  // Simulate next order status transition (US-011 test helper)
  const handleSimulateStatusTransition = async (orderId, currentStatus) => {
    const statusWorkflow = ['pending', 'preparing', 'ready', 'on_delivery', 'completed'];
    const currentIndex = statusWorkflow.indexOf(currentStatus);
    if (currentIndex === -1 || currentIndex === statusWorkflow.length - 1) {
      return; // completed or invalid
    }
    const nextStatus = statusWorkflow[currentIndex + 1];
    try {
      const response = await api.put(`/orders/${orderId}/status`, { status: nextStatus });
      if (response.data.status === 'success') {
        setOrders(prev => prev.map(o => o.id === orderId ? response.data.data : o));
      }
    } catch (err) {
      console.error('Error simulating status transition:', err);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      const response = await api.put(`/orders/${orderId}/status`, { status: 'cancelled' });
      if (response.data.status === 'success') {
        setOrders(prev => prev.map(o => o.id === orderId ? response.data.data : o));
      }
    } catch (err) {
      console.error('Error cancelling order:', err);
    }
  };

  // Submit rating and review (US-013)
  const handlePlaceReview = async (e) => {
    e.preventDefault();
    if (!reviewOrderId) return;
    
    setIsReviewLoading(true);
    setError('');
    setSuccess('');
    try {
      const response = await api.post('/reviews', {
        order_id: reviewOrderId,
        rating: reviewRating,
        comment: reviewComment,
      });

      if (response.data.status === 'success') {
        setSuccess('Thank you for your rating and review!');
        setTimeout(() => setSuccess(''), 5000);
        setIsReviewOpen(false);
        setReviewOrderId(null);
        setReviewRating(5);
        setReviewComment('');
        
        // Refresh orders list to hide the "Rate Order" button and reflect rating status
        fetchOrders();
        // Also background refresh restaurants to display updated average rating
        fetchRestaurants(searchTerm, activeCategory, minRating, maxDistance);
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      setError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setIsReviewLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError('Avatar image must not exceed 2MB.');
        return;
      }
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setError('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    setValidationErrors(null);

    if (editPassword && editPassword !== editPasswordConfirmation) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('name', editName);
    formData.append('email', editEmail);
    
    if (selectedFile) {
      formData.append('avatar', selectedFile);
    }
    
    if (editPassword) {
      formData.append('password', editPassword);
      formData.append('password_confirmation', editPasswordConfirmation);
    }

    const result = await updateProfile(formData);
    setLoading(false);

    if (result && result.success) {
      setSuccess('Your profile has been updated successfully!');
      setIsEditing(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      setEditPassword('');
      setEditPasswordConfirmation('');
      setTimeout(() => setSuccess(''), 5000);
    } else {
      setError(result.message || 'Profile update failed.');
      if (result.errors) {
        setValidationErrors(result.errors);
      }
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setSelectedFile(null);
    setPreviewUrl(null);
    setEditPassword('');
    setEditPasswordConfirmation('');
    setError('');
    setValidationErrors(null);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setActiveCategory('All');
    setFoodCategory('All');
    setPriceBracket('All');
    setMinRating('');
    setMaxDistance('');
  };

  const handleSendChatMessage = async (textToSend) => {
    const text = textToSend || chatInput;
    if (!text || !text.trim()) return;

    if (!textToSend) {
      setChatInput('');
    }

    const userMsgId = Date.now().toString();
    const newUserMessage = {
      id: userMsgId,
      sender: 'user',
      text: text
    };

    setChatMessages(prev => [...prev, newUserMessage]);
    setChatLoading(true);

    try {
      const response = await api.post('/chatbot', { message: text });
      if (response.data.status === 'success') {
        const aiMsg = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: response.data.message,
          menuItems: response.data.menu_items || []
        };
        setChatMessages(prev => [...prev, aiMsg]);
      }
    } catch (err) {
      console.error('Error sending message to chatbot:', err);
      const errorMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: 'Maaf, sepertinya terjadi kesalahan koneksi dengan sistem AI. Silakan coba lagi nanti.'
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleClearChatHistory = () => {
    setChatMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: 'Halo! Saya asisten AI SmartFood Anda. Mau makan apa hari ini? Tanyakan apa saja, atau gunakan saran di bawah ini! 😊',
        menuItems: []
      }
    ]);
  };

  const activeFiltersCount = () => {
    let count = 0;
    if (minRating) count++;
    if (maxDistance) count++;
    if (activeTab === 'restaurants' && activeCategory !== 'All') count++;
    if (activeTab === 'food') {
      if (foodCategory !== 'All') count++;
      if (priceBracket !== 'All') count++;
    }
    return count;
  };

  const restaurantMenuCategories = [
    'All',
    ...new Set(
      restaurantMenuItems
        .map((item) => item.category?.trim())
        .filter(Boolean)
    ),
  ];
  const filteredRestaurantMenuItems = restaurantMenuCategory === 'All'
    ? restaurantMenuItems
    : restaurantMenuItems.filter((item) => item.category === restaurantMenuCategory);
  const cartRestaurant = cart[0]?.menu_item?.restaurant;
  const cartDistance = getDistanceFromUser(cartRestaurant);
  const selectedFoodDistance = selectedFood
    ? getDistanceFromUser(selectedFood.restaurant)
    : null;

  // Open food details modal (US-006 fetcher)
  const handleOpenFoodDetail = async (idOrSlug) => {
    setDetailLoading(true);
    try {
      const response = await api.get(`/menu-items/${idOrSlug}`);
      if (response.data.status === 'success') {
        setSelectedFood(response.data.data);
        setQuantity(1);
      }
    } catch (err) {
      console.error('Error fetching food detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseFoodDetail = () => {
    setSelectedFood(null);
  };

  const handleIncrement = () => {
    setQuantity(prev => prev + 1);
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity(prev => prev - 1);
    }
  };

  // Keep the ETA based on the same rounded distance shown to the customer.
  const calculateDeliveryTime = (distance) => {
    if (distance === null || distance === undefined || distance === '') return null;

    const distanceKm = Number(distance);
    if (!Number.isFinite(distanceKm) || distanceKm < 0) return null;

    const displayedDistanceKm = Number(distanceKm.toFixed(1));
    return Math.max(20, Math.round(15 + displayedDistanceKm * 8));
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0b0c10] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading user session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0c10] text-white font-sans relative overflow-hidden">
      {/* Decorative gradient background glows */}
      <div className="absolute top-[-20%] right-[-20%] w-[60%] h-[60%] bg-gradient-to-bl from-orange-600/10 to-transparent rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-20%] w-[60%] h-[60%] bg-gradient-to-tr from-rose-600/10 to-transparent rounded-full blur-[140px] pointer-events-none" />

      {/* Loading Overlay for Detail Fetching */}
      {detailLoading && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-gray-300 font-semibold tracking-wide">Retrieving Dish Details...</p>
          </div>
        </div>
      )}

      {/* Navigation Header */}
      <header className="border-b border-white/5 bg-[#16171e]/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-orange-500 to-rose-500 rounded-xl">
              <UtensilsCrossed className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
              SmartFood AI
            </span>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/20 text-gray-300 hover:text-rose-400 font-medium rounded-xl transition-all duration-300 transform active:scale-95 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content container */}
      <main className="max-w-6xl mx-auto px-6 py-12 relative z-10">
        
        {/* Welcome Section */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Hello, <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">{user.name}</span>!
            </h2>
            <p className="text-gray-400 mt-2 text-sm md:text-base">
              Welcome to your SmartFood AI dashboard. Explore personalized recommendations and manage your profile.
            </p>
          </div>
        </div>

        {/* Promotional Slide Banner Carousel (US-033) */}
        {!bannersLoading && banners.length > 0 && (
          <div className="mb-12 relative rounded-3xl overflow-hidden group shadow-2xl border border-white/10 aspect-[21/9] md:aspect-[3/1] max-h-64 bg-black/45 flex items-center justify-center">
            {banners.map((slide, idx) => (
              <div 
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  idx === currentBannerIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              >
                {/* Background Banner image */}
                <img 
                  src={slide.image_url} 
                  alt={slide.title || 'Promo Slide'} 
                  className="w-full h-full object-cover brightness-[0.65]" 
                />
                
                {/* Text overlay details */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-6 md:p-8 space-y-2">
                  {slide.title && (
                    <h3 className="text-xl md:text-3xl font-black text-white leading-tight drop-shadow-md max-w-lg uppercase">
                      {slide.title}
                    </h3>
                  )}
                  {slide.link_url && (
                    <a 
                      href={slide.link_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 active:scale-95 transition-all self-start flex items-center gap-1.5"
                    >
                      Learn More <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}

            {/* Slider Dots indicators */}
            {banners.length > 1 && (
              <div className="absolute bottom-4 right-6 z-20 flex gap-2">
                {banners.map((_, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setCurrentBannerIndex(idx)}
                    className={`w-2.5 h-2.5 rounded-full border transition-all ${
                      idx === currentBannerIndex ? 'bg-orange-500 border-orange-500 scale-125' : 'bg-white/20 border-transparent hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Global Notifications */}
        {success && (
          <div className="mb-6 flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl text-emerald-400 text-sm shadow-lg shadow-emerald-500/5 animate-fade-in font-medium">
            <Check className="w-5 h-5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl text-rose-400 text-sm shadow-lg shadow-rose-500/5 animate-fade-in">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* User Profile Card */}
        <div className="bg-[#16171e]/60 backdrop-blur-xl border border-white/5 rounded-3xl p-8 shadow-2xl mb-12">
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
            <h3 className="text-lg font-bold text-gray-300 flex items-center gap-2">
              <User className="w-5 h-5 text-orange-400" />
              {isEditing ? 'Edit Profile' : 'Profile Details'}
            </h3>
            
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Edit Profile
              </button>
            )}
          </div>

          <form onSubmit={handleSave}>
            <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
              
              {/* Avatar Section */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative group">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Avatar Preview"
                      className="w-28 h-28 rounded-full object-cover border-2 border-dashed border-orange-500/60 shadow-lg shadow-orange-500/10"
                    />
                  ) : user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-28 h-28 rounded-full object-cover border-2 border-orange-500/50 shadow-lg shadow-orange-500/10"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-full bg-gradient-to-br from-orange-500/20 to-rose-500/20 border border-orange-500/30 flex items-center justify-center text-5xl font-black text-orange-400">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}

                  {isEditing && (
                    <label className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-300 border border-white/10">
                      <Camera className="w-6 h-6 text-white mb-1" />
                      <span className="text-[10px] font-semibold text-gray-300">Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                
                <div className="flex items-center gap-1">
                  {user.google_id ? (
                    <BadgeCheck className="w-4 h-4 text-emerald-400" title="Connected with Google" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-amber-400" title="Password Account" />
                  )}
                  <span className="text-[11px] font-semibold tracking-wider uppercase text-gray-500">
                    {user.google_id ? 'Google Verified' : 'Standard User'}
                  </span>
                </div>
              </div>

              {/* Profile Fields */}
              <div className="flex-1 w-full space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5 font-semibold">
                    Full Name
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#1e202b]/60 border border-white/5 focus:border-orange-500/50 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all text-sm"
                    />
                  ) : (
                    <div className="bg-[#1e202b]/40 border border-white/5 px-4 py-3 rounded-xl text-gray-200 text-sm">
                      {user.name}
                    </div>
                  )}
                  {validationErrors?.name && (
                    <p className="text-rose-500 text-xs mt-1">{validationErrors.name[0]}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5 font-semibold flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    Email Address
                  </label>
                  {isEditing ? (
                    <input
                      type="email"
                      required
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#1e202b]/60 border border-white/5 focus:border-orange-500/50 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all text-sm"
                    />
                  ) : (
                    <div className="bg-[#1e202b]/40 border border-white/5 px-4 py-3 rounded-xl text-gray-200 text-sm flex items-center justify-between">
                      <span>{user.email}</span>
                      {user.google_id && (
                        <span className="text-[10px] px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 rounded-full font-semibold">
                          Google Synced
                        </span>
                      )}
                    </div>
                  )}
                  {validationErrors?.email && (
                    <p className="text-rose-500 text-xs mt-1">{validationErrors.email[0]}</p>
                  )}
                </div>

                {isEditing && !user.google_id && (
                  <div className="pt-4 border-t border-white/5 space-y-4">
                    <h4 className="text-xs uppercase tracking-wider text-orange-400 font-bold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Change Password (Optional)
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] uppercase tracking-wider text-gray-500 mb-1 font-semibold">
                          New Password
                        </label>
                        <input
                          type="password"
                          placeholder="Leave blank to keep current"
                          value={editPassword}
                          onChange={(e) => setEditPassword(e.target.value)}
                          className="w-full px-4 py-2 bg-[#1e202b]/60 border border-white/5 focus:border-orange-500/50 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all text-sm"
                        />
                        {validationErrors?.password && (
                          <p className="text-rose-500 text-xs mt-1">{validationErrors.password[0]}</p>
                        )}
                      </div>
                      
                      <div>
                        <label className="block text-[11px] uppercase tracking-wider text-gray-500 mb-1 font-semibold">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          placeholder="Confirm new password"
                          value={editPasswordConfirmation}
                          onChange={(e) => setEditPasswordConfirmation(e.target.value)}
                          className="w-full px-4 py-2 bg-[#1e202b]/60 border border-white/5 focus:border-orange-500/50 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {isEditing && (
                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white font-medium rounded-xl text-sm transition-all duration-300 cursor-pointer flex items-center gap-1.5"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                    
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-semibold rounded-xl text-sm transition-all duration-300 transform active:scale-95 shadow-lg shadow-orange-500/10 flex items-center gap-1.5 cursor-pointer"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Discovery Hub - Tabs Selector */}
        <section className="mt-16">
          <div className="flex border-b border-white/5 mb-8">
            <button
              onClick={() => { setActiveTab('restaurants'); handleClearFilters(); }}
              className={`px-6 py-3 font-bold text-sm tracking-wider uppercase border-b-2 transition-all cursor-pointer ${
                activeTab === 'restaurants'
                  ? 'border-orange-500 text-orange-400'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              🍽️ Restaurants
            </button>
            <button
              onClick={() => { setActiveTab('food'); handleClearFilters(); }}
              className={`px-6 py-3 font-bold text-sm tracking-wider uppercase border-b-2 transition-all cursor-pointer ${
                activeTab === 'food'
                  ? 'border-orange-500 text-orange-400'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              🍔 Food Items
            </button>
            <button
              onClick={() => { setActiveTab('wishlist'); handleClearFilters(); }}
              className={`px-6 py-3 font-bold text-sm tracking-wider uppercase border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'wishlist'
                  ? 'border-orange-500 text-orange-400'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${activeTab === 'wishlist' ? 'fill-rose-500 text-rose-500' : 'text-gray-400'}`} />
              My Wishlist
            </button>
            <button
              onClick={() => { setActiveTab('orders'); handleClearFilters(); }}
              className={`px-6 py-3 font-bold text-sm tracking-wider uppercase border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'orders'
                  ? 'border-orange-500 text-orange-400'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <Package className={`w-4 h-4 ${activeTab === 'orders' ? 'text-orange-400' : 'text-gray-400'}`} />
              My Orders
            </button>
            <button
              onClick={() => { setActiveTab('chatbot'); handleClearFilters(); }}
              className={`px-6 py-3 font-bold text-sm tracking-wider uppercase border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'chatbot'
                  ? 'border-orange-500 text-orange-400'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <MessageSquare className={`w-4 h-4 ${activeTab === 'chatbot' ? 'text-orange-400' : 'text-gray-400'}`} />
              AI Chatbot
            </button>
          </div>

          {/* Search & Filter Trigger Header */}
          {activeTab !== 'wishlist' && activeTab !== 'orders' && activeTab !== 'chatbot' && (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-4">
              <div>
                <h3 className="text-2xl font-extrabold flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-orange-500 animate-pulse" />
                  {activeTab === 'restaurants' ? 'Discover Restaurants' : 'Search Delicious Food'}
                </h3>
                <p className="text-gray-400 text-sm mt-1">
                  {activeTab === 'restaurants' ? 'Browse and find your favorite food joints' : 'Find dishes, appetizers, and desserts by name'}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={locationLoading}
                    className="inline-flex items-center gap-2 rounded-xl border border-orange-500/20 bg-orange-500/10 px-3 py-2 text-xs font-bold text-orange-300 transition-colors hover:bg-orange-500/20 disabled:cursor-wait disabled:opacity-60"
                  >
                    <MapPin className="h-4 w-4" />
                    {locationLoading ? 'Mengambil lokasi...' : userLocation ? 'Perbarui lokasi saya' : 'Gunakan lokasi saya'}
                  </button>
                  <span className="text-[11px] text-gray-500">
                    {userLocation ? 'Jarak garis lurus dari lokasi perangkat' : 'Lokasi hanya dipakai untuk menghitung jarak dan ongkir.'}
                  </span>
                  {locationError && (
                    <span role="alert" className="w-full text-xs text-rose-400">{locationError}</span>
                  )}
                </div>
              </div>

              {/* Search Input Bar & Filter Toggle Button */}
              <div className="flex items-center gap-3 w-full md:max-w-xl">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={activeTab === 'restaurants' ? "Search restaurants or cuisines..." : "Search food items by name or keywords..."}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#16171e]/70 border border-white/5 focus:border-orange-500/50 rounded-2xl text-white text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all placeholder-gray-500"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Filters Toggle Button (US-005) */}
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-center gap-2 relative ${
                    isFilterOpen || activeFiltersCount() > 0
                      ? 'bg-orange-500/15 border-orange-500/40 text-orange-400'
                      : 'bg-[#16171e]/70 border-white/5 text-gray-400 hover:text-white hover:border-white/10'
                  }`}
                >
                  <SlidersHorizontal className="w-5 h-5" />
                  <span className="text-xs font-semibold hidden sm:inline">Filter</span>
                  {activeFiltersCount() > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-gradient-to-r from-orange-500 to-rose-500 text-white font-bold rounded-full text-[10px] flex items-center justify-center border border-black animate-scale-up">
                      {activeFiltersCount()}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Interactive Filters Panel (US-005 Drawer) */}
          {activeTab !== 'wishlist' && activeTab !== 'orders' && isFilterOpen && (
            <div className="bg-[#16171e]/90 backdrop-blur-xl border border-white/5 p-6 rounded-3xl mb-8 mt-4 shadow-2xl animate-fade-in">
              <div className="flex justify-between items-center mb-6 border-b border-white/5 pb-3">
                <span className="text-sm font-bold text-gray-300 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-orange-400" />
                  Refine Search Results
                </span>
                
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-xs text-gray-500 hover:text-orange-400 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset All Filters
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* Rating filter */}
                <div>
                  <span className="block text-xs uppercase tracking-wider text-gray-500 font-bold mb-3">
                    Minimum Rating
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setMinRating('')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                        minRating === ''
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      Any Rating
                    </button>
                    <button
                      type="button"
                      onClick={() => setMinRating('4.0')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                        minRating === '4.0'
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      ★ 4.0+
                    </button>
                    <button
                      type="button"
                      onClick={() => setMinRating('4.5')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                        minRating === '4.5'
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      ★ 4.5+
                    </button>
                  </div>
                </div>

                {/* Distance filter */}
                <div>
                  <span className="block text-xs uppercase tracking-wider text-gray-500 font-bold mb-3">
                    Maximum Distance
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setMaxDistance('')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                        maxDistance === ''
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      Any Proximity
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaxDistance('2')}
                      disabled={!userLocation}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                        maxDistance === '2'
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                      } ${userLocation ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                    >
                      Under 2 km
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaxDistance('5')}
                      disabled={!userLocation}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                        maxDistance === '5'
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                      } ${userLocation ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                    >
                      Under 5 km
                    </button>
                  </div>
                  {!userLocation && (
                    <p className="mt-2 text-[11px] text-gray-500">Aktifkan lokasi untuk memakai filter jarak.</p>
                  )}
                </div>

                {/* Categories filter - ONLY for Food Tab */}
                {activeTab === 'food' && (
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-gray-500 font-bold mb-3">
                      Food Category
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {foodCategories.map((fcat) => (
                        <button
                          key={fcat}
                          type="button"
                          onClick={() => setFoodCategory(fcat)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                            foodCategory === fcat
                              ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                              : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                          }`}
                        >
                          {fcat === 'All' ? 'All Food' : fcat}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Price Range filter - ONLY for Food Tab */}
                {activeTab === 'food' && (
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-gray-500 font-bold mb-3">
                      Price Range
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPriceBracket('All')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          priceBracket === 'All'
                            ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Any Price
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriceBracket('under-5')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          priceBracket === 'under-5'
                            ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Under Rp 5
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriceBracket('5-10')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          priceBracket === '5-10'
                            ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Rp 5 - Rp 10
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriceBracket('10-15')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          priceBracket === '10-15'
                            ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Rp 10 - Rp 15
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriceBracket('over-15')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          priceBracket === 'over-15'
                            ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Over Rp 15
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* Cuisine category pills - ONLY for Restaurants Tab */}
          {activeTab === 'restaurants' && (
            <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 text-xs font-semibold rounded-full transition-all shrink-0 cursor-pointer border ${
                    activeCategory === cat
                      ? 'bg-gradient-to-r from-orange-500 to-rose-500 border-transparent text-white shadow-lg shadow-orange-500/20'
                      : 'bg-[#16171e]/40 border-white/5 text-gray-400 hover:text-white hover:border-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Restaurants Tab Directory */}
          {activeTab === 'restaurants' && (
            restaurantsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="bg-[#16171e]/40 border border-white/5 rounded-3xl h-80 animate-pulse flex flex-col overflow-hidden">
                    <div className="h-44 bg-white/5" />
                    <div className="p-6 space-y-3 flex-1">
                      <div className="h-6 bg-white/5 rounded-md w-2/3" />
                      <div className="h-4 bg-white/5 rounded-md w-1/3" />
                      <div className="h-4 bg-white/5 rounded-md w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : restaurants.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                {restaurants.map((restaurant) => (
                  <button
                    type="button"
                    key={restaurant.id}
                    onClick={() => handleOpenRestaurantDetails(restaurant)}
                    className="group w-full cursor-pointer text-left bg-[#16171e]/60 backdrop-blur-xl border border-white/5 rounded-3xl overflow-hidden shadow-xl hover:border-orange-500/30 transition-all duration-300 flex flex-col"
                  >
                    <div className="h-44 overflow-hidden relative">
                      {restaurant.image_url ? (
                        <img
                          src={restaurant.image_url}
                          alt={restaurant.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-orange-500/20 to-rose-500/20 flex items-center justify-center text-orange-400">
                          No Image
                        </div>
                      )}
                      <div className="absolute top-4 right-4 px-2.5 py-1 bg-black/75 backdrop-blur-md rounded-full border border-white/10 flex items-center gap-1 text-xs font-bold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{Number(restaurant.rating).toFixed(1)}</span>
                      </div>
                      <div className="absolute bottom-4 left-4 px-2.5 py-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider shadow-lg">
                        {restaurant.category}
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-lg font-bold text-white group-hover:text-orange-400 transition-colors">
                          {restaurant.name}
                        </h4>
                        <p className="text-gray-400 text-xs mt-2 line-clamp-2 leading-relaxed">
                          {restaurant.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-gray-500 text-xs">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-gray-600 shrink-0" />
                          <span className="truncate max-w-[150px]">{restaurant.address}</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 bg-orange-500/10 text-orange-400 font-bold rounded">
                          {formatRestaurantDistance(restaurant)}
                        </span>
                      </div>
                      <span className="mt-4 block text-xs font-bold text-orange-400 group-hover:text-rose-400">
                        Lihat informasi &amp; menu →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-[#16171e]/30 border border-white/5 border-dashed rounded-3xl animate-fade-in">
                <RotateCcw className="w-10 h-10 text-gray-500 mx-auto mb-4 animate-spin-reverse" />
                <h4 className="text-lg font-semibold text-gray-300">No restaurants found</h4>
                <p className="text-gray-500 text-xs mt-1 px-4">
                  We couldn't find any restaurants matching the current search parameters or filter limits.
                </p>
                <button
                  onClick={handleClearFilters}
                  className="mt-6 px-4 py-2 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            )
          )}

          {/* Food Items Tab Directory */}
          {activeTab === 'food' && (
            <div className="space-y-6">
              {/* AI Recommendation Section (US-014) */}
              {!searchTerm && activeCategory === 'All' && (
                <div className="bg-gradient-to-r from-orange-500/10 via-rose-500/10 to-transparent border border-orange-500/20 rounded-3xl p-6 shadow-xl animate-fade-in mb-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-orange-400 animate-pulse fill-orange-400" />
                        <h3 className="text-base font-black tracking-tight text-white uppercase">
                          🤖 AI Personalized Recommendations
                        </h3>
                      </div>
                      <p className="text-gray-300 text-xs font-semibold">
                        {preferenceText}
                      </p>
                    </div>
                  </div>

                  {recommendationsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-black/25 border border-white/5 rounded-2xl h-24" />
                      ))}
                    </div>
                  ) : recommendations.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {recommendations.map((item) => (
                        <div
                          key={`rec-${item.id}`}
                          onClick={() => handleOpenFoodDetail(item.slug)}
                          className="group bg-[#16171e]/75 hover:bg-[#1c1e2b] border border-white/5 hover:border-orange-500/30 rounded-2xl p-4 transition-all duration-300 flex gap-4 cursor-pointer relative shadow-lg"
                        >
                          <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 relative bg-black/40">
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-orange-400 font-bold">
                                Food
                              </div>
                            )}
                          </div>

                          <div className="flex-1 flex flex-col justify-between min-w-0">
                            <div className="space-y-0.5">
                              <h4 className="text-xs font-bold text-white group-hover:text-orange-400 transition-colors line-clamp-1">
                                {item.name}
                              </h4>
                              {item.restaurant && (
                                <span className="text-[8px] font-bold text-orange-400 bg-orange-500/10 px-1.5 py-0.2 rounded border border-orange-500/10 inline-block truncate max-w-full">
                                  {item.restaurant.name}
                                </span>
                              )}
                              <p className="text-[9px] text-gray-400 line-clamp-1 leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            <div className="flex items-center justify-between mt-1 pt-1 border-t border-white/5">
                              <span className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
                                {item.flash_sale_price ? (
                                  <span className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-white/50 line-through">{formatRupiah(item.price)}</span>
                                    <span>{formatRupiah(item.flash_sale_price)}</span>
                                  </span>
                                ) : (
                                  formatRupiah(item.price)
                                )}
                              </span>
                              <span className="text-[9px] font-extrabold text-orange-400 hover:text-white transition-colors flex items-center gap-0.5">
                                Try dish →
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-gray-500 text-xs">
                      AI is cooking up your recommendations...
                    </div>
                  )}
                </div>
              )}

              {/* AI Trending Section (US-015) */}
              {!searchTerm && activeCategory === 'All' && (
                <div className="bg-[#16171e]/50 border border-white/5 rounded-3xl p-6 shadow-xl animate-fade-in mb-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-orange-500 animate-pulse text-lg">🔥</span>
                        <h3 className="text-base font-black tracking-tight text-white uppercase">
                          Viral & Trending Dishes
                        </h3>
                      </div>
                      <p className="text-gray-400 text-xs font-semibold">
                        Sesuai tren viral minggu ini dari seluruh customer di platform.
                      </p>
                    </div>
                  </div>

                  {trendingLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 animate-pulse">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="bg-black/25 border border-white/5 rounded-2xl h-48" />
                      ))}
                    </div>
                  ) : trendingItems.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {trendingItems.slice(0, 5).map((item, idx) => (
                        <div
                          key={`trending-${item.id}`}
                          onClick={() => handleOpenFoodDetail(item.slug)}
                          className="group bg-[#16171e]/80 hover:bg-[#1e202f] border border-white/5 hover:border-orange-500/20 rounded-2xl overflow-hidden transition-all duration-300 flex flex-col cursor-pointer relative shadow-lg"
                        >
                          {/* Rank badge overlay */}
                          <div className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-md text-[9px] font-black tracking-wide shadow-md">
                            🔥 #{idx + 1} Viral
                          </div>

                          <div className="h-28 overflow-hidden relative bg-black/20">
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-orange-400 font-bold">
                                Food
                              </div>
                            )}
                          </div>

                          <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                            <div className="space-y-0.5">
                              <h4 className="text-xs font-extrabold text-white group-hover:text-orange-400 transition-colors line-clamp-1">
                                {item.name}
                              </h4>
                              {item.restaurant && (
                                <p className="text-[9px] text-gray-500 font-bold truncate">
                                  {item.restaurant.name}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between pt-1.5 border-t border-white/5">
                              <span className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
                                {item.flash_sale_price ? (
                                  <span className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-white/50 line-through">{formatRupiah(item.price)}</span>
                                    <span>{formatRupiah(item.flash_sale_price)}</span>
                                  </span>
                                ) : (
                                  formatRupiah(item.price)
                                )}
                              </span>
                              <span className="text-[9px] font-extrabold text-orange-400 hover:text-white transition-colors">
                                View →
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-gray-500 text-xs">
                      Trending items are updating...
                    </div>
                  )}
                </div>
              )}

              {menuItemsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-[#16171e]/40 border border-white/5 rounded-3xl h-80 animate-pulse flex flex-col overflow-hidden">
                    <div className="h-44 bg-white/5" />
                    <div className="p-6 space-y-3 flex-1">
                      <div className="h-6 bg-white/5 rounded-md w-2/3" />
                      <div className="h-4 bg-white/5 rounded-md w-1/4" />
                      <div className="h-4 bg-white/5 rounded-md w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : menuItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                {menuItems.map((item) => (
                  <div
                    key={item.id}
                    className="group bg-[#16171e]/60 backdrop-blur-xl border border-white/5 rounded-3xl overflow-hidden shadow-xl hover:border-orange-500/30 transition-all duration-300 flex flex-col cursor-pointer relative"
                    onClick={() => handleOpenFoodDetail(item.slug)}
                  >
                    {/* cover image */}
                    <div className="h-40 overflow-hidden relative">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-orange-500/20 to-rose-500/20 flex items-center justify-center text-orange-400">
                          No Image
                        </div>
                      )}
                      
                      {/* Favorite Heart Button overlay (US-007) */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleWishlist(e, item.id)}
                        className="absolute top-4 left-4 z-10 p-2 bg-black/60 hover:bg-black/80 rounded-full border border-white/10 shadow-md group transition-all active:scale-[0.88] cursor-pointer"
                        title={item.is_wishlisted ? "Remove from favorites" : "Save to favorites"}
                      >
                        <Heart className={`w-3.5 h-3.5 transition-colors duration-300 ${item.is_wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400 group-hover:text-white'}`} />
                      </button>

                      {/* Price tag overlay / Flash sale support */}
                      <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5 z-10">
                        {item.flash_sale_price ? (
                          <>
                            <span className="px-2 py-0.5 bg-orange-500 text-white text-[8px] font-extrabold uppercase rounded border border-orange-400/20 animate-pulse tracking-wider">
                              ⚡ FLASH SALE
                            </span>
                            <div className="px-3 py-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-full font-bold text-sm shadow-md flex items-center gap-1.5">
                              <span className="text-[10px] text-white/60 line-through">{formatRupiah(item.price)}</span>
                              <span>{formatRupiah(item.flash_sale_price)}</span>
                            </div>
                          </>
                        ) : (
                          <div className="px-3 py-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-full font-bold text-sm shadow-md">
                            {formatRupiah(item.price)}
                          </div>
                        )}
                      </div>
                      
                      {/* category course badge */}
                      {item.category && (
                        <div className="absolute bottom-4 left-4 px-2 py-0.5 bg-black/60 border border-white/10 text-gray-300 rounded text-[9px] font-bold uppercase tracking-wider">
                          {item.category}
                        </div>
                      )}
                    </div>

                    {/* body */}
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="text-base font-bold text-white group-hover:text-orange-400 transition-colors line-clamp-1">
                            {item.name}
                          </h4>
                        </div>
                        {/* Parent Restaurant badge link */}
                        {item.restaurant && (
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-500/10">
                              <UtensilsCrossed className="w-3 h-3 text-orange-400" />
                              <span>{item.restaurant.name}</span>
                            </div>
                            <span className="text-[9px] font-bold text-gray-400" title="Jarak garis lurus">
                              📍 {formatRestaurantDistance(item.restaurant)}
                            </span>
                          </div>
                        )}
                        <p className="text-gray-400 text-xs mt-3 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      {/* View Details CTA */}
                      <div className="mt-6 pt-4 border-t border-white/5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation(); // prevent card double-trigger
                            handleOpenFoodDetail(item.slug);
                          }}
                          className="w-full py-2.5 bg-white/5 hover:bg-gradient-to-r hover:from-orange-500 hover:to-rose-500 hover:border-transparent text-gray-300 hover:text-white font-semibold text-xs rounded-xl border border-white/5 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97]"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          View Details
                        </button>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-[#16171e]/30 border border-white/5 border-dashed rounded-3xl animate-fade-in">
                <RotateCcw className="w-10 h-10 text-gray-500 mx-auto mb-4 animate-spin-reverse" />
                <h4 className="text-lg font-semibold text-gray-300">No dishes found</h4>
                <p className="text-gray-500 text-xs mt-1 px-4">
                  We couldn't find any dishes matching the current search parameters or filter limits.
                </p>
                <button
                  onClick={handleClearFilters}
                  className="mt-6 px-4 py-2 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            )}
            </div>
          )}

          {/* My Wishlist Tab Directory (US-007 View) */}
          {activeTab === 'wishlist' && (
            wishlistLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-[#16171e]/40 border border-white/5 rounded-3xl h-80 animate-pulse flex flex-col overflow-hidden">
                    <div className="h-44 bg-white/5" />
                    <div className="p-6 space-y-3 flex-1">
                      <div className="h-6 bg-white/5 rounded-md w-2/3" />
                      <div className="h-4 bg-white/5 rounded-md w-1/4" />
                      <div className="h-4 bg-white/5 rounded-md w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : wishlist.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                {wishlist.map((item) => (
                  <div
                    key={item.id}
                    className="group bg-[#16171e]/60 backdrop-blur-xl border border-white/5 rounded-3xl overflow-hidden shadow-xl hover:border-orange-500/30 transition-all duration-300 flex flex-col cursor-pointer relative"
                    onClick={() => handleOpenFoodDetail(item.slug)}
                  >
                    {/* cover image */}
                    <div className="h-40 overflow-hidden relative">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-orange-500/20 to-rose-500/20 flex items-center justify-center text-orange-400">
                          No Image
                        </div>
                      )}
                      
                      {/* Favorite Heart Button overlay */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleWishlist(e, item.id)}
                        className="absolute top-4 left-4 z-10 p-2 bg-black/60 hover:bg-black/80 rounded-full border border-white/10 shadow-md group transition-all active:scale-[0.88] cursor-pointer"
                        title="Remove from favorites"
                      >
                        <Heart className="w-3.5 h-3.5 transition-colors duration-300 fill-rose-500 text-rose-500" />
                      </button>

                      {/* Price tag overlay / Flash sale support */}
                      <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5 z-10">
                        {item.flash_sale_price ? (
                          <>
                            <span className="px-2 py-0.5 bg-orange-500 text-white text-[8px] font-extrabold uppercase rounded border border-orange-400/20 animate-pulse tracking-wider">
                              ⚡ FLASH SALE
                            </span>
                            <div className="px-3 py-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-full font-bold text-sm shadow-md flex items-center gap-1.5">
                              <span className="text-[10px] text-white/60 line-through">{formatRupiah(item.price)}</span>
                              <span>{formatRupiah(item.flash_sale_price)}</span>
                            </div>
                          </>
                        ) : (
                          <div className="px-3 py-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-full font-bold text-sm shadow-md">
                            {formatRupiah(item.price)}
                          </div>
                        )}
                      </div>
                      
                      {/* category course badge */}
                      {item.category && (
                        <div className="absolute bottom-4 left-4 px-2 py-0.5 bg-black/60 border border-white/10 text-gray-300 rounded text-[9px] font-bold uppercase tracking-wider">
                          {item.category}
                        </div>
                      )}
                    </div>

                    {/* body */}
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="text-base font-bold text-white group-hover:text-orange-400 transition-colors line-clamp-1">
                            {item.name}
                          </h4>
                        </div>
                        {/* Parent Restaurant badge link */}
                        {item.restaurant && (
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-500/10">
                              <UtensilsCrossed className="w-3 h-3 text-orange-400" />
                              <span>{item.restaurant.name}</span>
                            </div>
                            <span className="text-[9px] font-bold text-gray-400" title="Jarak garis lurus">
                              📍 {formatRestaurantDistance(item.restaurant)}
                            </span>
                          </div>
                        )}
                        <p className="text-gray-400 text-xs mt-3 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      {/* View Details CTA */}
                      <div className="mt-6 pt-4 border-t border-white/5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation(); // prevent card double-trigger
                            handleOpenFoodDetail(item.slug);
                          }}
                          className="w-full py-2.5 bg-white/5 hover:bg-gradient-to-r hover:from-orange-500 hover:to-rose-500 hover:border-transparent text-gray-300 hover:text-white font-semibold text-xs rounded-xl border border-white/5 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97]"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          View Details
                        </button>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-[#16171e]/30 border border-white/5 border-dashed rounded-3xl animate-fade-in">
                <Heart className="w-10 h-10 text-gray-600 mx-auto mb-4 animate-pulse" />
                <h4 className="text-lg font-semibold text-gray-300">Your wishlist is empty</h4>
                <p className="text-gray-500 text-xs mt-1 px-4">
                  Save your favorite dishes here by clicking the heart icon on any food card in the menu items list.
                </p>
                <button
                  onClick={() => setActiveTab('food')}
                  className="mt-6 px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-lg shadow-orange-500/10"
                >
                  Browse Dishes
                </button>
              </div>
            )
          )}

          {/* My Orders Tab Directory (US-009 View) */}
          {activeTab === 'orders' && (
            ordersLoading ? (
              <div className="space-y-6">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-[#16171e]/40 border border-white/5 rounded-3xl p-6 h-48 flex flex-col justify-between animate-pulse">
                    <div className="flex justify-between items-center">
                      <div className="h-6 bg-white/5 rounded-md w-1/4" />
                      <div className="h-6 bg-white/5 rounded-md w-1/6" />
                    </div>
                    <div className="h-4 bg-white/5 rounded-md w-1/3" />
                    <div className="h-12 bg-white/5 rounded-md w-full" />
                  </div>
                ))}
              </div>
            ) : orders.length > 0 ? (
              <div className="space-y-6 animate-fade-in">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-[#16171e]/60 backdrop-blur-xl border border-white/5 rounded-3xl p-6 shadow-xl hover:border-orange-500/10 transition-all duration-300"
                  >
                    {/* Order header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-white/5 gap-4">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-extrabold text-white">Order #{order.id}</span>
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            order.status === 'completed' ? 'bg-emerald-500/15 border border-emerald-500/25 text-emerald-400' :
                            order.status === 'preparing' ? 'bg-orange-500/15 border border-orange-500/25 text-orange-400' :
                            order.status === 'ready' ? 'bg-amber-500/15 border border-amber-500/25 text-amber-400' :
                            order.status === 'on_delivery' ? 'bg-indigo-500/15 border border-indigo-500/25 text-indigo-400' :
                            order.status === 'cancelled' ? 'bg-rose-500/15 border border-rose-500/25 text-rose-400' :
                            'bg-amber-500/15 border border-amber-500/25 text-amber-400 animate-pulse'
                          }`}>
                            {order.status === 'on_delivery' ? 'on delivery' : order.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-500 font-bold tracking-wider mt-1.5 uppercase flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(order.created_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 text-right">
                        <div className="text-left md:text-right">
                          <span className="text-[10px] text-gray-500 font-bold block uppercase tracking-wider">Grand Total</span>
                          <span className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
                            {formatRupiah(order.grand_total)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Order Tracking Progress Stepper (US-011) */}
                    {order.status !== 'cancelled' ? (
                      <div className="my-6 bg-black/10 border border-white/5 p-5 rounded-2xl">
                        <div className="flex justify-between items-center mb-4">
                          <span className="text-[10px] uppercase tracking-wider text-orange-400 font-extrabold block">
                            Order Progress Tracker
                          </span>
                          <span className="text-[9px] text-gray-500 font-semibold tracking-wider uppercase">
                            Status: <span className="text-white font-extrabold">{order.status === 'on_delivery' ? 'On Delivery' : order.status}</span>
                          </span>
                        </div>

                        <div className="relative flex items-center justify-between w-full mt-2 px-2">
                          {/* Background line */}
                          <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-white/5 rounded-full pointer-events-none" />

                          {/* Active colored line */}
                          <div 
                            className="absolute left-6 top-1/2 -translate-y-1/2 h-1 bg-gradient-to-r from-orange-500 to-rose-500 rounded-full transition-all duration-500 pointer-events-none" 
                            style={{
                              width: 
                                order.status === 'pending' ? '0%' :
                                order.status === 'preparing' ? '25%' :
                                order.status === 'ready' ? '50%' :
                                order.status === 'on_delivery' ? '75%' :
                                order.status === 'completed' ? '100%' : '0%'
                            }}
                          />

                          {/* Steps */}
                          {[
                            { status: 'pending', label: 'Placed', icon: '📝' },
                            { status: 'preparing', label: 'Preparing', icon: '🍳' },
                            { status: 'ready', label: 'Ready', icon: '🥡' },
                            { status: 'on_delivery', label: 'On Delivery', icon: '🏍️' },
                            { status: 'completed', label: 'Delivered', icon: '😋' },
                          ].map((step, idx) => {
                            const workflow = ['pending', 'preparing', 'ready', 'on_delivery', 'completed'];
                            const stepIndex = workflow.indexOf(step.status);
                            const currentStatusIndex = workflow.indexOf(order.status);
                            const isActive = stepIndex <= currentStatusIndex;
                            const isCurrent = stepIndex === currentStatusIndex;

                            return (
                              <div key={step.status} className="relative z-10 flex flex-col items-center">
                                <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs transition-all duration-300 ${
                                  isCurrent ? 'bg-gradient-to-br from-orange-500 to-rose-500 border-transparent text-white ring-4 ring-orange-500/20 scale-110 shadow-lg shadow-orange-500/10' :
                                  isActive ? 'bg-[#1e202b] border-orange-500 text-orange-400 font-bold' :
                                  'bg-[#16171e] border-white/5 text-gray-500'
                                }`}>
                                  {step.icon}
                                </div>
                                <span className={`text-[10px] font-black tracking-wide mt-2 ${
                                  isCurrent ? 'text-orange-400 font-black' :
                                  isActive ? 'text-gray-300 font-bold' :
                                  'text-gray-600 font-medium'
                                }`}>
                                  {step.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="my-6 bg-rose-500/5 border border-rose-500/10 p-4 rounded-2xl flex items-center gap-3 text-rose-400 text-xs font-semibold">
                        <AlertCircle className="w-5 h-5 shrink-0 animate-pulse" />
                        <span>This order was cancelled. Please start a new order.</span>
                      </div>
                    )}

                    {/* Order Details Body */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
                      <div className="lg:col-span-2 space-y-3">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold block mb-1">Items</span>
                        {order.order_items?.map((item) => (
                          <div key={item.id} className="flex items-center justify-between text-sm bg-black/20 px-4 py-2.5 rounded-xl border border-white/5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-orange-400">{item.quantity}x</span>
                              <span className="text-white font-medium">{item.menu_item?.name || 'Deleted Dish'}</span>
                            </div>
                            <span className="text-gray-300 font-semibold">{formatRupiah(Number(item.price) * item.quantity)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="bg-black/10 border border-white/5 p-4 rounded-2xl space-y-4">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-orange-400 font-extrabold flex items-center gap-1 mb-1">
                            <UtensilsCrossed className="w-3.5 h-3.5" />
                            Restaurant
                          </span>
                          <h4 className="font-extrabold text-sm text-white">{order.restaurant?.name}</h4>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold flex items-center gap-1 mb-1">
                            <MapPin className="w-3.5 h-3.5" />
                            Delivery Address
                          </span>
                          <p className="text-gray-300 text-xs leading-relaxed line-clamp-2">{order.delivery_address}</p>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-2 border-t border-white/5">
                          <span className="text-gray-400 font-medium flex items-center gap-1">
                            <CreditCard className="w-3.5 h-3.5 text-gray-500" />
                            Payment Method
                          </span>
                          <span className="text-white font-extrabold">{order.payment_method}</span>
                        </div>
                      </div>
                    </div>

                    {/* Customer Action Controls (US-013 Reviews UI) */}
                    {order.status === 'completed' && (
                      <div className="mt-6 pt-4 border-t border-white/5 flex flex-col gap-3">
                        {order.review ? (
                          <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-2xl space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-extrabold flex items-center gap-1">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                Your Rating
                              </span>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3.5 h-3.5 ${
                                      star <= order.review.rating
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-gray-600'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                            {order.review.comment && (
                              <p className="text-gray-300 text-xs italic font-medium leading-relaxed">
                                "{order.review.comment}"
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setReviewOrderId(order.id);
                                setReviewRating(5);
                                setReviewComment('');
                                setIsReviewOpen(true);
                              }}
                              className="px-5 py-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 active:scale-95 flex items-center gap-1.5"
                            >
                              <Star className="w-3.5 h-3.5 fill-white text-white animate-pulse" />
                              Rate Order
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Developer Simulation Controls (US-011 Simulation UI) */}
                    <div className="mt-6 pt-4 border-t border-white/5 flex flex-wrap gap-2.5 justify-end">
                      {order.status !== 'completed' && order.status !== 'cancelled' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSimulateStatusTransition(order.id, order.status)}
                            className="px-3.5 py-1.5 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                          >
                            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                            Simulate Next Step
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.id)}
                            className="px-3.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                          >
                            <X className="w-3.5 h-3.5" />
                            Cancel Order
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-[#16171e]/30 border border-white/5 border-dashed rounded-3xl animate-fade-in">
                <Package className="w-10 h-10 text-gray-600 mx-auto mb-4 animate-pulse" />
                <h4 className="text-lg font-semibold text-gray-300">No orders placed yet</h4>
                <p className="text-gray-500 text-xs mt-1 px-4">
                  Your order history is empty. Go ahead and place your first delicious meal from our selection of premium restaurants!
                </p>
                <button
                  onClick={() => setActiveTab('food')}
                  className="mt-6 px-4 py-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-lg shadow-orange-500/10"
                >
                  Order Food Now
                </button>
              </div>
            )
          )}

          {activeTab === 'chatbot' && (
            <div className="bg-[#16171e]/60 backdrop-blur-xl border border-white/5 rounded-3xl p-6 shadow-2xl animate-fade-in flex flex-col h-[650px] relative overflow-hidden">
              {/* Chatbot Header */}
              <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-orange-500 to-rose-500 rounded-xl">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-white">SmartFood AI Bot</h4>
                    <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Online & Ready to Help
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearChatHistory}
                  className="px-3 py-1.5 bg-white/5 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/20 text-gray-400 hover:text-rose-400 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Chat
                </button>
              </div>

              {/* Chat Messages Body */}
              <div className="flex-1 overflow-y-auto pr-2 space-y-4 mb-4 scrollbar-thin">
                {chatMessages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white font-medium rounded-tr-none shadow-lg shadow-orange-500/5'
                        : 'bg-[#1e202b] border border-white/5 text-gray-100 rounded-tl-none'
                    }`}>
                      {msg.sender === 'ai' && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <Bot className="w-4 h-4 text-orange-400" />
                          <span className="text-[10px] font-black tracking-wider uppercase text-orange-400">AI Assistant</span>
                        </div>
                      )}
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                      {/* Matching Food Items Slider/Grid inside AI Bubbles */}
                      {msg.sender === 'ai' && msg.menuItems && msg.menuItems.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                          <p className="text-[10px] uppercase tracking-wider text-orange-400 font-extrabold">
                            Rekomendasi Menu:
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {msg.menuItems.map((item) => (
                              <div
                                key={`chat-item-${msg.id}-${item.id}`}
                                onClick={() => handleOpenFoodDetail(item.slug)}
                                className="group/item bg-black/35 hover:bg-black/50 border border-white/5 hover:border-orange-500/20 rounded-xl p-3 transition-all duration-300 flex gap-3 cursor-pointer"
                              >
                                <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 relative bg-black/40">
                                  {item.image_url ? (
                                    <img
                                      src={item.image_url}
                                      alt={item.name}
                                      className="w-full h-full object-cover transition-transform duration-500 group-hover/item:scale-105"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[10px] text-orange-400 font-bold">
                                      Food
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col justify-between">
                                  <div>
                                    <h5 className="text-xs font-bold text-white group-hover/item:text-orange-400 transition-colors truncate font-sans">
                                      {item.name}
                                    </h5>
                                    {item.restaurant && (
                                      <p className="text-[8px] font-semibold text-gray-400 truncate">
                                        🏪 {item.restaurant.name}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between mt-1">
                                    <span className="text-[10px] font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
                                      {item.flash_sale_price ? (
                                        <span className="flex items-center gap-1.5">
                                          <span className="text-[8px] text-gray-500 line-through">{formatRupiah(item.price)}</span>
                                          <span>{formatRupiah(item.flash_sale_price)}</span>
                                        </span>
                                      ) : (
                                        formatRupiah(item.price)
                                      )}
                                    </span>
                                    <span className="text-[9px] font-bold text-orange-400 hover:text-white transition-colors">
                                      Order →
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* AI Typing Indicator */}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-[#1e202b] border border-white/5 text-gray-100 rounded-2xl rounded-tl-none p-4 flex items-center gap-2">
                      <Bot className="w-4 h-4 text-orange-400 animate-pulse" />
                      <div className="flex gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Suggestions Chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-3 scrollbar-none border-t border-white/5 pt-3">
                {[
                  { text: 'Saya ingin makanan pedas 🌶️', val: 'Saya ingin makanan pedas' },
                  { text: 'Ada sushi segar? 🍣', val: 'Ada sushi segar?' },
                  { text: 'Rekomendasi makanan sehat 🥗', val: 'Saya sedang diet' },
                  { text: 'Saya ingin pencuci mulut manis 🍰', val: 'Saya ingin makanan manis untuk penutup' },
                ].map((chip) => (
                  <button
                    key={chip.val}
                    type="button"
                    onClick={() => handleSendChatMessage(chip.val)}
                    disabled={chatLoading}
                    className="px-4 py-2 bg-[#16171e]/60 hover:bg-[#1e202b] border border-white/5 hover:border-orange-500/20 text-gray-300 hover:text-white text-xs font-semibold rounded-full transition-all shrink-0 cursor-pointer disabled:opacity-50 disabled:pointer-events-none active:scale-95"
                  >
                    {chip.text}
                  </button>
                ))}
              </div>

              {/* Chat Input Footer Form */}
              <form
                onSubmit={(e) => { e.preventDefault(); handleSendChatMessage(); }}
                className="flex items-center gap-3 mt-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Tanyakan sesuatu pada AI (misal: 'saya mau makan ayam geprek')..."
                  disabled={chatLoading}
                  className="flex-1 px-4 py-3 bg-[#16171e]/70 border border-white/5 focus:border-orange-500/50 rounded-2xl text-white text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all placeholder-gray-500 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="p-3 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white rounded-2xl shadow-lg shadow-orange-500/10 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center animate-scale-up"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          )}
        </section>
      </main>

      {/* Floating Shopping Cart Button (US-008 Counter) */}
      <button
        type="button"
        onClick={() => setIsCartOpen(!isCartOpen)}
        className="fixed bottom-6 right-6 z-40 p-4 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white rounded-full shadow-2xl transition-all hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center border border-white/10 group"
      >
        <ShoppingBag className="w-6 h-6" />
        {cartSummary.total_quantity > 0 && (
          <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-[#0b0c10] animate-pulse">
            {cartSummary.total_quantity}
          </span>
        )}
      </button>

      {/* Slide-over Shopping Cart Drawer UI (US-008 Drawer) */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setIsCartOpen(false)} />
          
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-[#16171e]/95 backdrop-blur-2xl border-l border-white/5 shadow-2xl flex flex-col animate-slide-in">
              {/* Header */}
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-orange-400" />
                  Your Order Cart
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="p-1.5 bg-white/5 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white cursor-pointer border border-white/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-none">
                {cart.length > 0 ? (
                  cart.map((item) => (
                    <div key={item.id} className="flex gap-4 p-3 bg-[#1e202b]/60 border border-white/5 rounded-2xl">
                      {/* item thumbnail */}
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                        {item.menu_item?.image_url ? (
                          <img
                            src={item.menu_item.image_url}
                            alt={item.menu_item.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-white/5 flex items-center justify-center text-xs">
                            No Photo
                          </div>
                        )}
                      </div>

                      {/* item details */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-white line-clamp-1">
                            {item.menu_item?.name}
                          </h4>
                          <span className="text-[10px] text-orange-400/90 font-medium">
                            {item.menu_item?.restaurant?.name}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs font-black text-gray-300">
                            {formatRupiah((item.menu_item?.flash_sale_price ? Number(item.menu_item.flash_sale_price) : Number(item.menu_item?.price)) * item.quantity)}
                          </span>

                          {/* Item Quantity counter controls */}
                          <div className="flex items-center gap-2.5 bg-black/40 border border-white/5 px-2 py-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() => handleUpdateCartQty(item.id, item.quantity - 1)}
                              className="p-0.5 bg-white/5 hover:bg-rose-500/10 rounded text-gray-400 hover:text-rose-400 active:scale-95"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-black text-white w-4 text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateCartQty(item.id, item.quantity + 1)}
                              className="p-0.5 bg-white/5 hover:bg-emerald-500/10 rounded text-gray-400 hover:text-emerald-400 active:scale-95"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* delete item */}
                      <button
                        type="button"
                        onClick={() => handleRemoveFromCart(item.id)}
                        className="p-1 text-gray-600 hover:text-rose-400 cursor-pointer self-start transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 text-gray-500">
                    <ShoppingBag className="w-12 h-12 text-gray-700 mx-auto mb-4 animate-bounce" />
                    <h4 className="font-semibold text-gray-400 text-sm">Your cart is empty</h4>
                    <p className="text-[11px] text-gray-600 mt-1 max-w-[200px] mx-auto">
                      Add delicious signature dishes from the menu to start your order!
                    </p>
                  </div>
                )}
              </div>

              {/* Order Summary & Footer Actions */}
              {cart.length > 0 && (
                <div className="p-6 border-t border-white/5 bg-[#16171e] shrink-0 space-y-4">
                  <div className="space-y-2 text-sm text-gray-400 font-medium">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="text-white">{formatRupiah(cartSummary.subtotal)}</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-gray-500" />
                        Delivery Fee ({cartDistance === null ? formatRestaurantDistance(cartRestaurant) : `${cartDistance.toFixed(1)} km`})
                      </span>
                      <span className="text-white">
                        {cartDistance === null ? 'Belum dihitung' : formatRupiah(cartSummary.delivery_fee)}
                      </span>
                    </div>
                    
                    <div className="pt-3 border-t border-white/5 flex justify-between items-center text-base font-black">
                      <span className="text-white font-extrabold">Total Price</span>
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400 text-lg">
                        {cartDistance === null ? 'Aktifkan lokasi untuk menghitung total' : formatRupiah(cartSummary.grand_total)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col gap-3">
                    {/* Checkout Order */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartOpen(false);
                        setError('');
                        setIsCheckoutOpen(true);
                      }}
                      className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-sm rounded-2xl transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-orange-500/10 active:scale-95"
                    >
                      Proceed to Checkout
                    </button>
                    
                    {/* Clear all cart */}
                    <button
                      type="button"
                      onClick={handleClearCart}
                      className="text-xs text-gray-500 hover:text-rose-400 transition-colors font-semibold py-1 cursor-pointer"
                    >
                      Clear Entire Cart
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Single Restaurant Ordering Policy Conflict Dialog (US-008 Confirm box) */}
      {cartConflict && selectedFoodForConflict && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md bg-[#16171e] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6 animate-scale-up">
            
            {/* Warning Header */}
            <div className="flex items-center gap-3 text-amber-500">
              <div className="p-2 bg-amber-500/10 rounded-full border border-amber-500/20">
                <AlertCircle className="w-6 h-6 text-amber-500 animate-pulse" />
              </div>
              <h4 className="text-base font-black text-white">
                Replace Shopping Cart?
              </h4>
            </div>

            {/* Warning Body */}
            <p className="text-gray-300 text-sm leading-relaxed">
              Your cart currently contains delicious dishes from <span className="font-extrabold text-orange-400">"{cartConflict.current_restaurant.name}"</span>. 
              Adding this dish from <span className="font-extrabold text-orange-400">"{cartConflict.new_restaurant.name}"</span> will discard your current selections.
            </p>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setCartConflict(null); setSelectedFoodForConflict(null); }}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white font-semibold rounded-xl text-xs cursor-pointer transition-all active:scale-95"
              >
                Go Back
              </button>
              
              <button
                type="button"
                onClick={() => handleAddToCart(selectedFoodForConflict.id, quantityForConflict, true)}
                className="px-5 py-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white font-extrabold rounded-xl text-xs cursor-pointer shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 transition-all active:scale-95"
              >
                Start New Order
              </button>
            </div>

          </div>
        </div>
      )}

      {selectedRestaurant && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in"
          onClick={handleCloseRestaurantDetails}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="restaurant-details-title"
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#16171e] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative h-48 shrink-0 bg-gradient-to-br from-orange-500/20 to-rose-500/20 sm:h-60">
              {selectedRestaurant.image_url && (
                <img
                  src={selectedRestaurant.image_url}
                  alt={selectedRestaurant.name}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20" />
              <button
                type="button"
                onClick={handleCloseRestaurantDetails}
                aria-label="Close restaurant details"
                className="absolute right-4 top-4 rounded-full border border-white/10 bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <span className="mb-2 inline-flex rounded-full bg-orange-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {selectedRestaurant.category}
                  </span>
                  <h2 id="restaurant-details-title" className="text-2xl font-black text-white sm:text-3xl">
                    {selectedRestaurant.name}
                  </h2>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/70 px-3 py-1.5 text-sm font-bold text-amber-400">
                  <Star className="h-4 w-4 fill-amber-400" />
                  {Number(selectedRestaurant.rating || 0).toFixed(1)}
                </span>
              </div>
            </div>

            <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
              <div className="mb-6 space-y-3">
                <p className="flex items-center gap-2 text-sm text-gray-400">
                  <MapPin className="h-4 w-4 shrink-0 text-rose-400" />
                  {selectedRestaurant.address || 'Alamat belum tersedia'}
                </p>
                <p className="text-sm leading-relaxed text-gray-300">
                  {selectedRestaurant.description || 'Informasi restoran belum tersedia.'}
                </p>
              </div>

              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">Menu restoran</h3>
                    <p className="mt-1 text-xs text-gray-500">Pilih menu untuk melihat detail dan memesan.</p>
                  </div>
                  <span className="rounded-lg bg-orange-500/10 px-2.5 py-1 text-xs font-bold text-orange-400" title="Jarak garis lurus dari lokasi perangkat">
                    {formatRestaurantDistance(selectedRestaurant)}
                  </span>
                </div>

                {restaurantMenuCategories.length > 1 && (
                  <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
                    {restaurantMenuCategories.map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setRestaurantMenuCategory(category)}
                        className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                          restaurantMenuCategory === category
                            ? 'border-orange-500 bg-orange-500 text-white'
                            : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        {category === 'All' ? 'Semua kategori' : category}
                      </button>
                    ))}
                  </div>
                )}

                {restaurantMenuLoading ? (
                  <div className="flex justify-center py-10">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-orange-500/30 border-t-orange-500" />
                  </div>
                ) : restaurantMenuError ? (
                  <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
                    {restaurantMenuError}
                  </p>
                ) : filteredRestaurantMenuItems.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {filteredRestaurantMenuItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          handleCloseRestaurantDetails();
                          handleOpenFoodDetail(item.id);
                        }}
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/5 bg-[#1e202b]/70 p-3 text-left transition-colors hover:border-orange-500/30"
                      >
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white/5">
                          {item.image_url ? (
                            <img src={item.image_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-gray-500">No image</div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-orange-400">
                            {item.category || 'Menu'}
                          </span>
                          <h4 className="mt-1 truncate text-sm font-bold text-white">{item.name}</h4>
                          <p className="mt-1 line-clamp-2 text-xs text-gray-500">{item.description}</p>
                          <span className="mt-2 block text-sm font-extrabold text-rose-400">
                            {formatRupiah(item.flash_sale_price || item.price)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center">
                    <UtensilsCrossed className="mx-auto mb-2 h-8 w-8 text-gray-600" />
                    <p className="text-sm font-semibold text-gray-300">Belum ada menu tersedia di kategori ini.</p>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Premium Food Detail Glassmorphic Modal (US-006) */}
      {selectedFood && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md transition-all duration-300 animate-fade-in"
          onClick={handleCloseFoodDetail}
        >
          <div 
            className="relative w-full max-w-lg bg-[#16171e]/90 border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-scale-up flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()} // prevent overlay close
          >
            {/* Close Button */}
            <button
              onClick={handleCloseFoodDetail}
              className="absolute top-4 right-4 z-10 p-2 bg-black/60 hover:bg-black/80 rounded-full text-gray-400 hover:text-white cursor-pointer transition-colors border border-white/5 shadow-lg"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Food Banner Image */}
            <div className="h-56 relative w-full overflow-hidden shrink-0">
              {selectedFood.image_url ? (
                <img
                  src={selectedFood.image_url}
                  alt={selectedFood.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-orange-500/20 to-rose-500/20 flex items-center justify-center text-orange-400 font-extrabold">
                  No Image
                </div>
              )}
              {/* Category tag and price on banner */}
              <div className="absolute bottom-4 left-4 flex gap-2">
                <span className="px-3 py-1 bg-black/60 border border-white/10 text-white rounded-lg text-xs font-bold uppercase tracking-wider">
                  {selectedFood.category}
                </span>
                <span className="px-3 py-1 bg-emerald-500/90 text-white rounded-lg text-xs font-extrabold shadow-md">
                  In Stock
                </span>
              </div>

              {/* Heart Wishlist toggler inside modal */}
              <button
                type="button"
                onClick={(e) => handleToggleWishlist(e, selectedFood.id)}
                className="absolute bottom-4 right-4 p-2.5 bg-black/60 hover:bg-black/85 rounded-xl border border-white/10 shadow-lg text-white transition-all active:scale-95 cursor-pointer"
                title={selectedFood.is_wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              >
                <Heart className={`w-5 h-5 transition-colors ${selectedFood.is_wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-300'}`} />
              </button>
            </div>

            {/* Scrollable details body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 scrollbar-none">
              
              {/* Title & Price */}
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="text-2xl font-black tracking-tight text-white leading-tight">
                    {selectedFood.name}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  {selectedFood.flash_sale_price ? (
                    <div className="flex flex-col items-end">
                      <span className="px-2 py-0.5 bg-orange-500 text-white text-[8px] font-extrabold uppercase rounded border border-orange-400/20 animate-pulse tracking-wider mb-1">
                        ⚡ FLASH SALE
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500 line-through font-bold">{formatRupiah(selectedFood.price)}</span>
                        <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
                          {formatRupiah(selectedFood.flash_sale_price)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
                      {formatRupiah(selectedFood.price)}
                    </span>
                  )}
                  <span className="block text-[10px] text-gray-500 font-semibold tracking-wider uppercase mt-0.5">
                    Per Portion
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <span className="block text-[10px] uppercase tracking-wider text-gray-500 font-extrabold">
                  Description
                </span>
                <p className="text-gray-300 text-sm leading-relaxed font-medium">
                  {selectedFood.description || 'No description available for this signature dish.'}
                </p>
              </div>

              {/* Restaurant Info Panel */}
              {selectedFood.restaurant && (
                <div className="bg-[#1e202b]/60 border border-white/5 p-4 rounded-2xl space-y-3 shadow-inner">
                  <span className="block text-[10px] uppercase tracking-wider text-orange-400 font-extrabold flex items-center gap-1">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-orange-400" />
                    Prepared By
                  </span>
                  
                  <div className="flex justify-between items-center gap-3">
                    <div>
                      <h4 className="font-extrabold text-sm text-white">
                        {selectedFood.restaurant.name}
                      </h4>
                      <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                        <span className="truncate max-w-[200px]">{selectedFood.restaurant.address}</span>
                      </p>
                    </div>

                    <div className="text-right flex flex-col items-end shrink-0">
                      <div className="flex items-center gap-1 text-xs font-extrabold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{Number(selectedFood.restaurant.rating).toFixed(1)}</span>
                      </div>
                      
                      <span className="text-[10px] text-gray-400 font-semibold mt-1" title="Jarak garis lurus">
                        📍 {formatRestaurantDistance(selectedFood.restaurant)}
                      </span>
                    </div>
                  </div>

                  {/* Delivery Calculator Box */}
                  <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
                    <span
                      className="flex items-center gap-1 font-medium"
                      title="Estimasi mencakup waktu persiapan dan perjalanan berdasarkan jarak garis lurus, bukan rute jalan."
                    >
                      <Clock className="w-3.5 h-3.5 text-gray-500" />
                      Estimasi pengantaran
                    </span>
                    <span className="font-extrabold text-white">
                      {selectedFoodDistance === null
                        ? 'Aktifkan lokasi untuk estimasi'
                        : `~ ${calculateDeliveryTime(selectedFoodDistance)} menit`}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Order Action Footer */}
            <div className="p-6 border-t border-white/5 bg-[#16171e] shrink-0 space-y-4">
              <div className="flex items-center justify-between">
                
                {/* Quantity increment decrement controls */}
                <div className="flex items-center gap-3.5 bg-[#1e202b] border border-white/5 px-3 py-1.5 rounded-2xl">
                  <button
                    onClick={handleDecrement}
                    className="p-1 bg-white/5 hover:bg-rose-500/10 hover:text-rose-400 border border-white/5 rounded-xl text-gray-400 cursor-pointer active:scale-95 transition-all"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-sm font-black w-6 text-center text-white">
                    {quantity}
                  </span>
                  <button
                    onClick={handleIncrement}
                    className="p-1 bg-white/5 hover:bg-emerald-500/10 hover:text-emerald-400 border border-white/5 rounded-xl text-gray-400 cursor-pointer active:scale-95 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Total dynamic calculator */}
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold block">
                    Total Price
                  </span>
                  <span className="text-xl font-black text-white">
                    {formatRupiah((selectedFood.flash_sale_price ? Number(selectedFood.flash_sale_price) : Number(selectedFood.price)) * quantity)}
                  </span>
                </div>
              </div>

              {/* Add to Order CTA (Cart Integrator) */}
              <button
                type="button"
                onClick={() => handleAddToCart(selectedFood.id, quantity)}
                className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-sm rounded-2xl transition-all duration-300 transform active:scale-[0.98] shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-5 h-5 text-white" />
                Add {quantity} to Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Form Glassmorphic Modal (US-009) */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm transition-all duration-300 animate-fade-in">
          <form 
            onSubmit={handlePlaceOrder}
            className="relative w-full max-w-md bg-[#16171e]/90 border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-scale-up flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-orange-400" />
                Checkout Order
              </h3>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1.5 bg-white/5 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white cursor-pointer border border-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 scrollbar-none">
              
              {error && (
                <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-white">Lokasi untuk menghitung jarak & ongkir</p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      {formatRestaurantDistance(cartRestaurant)} · jarak garis lurus
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={locationLoading}
                    className="shrink-0 rounded-xl bg-orange-500/15 px-3 py-2 text-[11px] font-bold text-orange-300 hover:bg-orange-500/25 disabled:opacity-60"
                  >
                    {locationLoading ? 'Mengambil...' : userLocation ? 'Perbarui GPS' : 'Gunakan GPS'}
                  </button>
                </div>
                {locationError && <p role="alert" className="text-[11px] text-rose-400">{locationError}</p>}
              </div>

              {/* Order Items summary */}
              <div className="bg-[#1e202b]/60 border border-white/5 p-4 rounded-2xl space-y-3">
                <span className="block text-[10px] uppercase tracking-wider text-orange-400 font-extrabold">
                  Order Summary
                </span>
                
                <div className="space-y-2 max-h-36 overflow-y-auto scrollbar-none">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-xs">
                      <span className="text-gray-300 font-medium">
                        {item.quantity}x {item.menu_item?.name}
                      </span>
                      <span className="text-white font-extrabold">
                        {formatRupiah((item.menu_item?.flash_sale_price ? Number(item.menu_item.flash_sale_price) : Number(item.menu_item?.price)) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-white/5 space-y-1.5 text-xs text-gray-400 font-semibold">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-white">{formatRupiah(cartSummary.subtotal)}</span>
                  </div>
                  {appliedPromo && (
                    <div className="flex justify-between text-emerald-400 font-bold">
                      <span>Promo Discount ({appliedPromo.code})</span>
                      <span>-{formatRupiah(appliedPromo.discount_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span className="text-white">
                      {cartDistance === null ? 'Belum dihitung' : formatRupiah(cartSummary.delivery_fee)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/5 flex justify-between items-center text-sm font-black">
                    <span className="text-white">Total Amount</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
                      {cartDistance === null
                        ? 'Aktifkan lokasi untuk menghitung total'
                        : formatRupiah(cartSummary.subtotal + cartSummary.delivery_fee - (appliedPromo ? appliedPromo.discount_amount : 0))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Promo Code Input (US-024) */}
              <div className="bg-[#1e202b]/40 border border-white/5 p-4 rounded-2xl space-y-3">
                <label className="block text-[10px] uppercase tracking-wider text-gray-400 font-extrabold flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-orange-400" /> Promo / Coupon Code
                </label>
                
                {appliedPromo ? (
                  <div className="flex justify-between items-center bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                        <Tag className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold tracking-wider">{appliedPromo.code}</span>
                        <span className="block text-[9px] text-gray-400 mt-0.5">Discount applied successfully!</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePromo}
                      className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 font-bold rounded-lg transition-colors cursor-pointer border border-rose-500/20 text-[10px]"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. INDO20"
                        value={promoCodeInput}
                        onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                        className="flex-1 min-w-0 px-3.5 py-2 bg-[#16171e]/60 border border-white/5 focus:border-orange-500/50 rounded-xl text-white text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50 placeholder-gray-500 transition-all font-bold tracking-wider"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        disabled={promoLoading}
                        className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl text-xs transition-colors border border-white/5 active:scale-95 cursor-pointer disabled:opacity-50"
                      >
                        {promoLoading ? 'Checking...' : 'Apply'}
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[10px] text-rose-400 font-semibold">{promoError}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Delivery Address Field */}
              <div className="space-y-2">
                <label className="block text-xs uppercase tracking-wider text-gray-500 font-extrabold">
                  Delivery Address
                </label>
                <textarea
                  required
                  rows="3"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Enter your full street address, apartment number, and delivery instructions..."
                  className="w-full px-4 py-3 bg-[#1e202b]/60 border border-white/5 focus:border-orange-500/50 rounded-2xl text-white text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all placeholder-gray-500 resize-none"
                />
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-3">
                <label className="block text-xs uppercase tracking-wider text-gray-500 font-extrabold">
                  Payment Method
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  {[
                    { id: 'Cash on Delivery', label: 'Cash on Delivery 💵' },
                    { id: 'Credit Card', label: 'Credit Card 💳' },
                    { id: 'E-Wallet', label: 'E-Wallet 📱' },
                  ].map((method) => (
                    <label
                      key={method.id}
                      className={`flex items-center gap-3 px-4 py-3 border rounded-2xl cursor-pointer transition-all ${
                        paymentMethod === method.id
                          ? 'bg-orange-500/10 border-orange-500/40 text-orange-400'
                          : 'bg-[#1e202b]/40 border-white/5 text-gray-400 hover:text-white hover:border-white/10'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={method.id}
                        checked={paymentMethod === method.id}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="hidden"
                      />
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        paymentMethod === method.id ? 'border-orange-500' : 'border-gray-600'
                      }`}>
                        {paymentMethod === method.id && (
                          <div className="w-2 h-2 rounded-full bg-orange-500" />
                        )}
                      </div>
                      <span className="text-xs font-bold">{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-6 border-t border-white/5 bg-[#16171e] shrink-0 flex gap-3">
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white font-bold text-xs rounded-xl cursor-pointer transition-all active:scale-95 text-center"
              >
                Cancel
              </button>
              
              <button
                type="submit"
                disabled={isCheckoutLoading}
                className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-xs rounded-xl cursor-pointer shadow-lg shadow-orange-500/15 hover:shadow-orange-500/25 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                {isCheckoutLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>Place Order</>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review & Rating Glassmorphic Modal (US-013) */}
      {isReviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm transition-all duration-300 animate-fade-in">
          <form 
            onSubmit={handlePlaceReview}
            className="relative w-full max-w-md bg-[#16171e]/90 border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-scale-up flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                <Star className="w-5 h-5 text-orange-400 fill-orange-400" />
                Rate & Review Restaurant
              </h3>
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="p-1.5 bg-white/5 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white cursor-pointer border border-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 scrollbar-none">
              
              {/* Star Rating Interactive Selector */}
              <div className="text-center space-y-3">
                <label className="block text-xs uppercase tracking-wider text-gray-500 font-extrabold">
                  Tap to Rate
                </label>
                <div className="flex items-center justify-center gap-2.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 transition-transform active:scale-90 hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-10 h-10 ${
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400 filter drop-shadow-[0_0_8px_rgba(251,191,36,0.3)]'
                            : 'text-gray-600 hover:text-gray-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="block text-xs text-orange-400 font-extrabold tracking-widest uppercase mt-1">
                  {reviewRating === 5 ? 'Excellent! 😍' :
                   reviewRating === 4 ? 'Very Good! 🙂' :
                   reviewRating === 3 ? 'Good! 😐' :
                   reviewRating === 2 ? 'Fair! 🙁' : 'Poor! 😭'}
                </span>
              </div>

              {/* Review Comment Field */}
              <div className="space-y-2">
                <label className="block text-xs uppercase tracking-wider text-gray-500 font-extrabold">
                  Your Review (Optional)
                </label>
                <textarea
                  rows="4"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with the food and delivery to help others..."
                  className="w-full px-4 py-3 bg-[#1e202b]/60 border border-white/5 focus:border-orange-500/50 rounded-2xl text-white text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all placeholder-gray-500 resize-none"
                />
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-6 border-t border-white/5 bg-[#16171e] shrink-0 flex gap-3">
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white font-bold text-xs rounded-xl cursor-pointer transition-all active:scale-95 text-center"
              >
                Cancel
              </button>
              
              <button
                type="submit"
                disabled={isReviewLoading}
                className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-xs rounded-xl cursor-pointer shadow-lg shadow-orange-500/15 hover:shadow-orange-500/25 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                {isReviewLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>Submit Review</>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
