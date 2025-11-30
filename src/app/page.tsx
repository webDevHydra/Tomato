"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingCart, User, Moon, Sun, Search, Filter, MapPin, Clock, Star, ChevronRight, X, Plus, Minus, Check, History, LogOut, Leaf, TrendingUp, Heart } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';

// Default food images
const DEFAULT_FOOD_IMAGES = {
  pizza: 'https://images.unsplash.com/photo-1673842396282-52a2b968df62?w=400',
  biryani: 'https://images.unsplash.com/photo-1714611626323-5ba6204453be?w=400',
  noodles: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400',
  dessert: 'https://images.unsplash.com/photo-1607257882338-70f7dd2ae344?w=400',
  salad: 'https://images.unsplash.com/photo-1654458804670-2f4f26ab3154?w=400',
  generic: 'https://images.unsplash.com/photo-1640082380928-2f7079392823?w=400'
};

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  category: string;
  isVeg: boolean;
  restaurantId: string;
}

interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  deliveryTime: string;
  image?: string;
  isOpen: boolean;
  menuItems: MenuItem[];
}

interface CartItem extends MenuItem {
  quantity: number;
}

interface Order {
  id: string;
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'accepted' | 'preparing' | 'ready' | 'picked_up' | 'delivered' | 'cancelled';
  createdAt: string;
  deliveryAddress: string;
  customerId: string;
  customerName: string;
  deliveryPartnerId?: string;
}

const SOCKET_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

export default function CustomerApp() {
  const [darkMode, setDarkMode] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showOrders, setShowOrders] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [activeOrderTab, setActiveOrderTab] = useState<'active' | 'completed'>('active');

  // Auth form state
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });

  // helper to normalize ids
  const normalizeId = (id: any) => String(id ?? '');

  useEffect(() => {
    // Load data from localStorage
    const savedUser = localStorage.getItem('customer_user');
    const savedRestaurants = localStorage.getItem('restaurants');
    const savedOrders = localStorage.getItem('customer_orders');
    const savedCart = localStorage.getItem('customer_cart');
    const savedTheme = localStorage.getItem('customer_theme');
    const savedAddress = localStorage.getItem('customer_address');

    if (savedUser) setUser(JSON.parse(savedUser));
    if (savedRestaurants) setRestaurants(JSON.parse(savedRestaurants));
    if (savedOrders) setOrders(JSON.parse(savedOrders));
    if (savedCart) setCart(JSON.parse(savedCart));
    if (savedTheme) setDarkMode(savedTheme === 'dark');
    if (savedAddress) setDeliveryAddress(savedAddress);

    // Connect to Socket.io
    const newSocket = io(SOCKET_URL, { autoConnect: true, transports: ['websocket', 'polling'] });
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('[CUSTOMER SOCKET] connected', newSocket.id);

      // If a user is already saved, join their room
      try {
        const saved = localStorage.getItem('customer_user');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.id) {
            console.log('[CUSTOMER SOCKET] emitting join', { type: 'customer', id: normalizeId(parsed.id) });
            newSocket.emit('join', { type: 'customer', id: normalizeId(parsed.id) });
          }
        }
      } catch (err) {
        console.warn('[CUSTOMER SOCKET] join after connect failed', err);
      }
    });

    newSocket.on('connect_error', (err: any) => {
      console.error('[CUSTOMER SOCKET] connect_error', err);
    });

    newSocket.on('restaurants_updated', (updatedRestaurants: Restaurant[]) => {
      console.log('[CUSTOMER SOCKET] restaurants_updated count=', Array.isArray(updatedRestaurants) ? updatedRestaurants.length : 'n/a');
      setRestaurants(updatedRestaurants);
      localStorage.setItem('restaurants', JSON.stringify(updatedRestaurants));
    });

    // Backend -> customer: a new order for this customer
    newSocket.on('order:new', (order: Order) => {
      console.log('[CUSTOMER SOCKET] order:new', order?.id);
      setOrders(prev => {
        const exists = prev.find(o => o.id === order.id);
        const updated = exists ? prev.map(o => o.id === order.id ? order : o) : [order, ...prev];
        localStorage.setItem('customer_orders', JSON.stringify(updated));
        return updated;
      });
    });

    // initial order hydration (if backend emits)
    newSocket.on('order:initial', (serverOrders: Order[]) => {
      console.log('[CUSTOMER SOCKET] order:initial', serverOrders?.length);
      if (Array.isArray(serverOrders)) {
        setOrders(serverOrders);
        localStorage.setItem('customer_orders', JSON.stringify(serverOrders));
      }
    });

    newSocket.on('order_status_updated', (updatedOrder: Order) => {
      console.log('[CUSTOMER SOCKET] order_status_updated', updatedOrder?.id, updatedOrder?.status);
      setOrders(prev => {
        const updated = prev.map(o => o.id === updatedOrder.id ? updatedOrder : o);
        localStorage.setItem('customer_orders', JSON.stringify(updated));
        return updated;
      });
    });

    return () => {
      console.log('[CUSTOMER SOCKET] disconnecting');
      newSocket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem('customer_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem('customer_cart', JSON.stringify(cart));
    } else {
      localStorage.removeItem('customer_cart');
    }
  }, [cart]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'signup') {
      const newUser: User = {
        id: Date.now().toString(),
        name: authForm.name,
        email: authForm.email,
        phone: authForm.phone
      };
      setUser(newUser);
      localStorage.setItem('customer_user', JSON.stringify(newUser));
      setShowAuth(false);
      setAuthForm({ name: '', email: '', phone: '', password: '' });

      // emit join to socket (if connected)
      if (socket && socket.connected) {
        console.log('[CUSTOMER SOCKET] join after signup', newUser.id);
        socket.emit('join', { type: 'customer', id: normalizeId(newUser.id) });
      }
    } else {
      // Mock login
      const newUser: User = {
        id: Date.now().toString(),
        name: authForm.email.split('@')[0],
        email: authForm.email,
        phone: authForm.phone || '1234567890'
      };
      setUser(newUser);
      localStorage.setItem('customer_user', JSON.stringify(newUser));
      setShowAuth(false);
      setAuthForm({ name: '', email: '', phone: '', password: '' });

      if (socket && socket.connected) {
        console.log('[CUSTOMER SOCKET] join after login', newUser.id);
        socket.emit('join', { type: 'customer', id: normalizeId(newUser.id) });
      }
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('customer_user');
    setOrders([]);
    localStorage.removeItem('customer_orders');
    // optionally inform backend that user left - not required for demo
  };

  const addToCart = (item: MenuItem) => {
    const existing = cart.find(c => c.id === item.id);
    if (existing) {
      setCart(cart.map(c => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const removeFromCart = (itemId: string) => {
    const existing = cart.find(c => c.id === itemId);
    if (existing && existing.quantity > 1) {
      setCart(cart.map(c => c.id === itemId ? { ...c, quantity: c.quantity - 1 } : c));
    } else {
      setCart(cart.filter(c => c.id !== itemId));
    }
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('customer_cart');
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const placeOrder = () => {
    if (!user) {
      setShowAuth(true);
      return;
    }
    if (!deliveryAddress.trim()) {
      alert('Please enter delivery address');
      return;
    }
    if (cart.length === 0) return;

    const restaurant = restaurants.find(r => r.id === cart[0].restaurantId);
    if (!restaurant) {
      console.error('[PLACE ORDER] restaurant for cart not found', cart[0]?.restaurantId);
      return;
    }

    const newOrder: Order = {
      id: Date.now().toString(),
      restaurantId: normalizeId(restaurant.id),
      restaurantName: restaurant.name,
      items: cart.map(ci => ({ ...ci, id: normalizeId(ci.id) })),
      total: getCartTotal(),
      status: 'pending',
      createdAt: new Date().toISOString(),
      deliveryAddress,
      customerId: normalizeId(user.id),
      customerName: user.name
    };

    const updatedOrders = [newOrder, ...orders];
    setOrders(updatedOrders);
    localStorage.setItem('customer_orders', JSON.stringify(updatedOrders));
    localStorage.setItem('customer_address', deliveryAddress);

    // Emit to socket
    if (socket && socket.connected) {
      console.log('[CUSTOMER SOCKET] emitting new_order', {
        restaurantId: newOrder.restaurantId,
        customerId: newOrder.customerId,
        items: newOrder.items.length,
        total: newOrder.total,
        orderId: newOrder.id
      });

      // Emit a concise payload that backend expects (and include order.id for trace)
      socket.emit('new_order', {
        id: newOrder.id,
        restaurantId: newOrder.restaurantId,
        customerId: newOrder.customerId,
        items: newOrder.items,
        total: newOrder.total,
        deliveryAddress: newOrder.deliveryAddress,
        createdAt: newOrder.createdAt,
        customerName: newOrder.customerName,
        restaurantName: newOrder.restaurantName
      });
    } else {
      console.warn('[CUSTOMER SOCKET] socket not connected - cannot emit new_order');
    }

    clearCart();
    setShowCheckout(false);
    setShowCart(false);
    setShowOrders(true);
  };

  const filteredRestaurants = restaurants.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         r.cuisine.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const getFilteredMenuItems = (restaurant: Restaurant) => {
    if (!vegOnly) return restaurant.menuItems;
    return restaurant.menuItems.filter(item => item.isVeg);
  };

  const getDefaultImage = (category: string) => {
    const lowerCategory = category.toLowerCase();
    if (lowerCategory.includes('pizza') || lowerCategory.includes('burger')) return DEFAULT_FOOD_IMAGES.pizza;
    if (lowerCategory.includes('biryani') || lowerCategory.includes('rice')) return DEFAULT_FOOD_IMAGES.biryani;
    if (lowerCategory.includes('noodles') || lowerCategory.includes('chinese')) return DEFAULT_FOOD_IMAGES.noodles;
    if (lowerCategory.includes('dessert') || lowerCategory.includes('sweet')) return DEFAULT_FOOD_IMAGES.dessert;
    if (lowerCategory.includes('salad') || lowerCategory.includes('healthy')) return DEFAULT_FOOD_IMAGES.salad;
    return DEFAULT_FOOD_IMAGES.generic;
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-500">
        {/* Header */}
        <motion.header 
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          className="sticky top-0 z-50 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-b border-orange-200 dark:border-gray-700 shadow-lg"
        >
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <motion.div 
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-3"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-red-600 dark:from-orange-400 dark:to-red-400">Tomato</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">Customer</p>
              </div>
            </motion.div>

            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setVegOnly(!vegOnly)}
                className={`p-2.5 rounded-xl transition-all ${vegOnly ? 'bg-green-500 text-white shadow-lg shadow-green-500/50' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
              >
                <Leaf className="w-5 h-5" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setDarkMode(!darkMode)}
                className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowOrders(true)}
                className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all relative"
              >
                <History className="w-5 h-5" />
                {orders.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">{orders.length}</span>
                )}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowCart(true)}
                className="p-2.5 rounded-xl bg-orange-500 text-white hover:bg-orange-600 transition-all relative shadow-lg shadow-orange-500/50"
              >
                <ShoppingCart className="w-5 h-5" />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">{cart.length}</span>
                )}
              </motion.button>

              {user ? (
                <div className="flex items-center gap-2">
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-600 text-white px-4 py-2 rounded-xl shadow-lg"
                  >
                    <User className="w-4 h-4" />
                    <span className="text-sm">{user.name}</span>
                  </motion.div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleLogout}
                    className="p-2.5 rounded-xl bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 transition-all"
                  >
                    <LogOut className="w-5 h-5" />
                  </motion.button>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowAuth(true)}
                  className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-600 text-white px-6 py-2.5 rounded-xl hover:from-orange-600 hover:to-red-700 transition-all shadow-lg shadow-orange-500/50"
                >
                  <User className="w-4 h-4" />
                  <span>Login</span>
                </motion.button>
              )}
            </div>
          </div>
        </motion.header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 py-8">
          {/* Search Bar */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search restaurants or cuisines..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-orange-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:border-orange-500 dark:focus:border-orange-500 focus:outline-none transition-all shadow-lg"
              />
            </div>
          </motion.div>

          {/* Restaurant View */}
          {selectedRestaurant ? (
            <motion.div
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
            >
              <div className="mb-6">
                <button
                  onClick={() => setSelectedRestaurant(null)}
                  className="flex items-center gap-2 text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 transition-all mb-4"
                >
                  <ChevronRight className="w-5 h-5 rotate-180" />
                  <span>Back to Restaurants</span>
                </button>

                <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-2xl border border-orange-100 dark:border-gray-700">
                  <div className="flex items-start gap-6">
                    {selectedRestaurant.image && (
                      <ImageWithFallback
                        src={selectedRestaurant.image}
                        alt={selectedRestaurant.name}
                        className="w-32 h-32 rounded-2xl object-cover shadow-lg"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h2 className="text-gray-900 dark:text-white">{selectedRestaurant.name}</h2>
                        <span className={`px-4 py-1.5 rounded-full text-sm ${selectedRestaurant.isOpen ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                          {selectedRestaurant.isOpen ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 mb-3">{selectedRestaurant.cuisine}</p>
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-1">
                          <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                          <span className="text-gray-900 dark:text-white">{selectedRestaurant.rating}</span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                          <Clock className="w-5 h-5" />
                          <span>{selectedRestaurant.deliveryTime}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Menu Items */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {getFilteredMenuItems(selectedRestaurant).length === 0 ? (
                  <div className="col-span-full text-center py-20">
                    <p className="text-gray-500 dark:text-gray-400 text-lg">No {vegOnly ? 'vegetarian ' : ''}items available</p>
                  </div>
                ) : (
                  getFilteredMenuItems(selectedRestaurant).map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      whileHover={{ y: -8, boxShadow: '0 20px 40px rgba(0,0,0,0.15)' }}
                      className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-lg border border-orange-100 dark:border-gray-700 group"
                    >
                      <div className="relative h-48 overflow-hidden">
                        <ImageWithFallback
                          src={item.image || getDefaultImage(item.category)}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        {item.isVeg && (
                          <div className="absolute top-3 left-3 w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center shadow-lg">
                            <Leaf className="w-5 h-5 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="text-gray-900 dark:text-white mb-2">{item.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">{item.description}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-orange-600 dark:text-orange-400">₹{item.price}</span>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => addToCart(item)}
                            className="bg-gradient-to-r from-orange-500 to-red-600 text-white px-4 py-2 rounded-xl hover:from-orange-600 hover:to-red-700 transition-all shadow-lg shadow-orange-500/50 flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            Add
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          ) : (
            /* Restaurants Grid */
            <div>
              {filteredRestaurants.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-20"
                >
                  <div className="w-32 h-32 bg-gradient-to-br from-orange-200 to-red-200 dark:from-orange-900/30 dark:to-red-900/30 rounded-3xl mx-auto mb-6 flex items-center justify-center">
                    <Search className="w-16 h-16 text-orange-400 dark:text-orange-600" />
                  </div>
                  <h3 className="text-xl text-gray-900 dark:text-white mb-2">No Restaurants Yet</h3>
                  <p className="text-gray-500 dark:text-gray-400">Restaurants will appear here once they register on the platform</p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredRestaurants.map((restaurant, idx) => (
                    <motion.div
                      key={restaurant.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      whileHover={{ y: -8, boxShadow: '0 20px 40px rgba(0,0,0,0.15)' }}
                      onClick={() => setSelectedRestaurant(restaurant)}
                      className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-lg cursor-pointer border border-orange-100 dark:border-gray-700 group"
                    >
                      <div className="relative h-48 overflow-hidden">
                        {restaurant.image ? (
                          <ImageWithFallback
                            src={restaurant.image}
                            alt={restaurant.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
                            <TrendingUp className="w-20 h-20 text-white opacity-50" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3">
                          <h3 className="text-white mb-1">{restaurant.name}</h3>
                          <p className="text-white/80 text-sm">{restaurant.cuisine}</p>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                              <span className="text-gray-900 dark:text-white text-sm">{restaurant.rating}</span>
                            </div>
                            <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400 text-sm">
                              <Clock className="w-4 h-4" />
                              <span>{restaurant.deliveryTime}</span>
                            </div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs ${restaurant.isOpen ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                            {restaurant.isOpen ? 'Open' : 'Closed'}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Cart Sidebar */}
        <AnimatePresence>
          {showCart && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowCart(false)}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25 }}
                className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white dark:bg-gray-800 shadow-2xl z-50 overflow-y-auto"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-gray-900 dark:text-white">Your Cart</h2>
                    <button
                      onClick={() => setShowCart(false)}
                      className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
                    >
                      <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                    </button>
                  </div>

                  {cart.length === 0 ? (
                    <div className="text-center py-20">
                      <ShoppingCart className="w-20 h-20 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-500 dark:text-gray-400">Your cart is empty</p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-4 mb-6">
                        {cart.map(item => (
                          <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="flex items-center gap-4 bg-gray-50 dark:bg-gray-700/50 p-4 rounded-2xl"
                          >
                            <ImageWithFallback
                              src={item.image || getDefaultImage(item.category)}
                              alt={item.name}
                              className="w-16 h-16 rounded-xl object-cover"
                            />
                            <div className="flex-1">
                              <h4 className="text-gray-900 dark:text-white text-sm mb-1">{item.name}</h4>
                              <p className="text-orange-600 dark:text-orange-400 text-sm">₹{item.price}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <motion.button
                                whileTap={{ scale: 0.9 }}
                                onClick={() => removeFromCart(item.id)}
                                className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 flex items-center justify-center hover:bg-orange-200 dark:hover:bg-orange-900/50 transition-all"
                              >
                                <Minus className="w-4 h-4" />
                              </motion.button>
                              <span className="w-8 text-center text-gray-900 dark:text-white">{item.quantity}</span>
                              <motion.button
                                whileTap={{ scale: 0.9 }}
                                onClick={() => addToCart(item)}
                                className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center hover:bg-orange-600 transition-all"
                              >
                                <Plus className="w-4 h-4" />
                              </motion.button>
                            </div>
                          </motion.div>
                        ))}
                      </div>

                      <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mb-6">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                          <span className="text-gray-900 dark:text-white">₹{getCartTotal()}</span>
                        </div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-gray-600 dark:text-gray-400">Delivery Fee</span>
                          <span className="text-gray-900 dark:text-white">₹40</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-900 dark:text-white">Total</span>
                          <span className="text-orange-600 dark:text-orange-400">₹{getCartTotal() + 40}</span>
                        </div>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setShowCart(false);
                          setShowCheckout(true);
                        }}
                        className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-4 rounded-xl hover:from-orange-600 hover:to-red-700 transition-all shadow-lg shadow-orange-500/50 flex items-center justify-center gap-2"
                      >
                        <span>Proceed to Checkout</span>
                        <ChevronRight className="w-5 h-5" />
                      </motion.button>
                    </>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Checkout Modal (unchanged) */}
        <AnimatePresence>
          {showCheckout && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowCheckout(false)}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-gray-800 rounded-3xl p-8 max-w-md w-full shadow-2xl"
                >
                  <h2 className="text-gray-900 dark:text-white mb-6">Checkout</h2>
                  
                  <div className="space-y-4 mb-6">
                    <div>
                      <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Delivery Address</label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="text"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Enter your delivery address"
                          className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-orange-500 dark:focus:border-orange-500 focus:outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-600 dark:text-gray-400 text-sm">Items Total</span>
                        <span className="text-gray-900 dark:text-white">₹{getCartTotal()}</span>
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-600 dark:text-gray-400 text-sm">Delivery Fee</span>
                        <span className="text-gray-900 dark:text-white">₹40</span>
                      </div>
                      <div className="border-t border-gray-200 dark:border-gray-600 pt-2 mt-2">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-900 dark:text-white">Total</span>
                          <span className="text-orange-600 dark:text-orange-400">₹{getCartTotal() + 40}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowCheckout(false)}
                      className="flex-1 px-6 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={placeOrder}
                      className="flex-1 bg-gradient-to-r from-orange-500 to-red-600 text-white px-6 py-3 rounded-xl hover:from-orange-600 hover:to-red-700 transition-all shadow-lg shadow-orange-500/50"
                    >
                      Place Order
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Orders Modal (unchanged appearance) */}
        <AnimatePresence>
          {showOrders && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowOrders(false)}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25 }}
                className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white dark:bg-gray-800 shadow-2xl z-50 overflow-y-auto"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-gray-900 dark:text-white">Order History</h2>
                    <button
                      onClick={() => setShowOrders(false)}
                      className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
                    >
                      <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <div className="text-center py-20">
                      <History className="w-20 h-20 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-500 dark:text-gray-400">No orders yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map(order => (
                        <motion.div
                          key={order.id}
                          layout
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-gray-50 dark:bg-gray-700/50 rounded-2xl p-4 border-2 border-gray-100 dark:border-gray-600"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h4 className="text-gray-900 dark:text-white mb-1">{order.restaurantName}</h4>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                {new Date(order.createdAt).toLocaleDateString()} • {order.items.length} items
                              </p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs ${
                              order.status === 'delivered' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              order.status === 'cancelled' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                              'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                            }`}>
                              {order.status.replace('_', ' ')}
                            </span>
                          </div>
                          
                          <div className="space-y-2 mb-3">
                            {order.items.map(item => (
                              <div key={item.id} className="flex items-center justify-between text-sm">
                                <span className="text-gray-600 dark:text-gray-400">{item.quantity}x {item.name}</span>
                                <span className="text-gray-900 dark:text-white">₹{item.price * item.quantity}</span>
                              </div>
                            ))}
                          </div>

                          <div className="border-t border-gray-200 dark:border-gray-600 pt-3 flex items-center justify-between">
                            <span className="text-gray-900 dark:text-white">Total</span>
                            <span className="text-orange-600 dark:text-orange-400">₹{order.total}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Auth Modal (unchanged) */}
        <AnimatePresence>
          {showAuth && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAuth(false)}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-gray-800 rounded-3xl p-8 max-w-md w-full shadow-2xl"
                >
                  <h2 className="text-gray-900 dark:text-white mb-6">{authMode === 'login' ? 'Login' : 'Sign Up'}</h2>
                  
                  <form onSubmit={handleAuth} className="space-y-4">
                    {authMode === 'signup' && (
                      <div>
                        <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Full Name</label>
                        <input
                          type="text"
                          value={authForm.name}
                          onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                          required
                          className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-orange-500 dark:focus:border-orange-500 focus:outline-none transition-all"
                        />
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Email</label>
                      <input
                        type="email"
                        value={authForm.email}
                        onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                        required
                        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-orange-500 dark:focus:border-orange-500 focus:outline-none transition-all"
                      />
                    </div>

                    {authMode === 'signup' && (
                      <div>
                        <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Phone</label>
                        <input
                          type="tel"
                          value={authForm.phone}
                          onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                          required
                          className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-orange-500 dark:focus:border-orange-500 focus:outline-none transition-all"
                        />
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Password</label>
                      <input
                        type="password"
                        value={authForm.password}
                        onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                        required
                        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-orange-500 dark:focus:border-orange-500 focus:outline-none transition-all"
                      />
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 rounded-xl hover:from-orange-600 hover:to-red-700 transition-all shadow-lg shadow-orange-500/50"
                    >
                      {authMode === 'login' ? 'Login' : 'Sign Up'}
                    </motion.button>
                  </form>

                  <div className="mt-4 text-center">
                    <button
                      onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                      className="text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 text-sm transition-all"
                    >
                      {authMode === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Login'}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
