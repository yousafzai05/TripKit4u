import { Feather as Icon } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useColorScheme,
  View
} from 'react-native';

const COLORS = {
  light: {
    background: '#F5F7FA',
    surface: '#FFFFFF',
    card: '#FFFFFF',
    primary: '#1A365D',
    secondary: '#3182CE',
    accent: '#E67E22',
    text: '#1A202C',
    mutedText: '#718096',
    border: '#E2E8F0',
    success: '#38A169',
    warning: '#D69E2E',
    danger: '#E53E3E',
    navBackground: '#FFFFFF',
    shadow: '#00000010',
    statusBar: 'dark-content',
  },
  dark: {
    background: '#0D1117',
    surface: '#161B22',
    card: '#1F2937',
    primary: '#4A90D9',
    secondary: '#63B3ED',
    accent: '#F39C12',
    text: '#F7FAFC',
    mutedText: '#A0AEC0',
    border: '#2D3748',
    success: '#48BB78',
    warning: '#ECC94B',
    danger: '#FC8181',
    navBackground: '#1A202C',
    shadow: '#00000040',
    statusBar: 'light-content',
  },
};

const APP_VERSION = '1.0.0';
const STORAGE_KEYS = {
  TRIPS: '@tripkit_trips',
  THEME: '@tripkit_theme',
};
const CATEGORIES = [
  'Clothing',
  'Toiletries',
  'Electronics',
  'Documents',
  'Health',
  'Accessories',
  'Special Items',
];
const TRIP_TYPES = [
  { id: 'vacation', label: 'Vacation', icon: 'sun' },
  { id: 'business', label: 'Business', icon: 'briefcase' },
  { id: 'study', label: 'Study', icon: 'book' },
  { id: 'family', label: 'Family', icon: 'users' },
  { id: 'adventure', label: 'Adventure', icon: 'compass' },
  { id: 'beach', label: 'Beach', icon: 'umbrella' },
  { id: 'roadtrip', label: 'Road Trip', icon: 'truck' },
  { id: 'other', label: 'Other', icon: 'more-horizontal' },
];
const TRAVEL_STYLES = [
  { id: 'minimal', label: 'Minimal', icon: 'package', desc: 'Pack only essentials' },
  { id: 'balanced', label: 'Balanced', icon: 'sliders', desc: 'Comfortable & practical' },
  { id: 'prepared', label: 'Prepared', icon: 'shield', desc: 'Bring useful backups' },
];
const LUGGAGE_TYPES = [
  { id: 'backpack', label: 'Backpack', icon: 'backpack' },
  { id: 'carryon', label: 'Carry-on', icon: 'briefcase' },
  { id: 'suitcase', label: 'Suitcase', icon: 'box' },
];

const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatDateShort = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const getDuration = (start, end) => {
  if (!start || !end) return 0;
  const diff = new Date(end) - new Date(start);
  return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
};

const getStatus = (start, end) => {
  const now = new Date();
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (now < startDate) return 'upcoming';
  if (now > endDate) return 'completed';
  return 'ongoing';
};

const validateTrip = (trip) => {
  const errors = {};
  if (!trip.name?.trim()) errors.name = 'Trip name is required';
  if (!trip.destination?.trim()) errors.destination = 'Destination is required';
  if (!trip.startDate) errors.startDate = 'Start date is required';
  if (!trip.endDate) errors.endDate = 'End date is required';
  if (trip.startDate && trip.endDate) {
    const start = new Date(trip.startDate);
    const end = new Date(trip.endDate);
    if (end < start) errors.endDate = 'End date must be after start date';
  }
  return errors;
};

const getWeatherCondition = (code) => {
  if (code === 0) return 'Clear';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 55) return 'Drizzle';
  if (code === 56 || code === 57) return 'Freezing Drizzle';
  if (code >= 61 && code <= 65) return 'Rain';
  if (code === 66 || code === 67) return 'Freezing Rain';
  if (code >= 71 && code <= 75) return 'Snow';
  if (code === 77) return 'Snow Grains';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code === 85 || code === 86) return 'Snow Showers';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Clear';
};

const getWeatherIcon = (condition) => {
  const cond = condition?.toLowerCase() || '';
  if (cond.includes('clear') || cond.includes('sun') || cond.includes('mainly clear')) return 'sun';
  if (cond.includes('rain') || cond.includes('drizzle') || cond.includes('shower')) return 'cloud-rain';
  if (cond.includes('snow') || cond.includes('freezing')) return 'cloud-snow';
  if (cond.includes('fog')) return 'cloud';
  if (cond.includes('thunder')) return 'cloud-lightning';
  if (cond.includes('cloud') || cond.includes('overcast') || cond.includes('partly cloudy')) return 'cloud';
  return 'cloud';
};

const generatePackingItems = (trip) => {
  const items = [];
  const weather = trip.weather || {};
  const duration = getDuration(trip.startDate, trip.endDate);
  const isHot = weather.temperature && weather.temperature > 22;
  const isCold = weather.temperature && weather.temperature < 10;
  const isRain = weather.condition?.toLowerCase().includes('rain') || weather.rainChance > 50;
  const isSnow = weather.condition?.toLowerCase().includes('snow');

  const addItem = (name, category, qty = 1, reason = '') => {
    const normalized = name.toLowerCase().trim();
    if (!items.some(i => i.name.toLowerCase().trim() === normalized)) {
      items.push({ id: Date.now() + Math.random().toString(36), name, category, quantity: qty, packed: false, source: 'recommended', note: reason });
    }
  };

  addItem('Documents (ID, Passport)', 'Documents', 1);
  addItem('Phone Charger', 'Electronics', 1);
  addItem('Power Bank', 'Electronics', 1);
  addItem('Toothbrush', 'Toiletries', 1);
  addItem('Toothpaste', 'Toiletries', 1);
  addItem('Personal Medicine', 'Health', 1);
  addItem('Wallet', 'Accessories', 1);
  addItem('Water Bottle', 'Accessories', 1);

  const shirts = Math.min(duration + 1, 7);
  const underwear = Math.min(duration + 2, 10);
  const socks = Math.min(duration + 1, 7);
  const pants = Math.min(Math.ceil(duration / 2) + 1, 4);

  addItem(`T-Shirts (${shirts})`, 'Clothing', shirts);
  addItem(`Underwear (${underwear})`, 'Clothing', underwear);
  addItem(`Socks (${socks})`, 'Clothing', socks);
  addItem(`Pants (${pants})`, 'Clothing', pants);

  if (duration > 2) addItem('Sleepwear', 'Clothing', 1);

  if (isHot) {
    addItem('Sunglasses', 'Accessories', 1, 'Sunny weather');
    addItem('Cap', 'Accessories', 1, 'Sun protection');
    addItem('Sunscreen', 'Toiletries', 1, 'Sun protection');
    addItem('Light Clothing', 'Clothing', 2, 'Hot weather');
  }
  if (isCold) {
    addItem('Jacket', 'Clothing', 1, 'Cold weather');
    addItem('Sweater', 'Clothing', 1, 'Cold weather');
    addItem('Warm Socks', 'Clothing', 2, 'Cold weather');
    addItem('Scarf', 'Accessories', 1, 'Cold weather');
  }
  if (isRain) {
    addItem('Umbrella', 'Accessories', 1, 'Rain likely');
    addItem('Raincoat', 'Clothing', 1, 'Rain likely');
    addItem('Waterproof Bag', 'Accessories', 1, 'Rain protection');
  }
  if (isSnow) {
    addItem('Thermal Wear', 'Clothing', 1, 'Snow conditions');
    addItem('Gloves', 'Accessories', 1, 'Snow conditions');
    addItem('Waterproof Boots', 'Clothing', 1, 'Snow conditions');
  }

  if (trip.tripType === 'business') {
    addItem('Formal Shirt', 'Clothing', 2, 'Business trip');
    addItem('Formal Pants', 'Clothing', 1, 'Business trip');
    addItem('Formal Shoes', 'Clothing', 1, 'Business trip');
    addItem('Laptop', 'Electronics', 1, 'Business trip');
    addItem('Notebook', 'Documents', 1, 'Business trip');
  }
  if (trip.tripType === 'adventure') {
    addItem('Hiking Shoes', 'Clothing', 1, 'Adventure activity');
    addItem('Backpack', 'Accessories', 1, 'Adventure activity');
    addItem('Flashlight', 'Accessories', 1, 'Adventure activity');
    addItem('First Aid Kit', 'Health', 1, 'Adventure activity');
  }
  if (trip.tripType === 'beach') {
    addItem('Swimwear', 'Clothing', 2, 'Beach trip');
    addItem('Beach Towel', 'Accessories', 1, 'Beach trip');
    addItem('Sandals', 'Clothing', 1, 'Beach trip');
    addItem('Waterproof Phone Pouch', 'Accessories', 1, 'Beach protection');
  }

  if (trip.travelStyle === 'minimal') {
    return items.filter(i => ['Documents', 'Electronics', 'Health'].includes(i.category) || ['Wallet', 'Water Bottle'].includes(i.name));
  }
  if (trip.travelStyle === 'prepared') {
    addItem('Extra Socks', 'Clothing', 2, 'Prepared');
    addItem('Extra Charger Cable', 'Electronics', 1, 'Prepared');
    addItem('Small First Aid', 'Health', 1, 'Prepared');
    addItem('Extra Toiletries', 'Toiletries', 1, 'Prepared');
  }

  if (trip.luggageType === 'backpack') {
    return items.slice(0, 12);
  }
  if (trip.luggageType === 'suitcase') {
    addItem('Extra Clothing', 'Clothing', 2, 'More space');
  }

  return items;
};

const loadData = async (key) => {
  try {
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.warn('Storage read error:', error);
    return null;
  }
};

const saveData = async (key, data) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.warn('Storage write error:', error);
  }
};

export default function App() {
  const systemTheme = useColorScheme();
  const [themeMode, setThemeMode] = useState('system');
  const [trips, setTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('Home');
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [isSplashVisible, setIsSplashVisible] = useState(true);

  const splashAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(splashAnim, {
      toValue: 1,
      duration: 1100,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => setIsSplashVisible(false), 1400);
    });
  }, []);

  useEffect(() => {
    const initialize = async () => {
      const [storedTrips, storedTheme] = await Promise.all([
        loadData(STORAGE_KEYS.TRIPS),
        loadData(STORAGE_KEYS.THEME),
      ]);
      if (storedTrips) setTrips(storedTrips);
      if (storedTheme) setThemeMode(storedTheme);
      setIsLoading(false);
    };
    initialize();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      saveData(STORAGE_KEYS.TRIPS, trips);
    }
  }, [trips, isLoading]);

  useEffect(() => {
    if (!isLoading) {
      saveData(STORAGE_KEYS.THEME, themeMode);
    }
  }, [themeMode, isLoading]);

  const getTheme = () => {
    if (themeMode === 'system') {
      return systemTheme === 'dark' ? COLORS.dark : COLORS.light;
    }
    return themeMode === 'dark' ? COLORS.dark : COLORS.light;
  };

  const theme = getTheme();

  const addTrip = (trip) => {
    setTrips([trip, ...trips]);
  };

  const updateTrip = (id, updated) => {
    setTrips(trips.map(t => t.id === id ? updated : t));
  };

  const deleteTrip = (id) => {
    const updatedTrips = trips.filter(trip => trip.id !== id);
    setTrips(updatedTrips);
    setSelectedTripId(null);
    saveData(STORAGE_KEYS.TRIPS, updatedTrips);
    setCurrentScreen('Trips');
  };

  const getTrip = (id) => trips.find(t => t.id === id);

  const getUpcomingTrip = () => {
    const now = new Date();
    return trips.find(t => new Date(t.startDate) >= now) || trips[0];
  };

  const getStats = () => {
    const totalItems = trips.reduce((acc, t) => acc + (t.packingItems?.length || 0), 0);
    const packedItems = trips.reduce((acc, t) => acc + (t.packingItems?.filter(i => i.packed).length || 0), 0);
    const completed = trips.filter(t => getStatus(t.startDate, t.endDate) === 'completed').length;
    return { totalTrips: trips.length, totalItems, packedItems, completed };
  };

  const getInsights = () => {
    const allItems = trips.flatMap(t => t.packingItems || []);
    const categoryCount = {};
    const itemCount = {};
    allItems.forEach(i => {
      categoryCount[i.category] = (categoryCount[i.category] || 0) + 1;
      const name = i.name.split('(')[0].trim();
      itemCount[name] = (itemCount[name] || 0) + 1;
    });
    const sortedCategories = Object.entries(categoryCount).sort((a, b) => b[1] - a[1]);
    const sortedItems = Object.entries(itemCount).sort((a, b) => b[1] - a[1]);
    const totalItems = allItems.length;
    const packedItems = allItems.filter(i => i.packed).length;
    return {
      averageCompletion: totalItems ? Math.round((packedItems / totalItems) * 100) : 0,
      topCategories: sortedCategories.slice(0, 3).map(([name]) => name),
      topItems: sortedItems.slice(0, 3).map(([name]) => name),
      totalTrips: trips.length,
      totalItems: totalItems,
      completed: trips.filter(t => getStatus(t.startDate, t.endDate) === 'completed').length,
    };
  };

  const tips = [
    'Roll clothes to save space in your luggage',
    'Keep important documents in an easily accessible place',
    'Check the weather again before departure',
    'Pack a spare set of clothes in your carry-on',
    'Use packing cubes to stay organized',
  ];
  const [currentTip, setCurrentTip] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTip((prev) => (prev + 1) % tips.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const renderScreen = () => {
    switch (currentScreen) {
      case 'Home':
        return (
          <HomeScreen
            theme={theme}
            trips={trips}
            getUpcomingTrip={getUpcomingTrip}
            getStats={getStats}
            onNavigate={setCurrentScreen}
            onSelectTrip={setSelectedTripId}
          />
        );
      case 'Trips':
        return (
          <TripsScreen
            theme={theme}
            trips={trips}
            onSelectTrip={setSelectedTripId}
            onNavigate={setCurrentScreen}
          />
        );
      case 'Create':
        return (
          <CreateTripScreen
            theme={theme}
            onSave={addTrip}
            onNavigate={setCurrentScreen}
          />
        );
      case 'Insights':
        return (
          <InsightsScreen
            theme={theme}
            getInsights={getInsights}
            trips={trips}
            currentTip={tips[currentTip]}
          />
        );
      case 'Profile':
        return (
          <ProfileScreen
            theme={theme}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            onNavigate={setCurrentScreen}
          />
        );
      case 'TripDetails':
        return (
          <TripDetailsScreen
            theme={theme}
            trip={getTrip(selectedTripId)}
            onNavigate={setCurrentScreen}
            onUpdate={updateTrip}
            onDelete={deleteTrip}
          />
        );
      case 'Packing':
        return (
          <PackingScreen
            theme={theme}
            trip={getTrip(selectedTripId)}
            onUpdate={updateTrip}
            onNavigate={setCurrentScreen}
          />
        );
      case 'Settings':
        return (
          <SettingsScreen
            theme={theme}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            onNavigate={setCurrentScreen}
          />
        );
      case 'About':
        return (
          <AboutScreen
            theme={theme}
            onNavigate={setCurrentScreen}
          />
        );
      case 'EditTrip':
        return (
          <EditTripScreen
            theme={theme}
            trip={getTrip(selectedTripId)}
            onNavigate={setCurrentScreen}
            onUpdate={updateTrip}
          />
        );
      default:
        return (
          <HomeScreen
            theme={theme}
            trips={trips}
            getUpcomingTrip={getUpcomingTrip}
            getStats={getStats}
            onNavigate={setCurrentScreen}
            onSelectTrip={setSelectedTripId}
          />
        );
    }
  };

  if (isSplashVisible) {
    return (
      <View style={{ flex: 1, backgroundColor: '#5196eb', justifyContent: 'center', alignItems: 'center' }}>
        <StatusBar barStyle="light-content" backgroundColor="#1A365D" />
        <Animated.View style={{
          alignItems: 'center',
          opacity: splashAnim,
          transform: [{ scale: splashAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
        }}>
        <Image source={require('../assets/images/tripkit-logo.png')} style={{ width: 500, height: 500, resizeMode: 'contain', }} />
          <Text style={{ color: '#f0f5f8', fontSize: 50, marginTop: -50, textAlign: 'center' }}>𝑺𝒐𝒇𝒕𝑻𝒆𝒄𝒉</Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top']}>
      <StatusBar barStyle={theme.statusBar} backgroundColor="transparent" translucent />
      <View style={{ flex: 1 }}>
        {renderScreen()}
        <BottomNav theme={theme} currentScreen={currentScreen} onNavigate={setCurrentScreen} />
      </View>
    </SafeAreaView>
  );
}

const BottomNav = ({ theme, currentScreen, onNavigate }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = (screen) => {
    if (screen === 'Create') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.85, duration: 100, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ]).start();
    }
    onNavigate(screen);
  };

  const navItems = [
    { id: 'Home', label: 'Home', icon: 'home' },
    { id: 'Trips', label: 'Trips', icon: 'map' },
    { id: 'Create', label: '', icon: 'plus' },
    { id: 'Insights', label: 'Insights', icon: 'bar-chart-2' },
    { id: 'Profile', label: 'Profile', icon: 'user' },
  ];

  return (
    <View style={{
      flexDirection: 'row',
      backgroundColor: theme.navBackground,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 10,
      paddingBottom: Platform.OS === 'ios' ? 20 : 8,
      paddingTop: 8,
      paddingHorizontal: 8,
      alignItems: 'center',
      justifyContent: 'space-around',
      borderTopWidth: 1,
      borderTopColor: theme.border,
    }}>
      {navItems.map((item) => {
        const isActive = currentScreen === item.id;
        const isCenter = item.id === 'Create';

        if (isCenter) {
          return (
            <TouchableWithoutFeedback key={item.id} onPress={() => handlePress('Create')}>
              <Animated.View style={{
                transform: [{ scale: scaleAnim }],
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: theme.accent,
                justifyContent: 'center',
                alignItems: 'center',
                marginTop: -20,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 8,
              }}>
                <Icon name="plus" size={32} color="#FFFFFF" />
              </Animated.View>
            </TouchableWithoutFeedback>
          );
        }

        return (
          <TouchableWithoutFeedback key={item.id} onPress={() => handlePress(item.id)}>
            <View style={{ alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4 }}>
              <Icon
                name={item.icon}
                size={24}
                color={isActive ? theme.primary : theme.mutedText}
                style={{ marginBottom: 2 }}
              />
              <Text style={{
                fontSize: 10,
                color: isActive ? theme.primary : theme.mutedText,
                fontWeight: isActive ? '600' : '400',
              }}>
                {item.label}
              </Text>
            </View>
          </TouchableWithoutFeedback>
        );
      })}
    </View>
  );
};

const HomeScreen = ({
  theme,
  trips,
  getUpcomingTrip,
  getStats,
  onNavigate,
  onSelectTrip,
}) => {
  const upcoming = getUpcomingTrip();
  const stats = getStats();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} showsVerticalScrollIndicator={false}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20 }}>
        <Animated.View style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }}>
          <Text style={{ fontSize: 24, fontWeight: '700', color: theme.text }}>
            {greeting}, Traveler
          </Text>
          <Text style={{ fontSize: 14, color: theme.mutedText, marginTop: 2 }}>Ready for your next adventure?</Text>
        </Animated.View>

        <Animated.View style={{
          marginTop: 20,
          backgroundColor: theme.primary,
          borderRadius: 20,
          padding: 24,
          overflow: 'hidden',
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'white', fontSize: 22, fontWeight: '700' }}>Plan smarter. Pack better.</Text>
              <Text style={{ color: '#90CDF4', fontSize: 14, marginTop: 6, marginRight: 12 }}>
                Build a personalized packing plan using your destination, weather and travel style.
              </Text>
              <TouchableOpacity
                style={{
                  marginTop: 16,
                  backgroundColor: '#FFFFFF',
                  paddingVertical: 10,
                  paddingHorizontal: 20,
                  borderRadius: 12,
                  alignSelf: 'flex-start',
                }}
                onPress={() => onNavigate('Create')}
              >
                <Text style={{ color: theme.primary, fontWeight: '600', fontSize: 14 }}>Plan a Trip</Text>
              </TouchableOpacity>
            </View>
            <Animated.View style={{
              transform: [
                {
                  rotate: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            }}>
              <Icon name="compass" size={64} color="#FFFFFF40" />
            </Animated.View>
          </View>
        </Animated.View>

        {upcoming ? (
          <Animated.View style={{
            marginTop: 24,
            opacity: fadeAnim,
            transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text, marginBottom: 12 }}>Upcoming Trip</Text>
            <TripCard
              theme={theme}
              trip={upcoming}
              onPress={() => {
                onSelectTrip(upcoming.id);
                onNavigate('TripDetails');
              }}
            />
          </Animated.View>
        ) : (
          <Animated.View style={{
            marginTop: 24,
            backgroundColor: theme.card,
            borderRadius: 16,
            padding: 24,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: theme.border,
            borderStyle: 'dashed',
            opacity: fadeAnim,
            transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
          }}>
            <Icon name="map-pin" size={32} color={theme.mutedText} />
            <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text, marginTop: 12 }}>Your next adventure starts here</Text>
            <Text style={{ fontSize: 14, color: theme.mutedText, textAlign: 'center', marginTop: 4 }}>Create a trip and we'll help you prepare.</Text>
            <TouchableOpacity
              style={{ marginTop: 16, backgroundColor: theme.primary, paddingVertical: 10, paddingHorizontal: 24, borderRadius: 12 }}
              onPress={() => onNavigate('Create')}
            >
              <Text style={{ color: 'white', fontWeight: '600' }}>Create Trip</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        <Animated.View style={{
          marginTop: 24,
          flexDirection: 'row',
          justifyContent: 'space-around',
          backgroundColor: theme.card,
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: theme.border,
          opacity: fadeAnim,
          transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
        }}>
          <StatItem theme={theme} value={stats.totalTrips} label="Trips" />
          <StatItem theme={theme} value={stats.totalItems} label="Items" />
          <StatItem theme={theme} value={stats.totalTrips ? `${Math.round((stats.packedItems / (stats.totalItems || 1)) * 100)}%` : '0%'} label="Packed" />
        </Animated.View>

        {upcoming?.weather?.temperature && (
          <Animated.View style={{
            marginTop: 16,
            backgroundColor: theme.card,
            borderRadius: 16,
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderWidth: 1,
            borderColor: theme.border,
            opacity: fadeAnim,
            transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Animated.View style={{
                transform: [
                  {
                    rotate: fadeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    }),
                  },
                ],
              }}>
                <Icon name={getWeatherIcon(upcoming.weather.condition)} size={32} color={theme.accent} />
              </Animated.View>
              <View style={{ marginLeft: 12 }}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text }}>{upcoming.weather.temperature}°C</Text>
                <Text style={{ fontSize: 14, color: theme.mutedText }}>{upcoming.weather.condition || 'Clear'}</Text>
              </View>
            </View>
            {upcoming.weather.rainChance && upcoming.weather.rainChance > 0 && (
              <View style={{ alignItems: 'center' }}>
                <Icon name="droplet" size={20} color={theme.primary} />
                <Text style={{ fontSize: 12, color: theme.mutedText }}>{upcoming.weather.rainChance}%</Text>
              </View>
            )}
          </Animated.View>
        )}

        {!upcoming && (
          <Animated.View style={{
            marginTop: 16,
            backgroundColor: theme.card,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: theme.border,
            opacity: fadeAnim,
            transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }],
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text }}>Welcome to TripKit</Text>
                <Text style={{ fontSize: 12, color: theme.mutedText, marginTop: 2 }}>Start planning your first trip today</Text>
              </View>
              <TouchableOpacity
                style={{
                  backgroundColor: theme.accent,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 20,
                }}
                onPress={() => onNavigate('Create')}
              >
                <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>Get Started</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}
      </View>
    </ScrollView>
  );
};

const StatItem = ({ theme, value, label }) => (
  <View style={{ alignItems: 'center' }}>
    <Text style={{ fontSize: 22, fontWeight: '700', color: theme.primary }}>{value}</Text>
    <Text style={{ fontSize: 12, color: theme.mutedText }}>{label}</Text>
  </View>
);

const TripCard = ({ theme, trip, onPress }) => {
  const status = getStatus(trip.startDate, trip.endDate);
  const totalItems = trip.packingItems?.length || 0;
  const packedItems = trip.packingItems?.filter(i => i.packed).length || 0;
  const progress = totalItems ? Math.round((packedItems / totalItems) * 100) : 0;

  const statusColors = {
    upcoming: { bg: '#EBF8FF', text: '#2B6CB0' },
    ongoing: { bg: '#F0FFF4', text: '#276749' },
    completed: { bg: '#EDF2F7', text: '#4A5568' },
  };

  return (
    <TouchableOpacity
      style={{
        backgroundColor: theme.card,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: theme.border,
        shadowColor: theme.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      }}
      onPress={onPress}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text }}>{trip.name}</Text>
          <Text style={{ fontSize: 14, color: theme.mutedText, marginTop: 2 }}>{trip.destination}</Text>
          <Text style={{ fontSize: 12, color: theme.mutedText, marginTop: 4 }}>
            {formatDateShort(trip.startDate)} – {formatDateShort(trip.endDate)}
          </Text>
        </View>
        <View style={{
          backgroundColor: statusColors[status].bg,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 12,
        }}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: statusColors[status].text, textTransform: 'capitalize' }}>
            {status}
          </Text>
        </View>
      </View>
      <View style={{ marginTop: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 12, color: theme.mutedText }}>{packedItems} / {totalItems} packed</Text>
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.primary }}>{progress}%</Text>
        </View>
        <View style={{
          height: 4,
          backgroundColor: theme.border,
          borderRadius: 2,
          marginTop: 6,
          overflow: 'hidden',
        }}>
          <View style={{
            height: '100%',
            width: `${progress}%`,
            backgroundColor: progress === 100 ? theme.success : theme.primary,
            borderRadius: 2,
          }} />
        </View>
      </View>
      {trip.weather?.temperature && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <Icon name={getWeatherIcon(trip.weather.condition)} size={14} color={theme.mutedText} />
          <Text style={{ fontSize: 12, color: theme.mutedText, marginLeft: 4 }}>
            {trip.weather.temperature}°C {trip.weather.condition || 'Clear'}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const TripsScreen = ({ theme, trips, onSelectTrip, onNavigate }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filteredTrips = trips.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
                          t.destination.toLowerCase().includes(search.toLowerCase());
    const status = getStatus(t.startDate, t.endDate);
    const matchesFilter = filter === 'all' || status === filter;
    return matchesSearch && matchesFilter;
  });

  const filters = ['all', 'upcoming', 'ongoing', 'completed'];

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20 }}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: theme.text }}>My Trips</Text>
        <Text style={{ fontSize: 14, color: theme.mutedText }}>Your journeys, all in one place.</Text>

        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: theme.card,
          borderRadius: 12,
          paddingHorizontal: 12,
          marginTop: 16,
          borderWidth: 1,
          borderColor: theme.border,
        }}>
          <Icon name="search" size={20} color={theme.mutedText} />
          <TextInput
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 14, color: theme.text }}
            placeholder="Search trips or destinations"
            placeholderTextColor={theme.mutedText}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {filters.map(f => (
              <TouchableOpacity
                key={f}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 6,
                  borderRadius: 20,
                  backgroundColor: filter === f ? theme.primary : theme.card,
                  borderWidth: 1,
                  borderColor: filter === f ? theme.primary : theme.border,
                  marginRight: 8,
                }}
                onPress={() => setFilter(f)}
              >
                <Text style={{
                  fontSize: 13,
                  fontWeight: filter === f ? '600' : '400',
                  color: filter === f ? 'white' : theme.text,
                  textTransform: 'capitalize',
                }}>
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {filteredTrips.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <Icon name="map" size={48} color={theme.mutedText} />
          <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text, marginTop: 16 }}>No trips yet</Text>
          <Text style={{ fontSize: 14, color: theme.mutedText, textAlign: 'center', marginTop: 4 }}>Plan your first adventure.</Text>
          <TouchableOpacity
            style={{ marginTop: 16, backgroundColor: theme.primary, paddingVertical: 10, paddingHorizontal: 24, borderRadius: 12 }}
            onPress={() => onNavigate('Create')}
          >
            <Text style={{ color: 'white', fontWeight: '600' }}>Create Trip</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredTrips}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
              <TripCard theme={theme} trip={item} onPress={() => { onSelectTrip(item.id); onNavigate('TripDetails'); }} />
            </View>
          )}
          contentContainerStyle={{ paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const CreateTripScreen = ({ theme, onSave, onNavigate }) => {
  const [step, setStep] = useState(1);
  const [trip, setTrip] = useState({
    id: Date.now().toString(),
    name: '',
    destination: '',
    country: '',
    countryCode: '',
    latitude: null,
    longitude: null,
    timezone: 'auto',
    startDate: null,
    endDate: null,
    duration: 1,
    travelers: 1,
    tripType: '',
    travelStyle: '',
    luggageType: '',
    notes: '',
    weather: null,
    packingItems: [],
    createdAt: new Date().toISOString(),
  });
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [errors, setErrors] = useState({});

  const updateTrip = (key, value) => setTrip(prev => ({ ...prev, [key]: value }));

  const searchDestination = async (query) => {
    if (query.length < 2) { setSearchResults([]); return; }
    setIsSearching(true);
    try {
      const res = await axios.get(GEOCODING_API, { params: { name: query, count: 5 } });
      setSearchResults(res.data.results || []);
    } catch (error) {
      console.warn('Geocoding error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const selectDestination = (result) => {
    updateTrip('destination', result.name);
    updateTrip('country', result.country || '');
    updateTrip('countryCode', result.country_code || '');
    updateTrip('latitude', result.latitude);
    updateTrip('longitude', result.longitude);
    updateTrip('timezone', result.timezone || 'auto');
    setSearchResults([]);
    fetchWeather(result.latitude, result.longitude);
  };

  const fetchWeather = async (lat, lon) => {
    try {
      const res = await axios.get(WEATHER_API, {
        params: {
          latitude: lat,
          longitude: lon,
          daily: ['temperature_2m_max', 'temperature_2m_min', 'weather_code', 'precipitation_probability_max'],
          timezone: 'auto',
          forecast_days: 7,
        },
      });
      const daily = res.data.daily;
      const weather = {
        temperature: Math.round(daily.temperature_2m_max[0]),
        minTemp: Math.round(daily.temperature_2m_min[0]),
        condition: getWeatherCondition(daily.weather_code[0]),
        rainChance: daily.precipitation_probability_max[0] || 0,
        forecast: daily.time.slice(0, 5).map((date, i) => ({
          day: date,
          maxTemp: Math.round(daily.temperature_2m_max[i]),
          minTemp: Math.round(daily.temperature_2m_min[i]),
          condition: getWeatherCondition(daily.weather_code[i]),
          rainChance: daily.precipitation_probability_max[i] || 0,
        })),
      };
      updateTrip('weather', weather);
    } catch (error) {
      console.warn('Weather fetch error:', error);
      Alert.alert('Weather Unavailable', 'Could not fetch weather data. You can continue without it.');
    }
  };

  const generatePlan = () => {
    const errors = validateTrip(trip);
    if (Object.keys(errors).length > 0) {
      setErrors(errors);
      Alert.alert('Please fix errors', Object.values(errors)[0]);
      return;
    }
    const duration = getDuration(trip.startDate, trip.endDate);
    const packingItems = generatePackingItems({ ...trip, duration });
    const savedTrip = { ...trip, duration, packingItems };
    onSave(savedTrip);
    onNavigate('Trips');
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <>
            <View style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text }}>Trip Basics</Text>
            </View>
            <InputField
              theme={theme}
              label="Trip Name"
              placeholder="e.g., Summer Getaway"
              value={trip.name}
              onChangeText={(v) => updateTrip('name', v)}
              error={errors.name}
            />
            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>Destination</Text>
              <TextInput
                style={{
                  backgroundColor: theme.card,
                  borderWidth: 1,
                  borderColor: errors.destination ? theme.danger : theme.border,
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 14,
                  color: theme.text,
                }}
                placeholder="Search for a city or place"
                placeholderTextColor={theme.mutedText}
                value={trip.destination}
                onChangeText={(v) => {
                  updateTrip('destination', v);
                  searchDestination(v);
                }}
              />
              {errors.destination && <Text style={{ color: theme.danger, fontSize: 12, marginTop: 4 }}>{errors.destination}</Text>}
              {isSearching && <ActivityIndicator style={{ marginTop: 8 }} color={theme.primary} />}
              {searchResults.length > 0 && (
                <View style={{
                  backgroundColor: theme.card,
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderRadius: 12,
                  marginTop: 8,
                  maxHeight: 200,
                }}>
                  <ScrollView>
                    {searchResults.map((result, i) => (
                      <TouchableOpacity
                        key={i}
                        style={{ padding: 12, borderBottomWidth: i < searchResults.length - 1 ? 1 : 0, borderBottomColor: theme.border }}
                        onPress={() => selectDestination(result)}
                      >
                        <Text style={{ color: theme.text, fontWeight: '500' }}>{result.name}</Text>
                        <Text style={{ color: theme.mutedText, fontSize: 12 }}>{result.country || ''}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
              {trip.latitude && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                  <Icon name="check-circle" size={16} color={theme.success} />
                  <Text style={{ color: theme.mutedText, fontSize: 12, marginLeft: 6 }}>Location selected</Text>
                </View>
              )}
            </View>
            <View style={{ flexDirection: 'row', marginTop: 24, gap: 12 }}>
              <DatePickerField
                theme={theme}
                label="Start Date"
                value={trip.startDate}
                onSelect={(date) => updateTrip('startDate', date)}
                error={errors.startDate}
              />
              <DatePickerField
                theme={theme}
                label="End Date"
                value={trip.endDate}
                onSelect={(date) => updateTrip('endDate', date)}
                error={errors.endDate}
              />
            </View>
            <TouchableOpacity
              style={{ marginTop: 24, backgroundColor: theme.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' }}
              onPress={() => {
                const errors = validateTrip(trip);
                if (errors.name || errors.destination || errors.startDate || errors.endDate) {
                  setErrors(errors);
                  Alert.alert('Please fix errors', errors.name || errors.destination || errors.startDate || errors.endDate);
                } else {
                  setStep(2);
                }
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 16 }}>Continue</Text>
            </TouchableOpacity>
          </>
        );
      case 2:
        return (
          <>
            <View style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text }}>Travel Details</Text>
              <Text style={{ fontSize: 14, color: theme.mutedText }}>Tell us more about your trip</Text>
            </View>
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 8 }}>Trip Type</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {TRIP_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: trip.tripType === type.id ? theme.primary : theme.card,
                      borderWidth: 1,
                      borderColor: trip.tripType === type.id ? theme.primary : theme.border,
                      marginRight: 6,
                      marginBottom: 6,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                    onPress={() => updateTrip('tripType', type.id)}
                  >
                    <Icon name={type.icon} size={14} color={trip.tripType === type.id ? 'white' : theme.text} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: trip.tripType === type.id ? '600' : '400',
                      color: trip.tripType === type.id ? 'white' : theme.text,
                      marginLeft: 6,
                    }}>
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 8 }}>Travel Style</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {TRAVEL_STYLES.map((style) => (
                  <TouchableOpacity
                    key={style.id}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: trip.travelStyle === style.id ? theme.primary : theme.card,
                      borderWidth: 2,
                      borderColor: trip.travelStyle === style.id ? theme.primary : theme.border,
                      alignItems: 'center',
                    }}
                    onPress={() => updateTrip('travelStyle', style.id)}
                  >
                    <Icon name={style.icon} size={20} color={trip.travelStyle === style.id ? 'white' : theme.text} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: trip.travelStyle === style.id ? '600' : '400',
                      color: trip.travelStyle === style.id ? 'white' : theme.text,
                      marginTop: 4,
                    }}>
                      {style.label}
                    </Text>
                    <Text style={{
                      fontSize: 10,
                      color: trip.travelStyle === style.id ? '#90CDF4' : theme.mutedText,
                      textAlign: 'center',
                    }}>
                      {style.desc}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 8 }}>Luggage Type</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {LUGGAGE_TYPES.map((luggage) => (
                  <TouchableOpacity
                    key={luggage.id}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: trip.luggageType === luggage.id ? theme.primary : theme.card,
                      borderWidth: 2,
                      borderColor: trip.luggageType === luggage.id ? theme.primary : theme.border,
                      alignItems: 'center',
                    }}
                    onPress={() => updateTrip('luggageType', luggage.id)}
                  >
                    <Icon name={luggage.icon} size={20} color={trip.luggageType === luggage.id ? 'white' : theme.text} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: trip.luggageType === luggage.id ? '600' : '400',
                      color: trip.luggageType === luggage.id ? 'white' : theme.text,
                      marginTop: 4,
                    }}>
                      {luggage.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>Notes (Optional)</Text>
              <TextInput
                style={{
                  backgroundColor: theme.card,
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 14,
                  color: theme.text,
                  height: 80,
                  textAlignVertical: 'top',
                }}
                placeholder="Anything special about this trip?"
                placeholderTextColor={theme.mutedText}
                value={trip.notes}
                onChangeText={(v) => updateTrip('notes', v)}
                multiline
              />
            </View>
            {trip.weather && (
              <View style={{
                backgroundColor: theme.card,
                borderRadius: 12,
                padding: 12,
                borderWidth: 1,
                borderColor: theme.border,
                marginBottom: 16,
              }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 4 }}>Weather Preview</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Icon name={getWeatherIcon(trip.weather.condition)} size={24} color={theme.accent} />
                  <View style={{ marginLeft: 12 }}>
                    <Text style={{ fontSize: 16, fontWeight: '500', color: theme.text }}>{trip.weather.temperature}°C</Text>
                    <Text style={{ fontSize: 12, color: theme.mutedText }}>{trip.weather.condition || 'Clear'}</Text>
                  </View>
                  {trip.weather.rainChance > 0 && (
                    <View style={{ marginLeft: 'auto', alignItems: 'center' }}>
                      <Icon name="droplet" size={16} color={theme.primary} />
                      <Text style={{ fontSize: 12, color: theme.mutedText }}>{trip.weather.rainChance}% rain</Text>
                    </View>
                  )}
                </View>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: theme.card, paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: theme.border }}
                onPress={() => setStep(1)}
              >
                <Text style={{ color: theme.text, fontWeight: '500' }}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 2, backgroundColor: theme.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' }}
                onPress={generatePlan}
              >
                <Text style={{ color: 'white', fontWeight: '600', fontSize: 16 }}>Build My Packing Plan</Text>
              </TouchableOpacity>
            </View>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20, flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <TouchableOpacity onPress={() => onNavigate('Home')} style={{ marginRight: 12 }}>
              <Icon name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={{ fontSize: 22, fontWeight: '700', color: theme.text }}>New Trip</Text>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 16,
              gap: 8,
            }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: step === 1 ? theme.primary : theme.border,
              }} />
              <View style={{ flex: 1, height: 2, backgroundColor: step === 1 ? theme.primary : theme.border }} />
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: step === 2 ? theme.primary : theme.border,
              }} />
            </View>
            {renderStep()}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const DatePickerField = ({ theme, label, value, onSelect, error }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState(value ? new Date(value) : new Date());

  const handleConfirm = () => {
    onSelect(selectedDate.toISOString().split('T')[0]);
    setModalVisible(false);
  };

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();

  const changeMonth = (delta) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setSelectedDate(newDate);
  };

  const selectDay = (day) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(day);
    setSelectedDate(newDate);
  };

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = new Date(year, month, 1).getDay();

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>{label}</Text>
      <TouchableOpacity
        style={{
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: error ? theme.danger : theme.border,
          borderRadius: 12,
          padding: 12,
          minHeight: 48,
          justifyContent: 'center',
        }}
        onPress={() => setModalVisible(true)}
      >
        <Text style={{ color: value ? theme.text : theme.mutedText }}>
          {value ? formatDate(value) : 'Select date'}
        </Text>
      </TouchableOpacity>
      {error && <Text style={{ color: theme.danger, fontSize: 12, marginTop: 4 }}>{error}</Text>}

      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' }}>
            <TouchableWithoutFeedback>
              <View style={{
                backgroundColor: theme.card,
                borderRadius: 20,
                padding: 20,
                width: Dimensions.get('window').width - 40,
                maxWidth: 400,
              }}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text, textAlign: 'center', marginBottom: 12 }}>
                  {monthNames[month]} {year}
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <TouchableOpacity onPress={() => changeMonth(-1)} style={{ padding: 8 }}>
                    <Icon name="chevron-left" size={24} color={theme.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => changeMonth(1)} style={{ padding: 8 }}>
                    <Icon name="chevron-right" size={24} color={theme.primary} />
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d, i) => (
                    <View key={i} style={{ width: '14.28%', alignItems: 'center', padding: 4 }}>
                      <Text style={{ fontSize: 12, color: theme.mutedText }}>{d}</Text>
                    </View>
                  ))}
                  {Array.from({ length: firstDay }).map((_, i) => (
                    <View key={`empty-${i}`} style={{ width: '14.28%', padding: 4 }} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const isSelected = selectedDate.getDate() === day && selectedDate.getMonth() === month && selectedDate.getFullYear() === year;
                    return (
                      <TouchableOpacity
                        key={day}
                        style={{
                          width: '14.28%',
                          alignItems: 'center',
                          padding: 4,
                        }}
                        onPress={() => selectDay(day)}
                      >
                        <View style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: isSelected ? theme.primary : 'transparent',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                          <Text style={{
                            color: isSelected ? 'white' : theme.text,
                            fontWeight: isSelected ? '600' : '400',
                          }}>
                            {day}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 10, backgroundColor: theme.card, borderRadius: 10, borderWidth: 1, borderColor: theme.border }}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={{ color: theme.text, textAlign: 'center' }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 10, backgroundColor: theme.primary, borderRadius: 10 }}
                    onPress={handleConfirm}
                  >
                    <Text style={{ color: 'white', textAlign: 'center', fontWeight: '600' }}>Confirm</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const InputField = ({ theme, label, placeholder, value, onChangeText, error, ...props }) => (
  <View>
    <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>{label}</Text>
    <TextInput
      style={{
        backgroundColor: theme.card,
        borderWidth: 1,
        borderColor: error ? theme.danger : theme.border,
        borderRadius: 12,
        padding: 12,
        fontSize: 14,
        color: theme.text,
      }}
      placeholder={placeholder}
      placeholderTextColor={theme.mutedText}
      value={value}
      onChangeText={onChangeText}
      {...props}
    />
    {error && <Text style={{ color: theme.danger, fontSize: 12, marginTop: 4 }}>{error}</Text>}
  </View>
);

// TripDetailsScreen with properly working delete button
const TripDetailsScreen = ({ theme, trip, onNavigate, onUpdate, onDelete }) => {
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  if (!trip) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: theme.text, fontSize: 18, marginBottom: 12 }}>Trip not found</Text>
        <TouchableOpacity 
          style={{ backgroundColor: theme.primary, paddingVertical: 10, paddingHorizontal: 24, borderRadius: 12 }}
          onPress={() => onNavigate('Home')}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>Go Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const status = getStatus(trip.startDate, trip.endDate);
  const totalItems = trip.packingItems?.length || 0;
  const packedItems = trip.packingItems?.filter(i => i.packed).length || 0;
  const progress = totalItems ? Math.round((packedItems / totalItems) * 100) : 0;

  const statusColors = {
    upcoming: { bg: '#EBF8FF', text: '#2B6CB0' },
    ongoing: { bg: '#F0FFF4', text: '#276749' },
    completed: { bg: '#EDF2F7', text: '#4A5568' },
  };

  const handleDelete = () => {
    setDeleteModalVisible(true);
  };

  const confirmDelete = () => {
    setDeleteModalVisible(false);
    onDelete(trip.id);
  };

  const cancelDelete = () => {
    setDeleteModalVisible(false);
  };

  const handleEdit = () => {
    onNavigate('EditTrip');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <TouchableOpacity onPress={() => onNavigate('Trips')} style={{ marginRight: 12 }}>
            <Icon name="arrow-left" size={24} color={theme.text} />
          </TouchableOpacity>

          <Text
            style={{ fontSize: 22, fontWeight: '700', color: theme.text, flex: 1 }}
            numberOfLines={1}
          >
            {trip.name}
          </Text>

          <View
            style={{
              backgroundColor: statusColors[status].bg,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 12,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '600',
                color: statusColors[status].text,
                textTransform: 'capitalize',
              }}
            >
              {status}
            </Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <View
            style={{
              backgroundColor: theme.card,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text }}>
              {trip.destination}
            </Text>

            {trip.country && (
              <Text style={{ fontSize: 14, color: theme.mutedText }}>
                {trip.country}
              </Text>
            )}

            <View
              style={{
                marginTop: 12,
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <InfoChip
                theme={theme}
                icon="calendar"
                label={`${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`}
              />

              <InfoChip
                theme={theme}
                icon="clock"
                label={`${trip.duration || getDuration(trip.startDate, trip.endDate)} days`}
              />

              <InfoChip
                theme={theme}
                icon="users"
                label={`${trip.travelers || 1} traveler${trip.travelers !== 1 ? 's' : ''}`}
              />

              {trip.tripType && (
                <InfoChip
                  theme={theme}
                  icon="tag"
                  label={trip.tripType.charAt(0).toUpperCase() + trip.tripType.slice(1)}
                />
              )}

              {trip.travelStyle && (
                <InfoChip
                  theme={theme}
                  icon="sliders"
                  label={trip.travelStyle.charAt(0).toUpperCase() + trip.travelStyle.slice(1)}
                />
              )}

              {trip.luggageType && (
                <InfoChip
                  theme={theme}
                  icon="box"
                  label={trip.luggageType.charAt(0).toUpperCase() + trip.luggageType.slice(1)}
                />
              )}
            </View>

            {trip.weather?.temperature && (
              <View
                style={{
                  marginTop: 12,
                  backgroundColor: theme.background,
                  borderRadius: 10,
                  padding: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Icon
                    name={getWeatherIcon(trip.weather.condition)}
                    size={24}
                    color={theme.accent}
                  />

                  <View style={{ marginLeft: 12 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text }}>
                      {trip.weather.temperature}°C
                    </Text>

                    <Text style={{ fontSize: 12, color: theme.mutedText }}>
                      {trip.weather.condition || 'Clear'}
                    </Text>
                  </View>
                </View>

                {trip.weather.rainChance > 0 && (
                  <View style={{ alignItems: 'center' }}>
                    <Icon name="droplet" size={16} color={theme.primary} />

                    <Text style={{ fontSize: 12, color: theme.mutedText }}>
                      {trip.weather.rainChance}%
                    </Text>
                  </View>
                )}
              </View>
            )}

            <View style={{ marginTop: 12 }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 14, color: theme.mutedText }}>
                  Packing Progress
                </Text>

                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: theme.primary,
                  }}
                >
                  {progress}%
                </Text>
              </View>

              <View
                style={{
                  height: 6,
                  backgroundColor: theme.border,
                  borderRadius: 3,
                  marginTop: 4,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${progress}%`,
                    backgroundColor: progress === 100 ? theme.success : theme.primary,
                    borderRadius: 3,
                  }}
                />
              </View>

              <Text
                style={{
                  fontSize: 12,
                  color: theme.mutedText,
                  marginTop: 4,
                }}
              >
                {packedItems} of {totalItems} items packed
              </Text>
            </View>

            {trip.notes && (
              <View
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: theme.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '500',
                    color: theme.text,
                  }}
                >
                  Notes
                </Text>

                <Text
                  style={{
                    fontSize: 14,
                    color: theme.mutedText,
                    marginTop: 4,
                  }}
                >
                  {trip.notes}
                </Text>
              </View>
            )}
          </View>

          <View style={{ marginTop: 16, flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: theme.primary,
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: 'center',
              }}
              onPress={() => onNavigate('Packing')}
            >
              <Text style={{ color: 'white', fontWeight: '600' }}>
                Manage Packing
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: theme.card,
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: theme.border,
              }}
              onPress={handleEdit}
            >
              <Text style={{ color: theme.text, fontWeight: '500' }}>
                Edit Trip
              </Text>
            </TouchableOpacity>
          </View>

          {/* FIXED: Delete button with correct onPress */}
          <TouchableOpacity
            activeOpacity={1}
            style={{
              marginTop: 12,
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#e80909f5',
              marginBottom: 20,
            }}
            onPress={handleDelete}
          >
            <Text style={{ color: 'white', fontWeight: '600', fontSize: 16 }}>
              Delete Trip
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* In-app delete confirmation modal */}
        <Modal
          visible={deleteModalVisible}
          transparent
          animationType="fade"
          onRequestClose={cancelDelete}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.5)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 24,
            }}
          >
            <View
              style={{
                width: '100%',
                maxWidth: 380,
                backgroundColor: theme.card,
                borderRadius: 20,
                padding: 24,
                borderWidth: 1,
                borderColor: theme.border,
                elevation: 10,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 5 },
                shadowOpacity: 0.2,
                shadowRadius: 10,
              }}
            >
              <View
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  backgroundColor: '#2321218f',
                  alignSelf: 'center',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16,
                }}
              >
                <Icon
                  name="trash-2"
                  size={25}
                  color={'#f2f5f3f0'}
                />
              </View>

              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: theme.text,
                  textAlign: 'center',
                  marginBottom: 8,
                }}
              >
                Delete Trip?
              </Text>

              <Text
                style={{
                  fontSize: 14,
                  color: theme.mutedText,
                  textAlign: 'center',
                  lineHeight: 21,
                  marginBottom: 24,
                }}
              >
                Are you sure you want to delete this trip?
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  gap: 12,
                }}
              >
                <TouchableOpacity
                  onPress={cancelDelete}
                  activeOpacity={0.8}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: theme.background,
                    borderWidth: 1,
                    borderColor: theme.border,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: theme.text,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={confirmDelete}
                  activeOpacity={0.8}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: '#cd0505f5',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontSize: 15,
                      fontWeight: '700',
                    }}
                  >
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
};

const InfoChip = ({ theme, icon, label }) => (
  <View style={{
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  }}>
    <Icon name={icon} size={14} color={theme.mutedText} />
    <Text style={{ fontSize: 12, color: theme.mutedText, marginLeft: 4 }}>{label}</Text>
  </View>
);

const EditTripScreen = ({ theme, trip, onNavigate, onUpdate }) => {
  const [editedTrip, setEditedTrip] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (trip) {
      setEditedTrip({ ...trip });
    }
  }, [trip]);

  const updateField = (key, value) => {
    setEditedTrip(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    if (!editedTrip) {
      Alert.alert('Error', 'Trip data not found');
      return;
    }
    
    const validationErrors = validateTrip(editedTrip);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      Alert.alert('Please fix errors', Object.values(validationErrors)[0]);
      return;
    }
    
    const duration = getDuration(editedTrip.startDate, editedTrip.endDate);
    const updatedTrip = { ...editedTrip, duration };
    onUpdate(trip.id, updatedTrip);
    Alert.alert('Success', 'Trip updated successfully!');
    onNavigate('TripDetails');
  };

  if (!trip || !editedTrip) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: theme.text, fontSize: 18, marginBottom: 12 }}>Loading trip data...</Text>
        <TouchableOpacity 
          style={{ backgroundColor: theme.primary, paddingVertical: 10, paddingHorizontal: 24, borderRadius: 12 }}
          onPress={() => onNavigate('Home')}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>Go Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20, flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <TouchableOpacity onPress={() => onNavigate('TripDetails')} style={{ marginRight: 12 }}>
              <Icon name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={{ fontSize: 22, fontWeight: '700', color: theme.text }}>Edit Trip</Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            <InputField
              theme={theme}
              label="Trip Name"
              placeholder="e.g., Summer Getaway"
              value={editedTrip.name}
              onChangeText={(v) => updateField('name', v)}
              error={errors.name}
            />

            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>Destination</Text>
              <TextInput
                style={{
                  backgroundColor: theme.card,
                  borderWidth: 1,
                  borderColor: errors.destination ? theme.danger : theme.border,
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 14,
                  color: theme.text,
                }}
                placeholder="Destination"
                placeholderTextColor={theme.mutedText}
                value={editedTrip.destination}
                onChangeText={(v) => updateField('destination', v)}
              />
              {errors.destination && <Text style={{ color: theme.danger, fontSize: 12, marginTop: 4 }}>{errors.destination}</Text>}
            </View>

            <View style={{ flexDirection: 'row', marginTop: 16, gap: 12 }}>
              <DatePickerField
                theme={theme}
                label="Start Date"
                value={editedTrip.startDate}
                onSelect={(date) => updateField('startDate', date)}
                error={errors.startDate}
              />
              <DatePickerField
                theme={theme}
                label="End Date"
                value={editedTrip.endDate}
                onSelect={(date) => updateField('endDate', date)}
                error={errors.endDate}
              />
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 8 }}>Trip Type</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {TRIP_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: editedTrip.tripType === type.id ? theme.primary : theme.card,
                      borderWidth: 1,
                      borderColor: editedTrip.tripType === type.id ? theme.primary : theme.border,
                      marginRight: 6,
                      marginBottom: 6,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                    onPress={() => updateField('tripType', type.id)}
                  >
                    <Icon name={type.icon} size={14} color={editedTrip.tripType === type.id ? 'white' : theme.text} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: editedTrip.tripType === type.id ? '600' : '400',
                      color: editedTrip.tripType === type.id ? 'white' : theme.text,
                      marginLeft: 6,
                    }}>
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 8 }}>Travel Style</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {TRAVEL_STYLES.map((style) => (
                  <TouchableOpacity
                    key={style.id}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: editedTrip.travelStyle === style.id ? theme.primary : theme.card,
                      borderWidth: 2,
                      borderColor: editedTrip.travelStyle === style.id ? theme.primary : theme.border,
                      alignItems: 'center',
                    }}
                    onPress={() => updateField('travelStyle', style.id)}
                  >
                    <Icon name={style.icon} size={20} color={editedTrip.travelStyle === style.id ? 'white' : theme.text} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: editedTrip.travelStyle === style.id ? '600' : '400',
                      color: editedTrip.travelStyle === style.id ? 'white' : theme.text,
                      marginTop: 4,
                    }}>
                      {style.label}
                    </Text>
                    <Text style={{
                      fontSize: 10,
                      color: editedTrip.travelStyle === style.id ? '#90CDF4' : theme.mutedText,
                      textAlign: 'center',
                    }}>
                      {style.desc}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 8 }}>Luggage Type</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {LUGGAGE_TYPES.map((luggage) => (
                  <TouchableOpacity
                    key={luggage.id}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: editedTrip.luggageType === luggage.id ? theme.primary : theme.card,
                      borderWidth: 2,
                      borderColor: editedTrip.luggageType === luggage.id ? theme.primary : theme.border,
                      alignItems: 'center',
                    }}
                    onPress={() => updateField('luggageType', luggage.id)}
                  >
                    <Icon name={luggage.icon} size={20} color={editedTrip.luggageType === luggage.id ? 'white' : theme.text} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: editedTrip.luggageType === luggage.id ? '600' : '400',
                      color: editedTrip.luggageType === luggage.id ? 'white' : theme.text,
                      marginTop: 4,
                    }}>
                      {luggage.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>Notes (Optional)</Text>
              <TextInput
                style={{
                  backgroundColor: theme.card,
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 14,
                  color: theme.text,
                  height: 80,
                  textAlignVertical: 'top',
                }}
                placeholder="Anything special about this trip?"
                placeholderTextColor={theme.mutedText}
                value={editedTrip.notes}
                onChangeText={(v) => updateField('notes', v)}
                multiline
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: theme.card, paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: theme.border }}
                onPress={() => onNavigate('TripDetails')}
              >
                <Text style={{ color: theme.text, fontWeight: '500' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 2, backgroundColor: theme.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' }}
                onPress={handleSave}
              >
                <Text style={{ color: 'white', fontWeight: '600', fontSize: 16 }}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// FIXED: PackingScreen with proper scrolling and delete
const PackingScreen = ({ theme, trip, onUpdate, onNavigate }) => {
  const [items, setItems] = useState(trip?.packingItems || []);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [newItem, setNewItem] = useState({ name: '', category: 'Clothing', quantity: 1, note: '' });
  const [showCelebration, setShowCelebration] = useState(false);
  const [progressAnim] = useState(new Animated.Value(0));
  const flatListRef = useRef(null);

  const totalItems = items.length;
  const packedItems = items.filter(i => i.packed).length;
  const progress = totalItems ? Math.round((packedItems / totalItems) * 100) : 0;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  useEffect(() => {
    if (trip) {
      const updatedTrip = { ...trip, packingItems: items };
      onUpdate(trip.id, updatedTrip);
    }
  }, [items]);

  useEffect(() => {
    if (totalItems > 0 && packedItems === totalItems && !showCelebration) {
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3000);
    }
  }, [packedItems, totalItems]);

  const togglePacked = (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setItems(items.map(i => i.id === id ? { ...i, packed: !i.packed } : i));
  };

  // FIXED: Working delete item function with confirmation
  const deleteItem = (id) => {
    Alert.alert(
      'Delete Item',
      'Remove this item from your packing list?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: () => {
            setItems(items.filter(i => i.id !== id));
          } 
        },
      ]
    );
  };

  const addItem = () => {
    if (!newItem.name.trim()) {
      Alert.alert('Item name required');
      return;
    }
    const item = {
      id: Date.now().toString(),
      name: newItem.name.trim(),
      category: newItem.category,
      quantity: newItem.quantity || 1,
      packed: false,
      source: 'custom',
      note: newItem.note.trim() || '',
    };
    setItems([...items, item]);
    setNewItem({ name: '', category: 'Clothing', quantity: 1, note: '' });
    setModalVisible(false);
  };

  const editItem = () => {
    if (!editingItem) return;
    if (!editingItem.name.trim()) {
      Alert.alert('Item name required');
      return;
    }
    setItems(items.map(i => i.id === editingItem.id ? editingItem : i));
    setEditingItem(null);
    setModalVisible(false);
  };

  const groupedItems = items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  if (!trip) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: theme.text }}>Trip not found</Text>
        <TouchableOpacity onPress={() => onNavigate('Home')}>
          <Text style={{ color: theme.primary }}>Go Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderCategory = ({ item: category }) => (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text, marginBottom: 8 }}>{category}</Text>
      {groupedItems[category].map(item => (
        <View key={item.id} style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: theme.card,
          borderRadius: 10,
          padding: 12,
          marginBottom: 6,
          borderWidth: 1,
          borderColor: theme.border,
        }}>
          <TouchableOpacity onPress={() => togglePacked(item.id)} style={{ marginRight: 12 }}>
            <View style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: item.packed ? theme.success : theme.border,
              backgroundColor: item.packed ? theme.success : 'transparent',
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              {item.packed && <Icon name="check" size={14} color="white" />}
            </View>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 14,
              color: item.packed ? theme.mutedText : theme.text,
              textDecorationLine: item.packed ? 'line-through' : 'none',
            }}>
              {item.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
              <Text style={{ fontSize: 12, color: theme.mutedText }}>Qty {item.quantity}</Text>
              {item.source === 'recommended' && (
                <Text style={{ fontSize: 10, color: theme.primary, backgroundColor: theme.background, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 }}>
                  Recommended
                </Text>
              )}
              {item.note && <Text style={{ fontSize: 11, color: theme.mutedText }}>• {item.note}</Text>}
            </View>
          </View>
          {/* FIXED: Working delete button */}
          <TouchableOpacity 
            onPress={() => deleteItem(item.id)} 
            style={{ padding: 8, marginLeft: 4 }}
          >
            <Icon name="trash-2" size={18} color={theme.danger} />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <TouchableOpacity onPress={() => onNavigate('TripDetails')} style={{ marginRight: 12 }}>
            <Icon name="arrow-left" size={24} color={theme.text} />
          </TouchableOpacity>
          <View>
            <Text style={{ fontSize: 22, fontWeight: '700', color: theme.text }}>Packing Plan</Text>
            <Text style={{ fontSize: 12, color: theme.mutedText }}>
              {trip.duration || getDuration(trip.startDate, trip.endDate)} days • {trip.tripType || 'Trip'} • {trip.travelStyle || 'Balanced'}
            </Text>
          </View>
        </View>

        <View style={{
          backgroundColor: theme.card,
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: theme.border,
          marginBottom: 16,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, color: theme.mutedText }}>{packedItems} / {totalItems} packed</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: theme.primary }}>{progress}%</Text>
          </View>
          <View style={{
            height: 6,
            backgroundColor: theme.border,
            borderRadius: 3,
            marginTop: 6,
            overflow: 'hidden',
          }}>
            <Animated.View style={{
              height: '100%',
              width: progressAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
              backgroundColor: progress === 100 ? theme.success : theme.primary,
              borderRadius: 3,
            }} />
          </View>
        </View>

        {Object.keys(groupedItems).length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
            <Icon name="package" size={48} color={theme.mutedText} />
            <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text, marginTop: 16 }}>Your list is empty</Text>
            <Text style={{ fontSize: 14, color: theme.mutedText, textAlign: 'center', marginTop: 4 }}>Add items to your packing list.</Text>
          </View>
        ) : (
          // FIXED: Using FlatList for proper scrolling
          <FlatList
            ref={flatListRef}
            data={Object.keys(groupedItems)}
            keyExtractor={cat => cat}
            renderItem={renderCategory}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={true}
            style={{ flex: 1 }}
          />
        )}
      </View>

      <TouchableOpacity
        style={{
          position: 'absolute',
          bottom: 80,
          right: 20,
          backgroundColor: theme.primary,
          width: 56,
          height: 56,
          borderRadius: 28,
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 8,
          elevation: 6,
        }}
        onPress={() => {
          setEditingItem(null);
          setNewItem({ name: '', category: 'Clothing', quantity: 1, note: '' });
          setModalVisible(true);
        }}
      >
        <Icon name="plus" size={28} color="white" />
      </TouchableOpacity>

      {showCelebration && (
        <Animated.View style={{
          position: 'absolute',
          top: '50%',
          left: 0,
          right: 0,
          alignItems: 'center',
          transform: [{ scale: 1 }],
        }}>
          <View style={{
            backgroundColor: theme.card,
            borderRadius: 20,
            padding: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 12,
            alignItems: 'center',
            marginHorizontal: 40,
          }}>
            <Icon name="check-circle" size={48} color={theme.success} />
            <Text style={{ fontSize: 20, fontWeight: '700', color: theme.text, marginTop: 8 }}>You're all packed!</Text>
            <Text style={{ fontSize: 14, color: theme.mutedText }}>Have a great trip.</Text>
          </View>
        </Animated.View>
      )}

      <Modal visible={modalVisible} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
            <TouchableWithoutFeedback>
              <View style={{
                backgroundColor: theme.card,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 20,
                paddingBottom: Platform.OS === 'ios' ? 40 : 20,
              }}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text, textAlign: 'center', marginBottom: 16 }}>
                  {editingItem ? 'Edit Item' : 'Add Item'}
                </Text>
                <InputField
                  theme={theme}
                  label="Item Name"
                  placeholder="e.g., Phone Charger"
                  value={editingItem ? editingItem.name : newItem.name}
                  onChangeText={(v) => editingItem ? setEditingItem({ ...editingItem, name: v }) : setNewItem({ ...newItem, name: v })}
                />
                <View style={{ marginTop: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>Category</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {CATEGORIES.map(cat => (
                        <TouchableOpacity
                          key={cat}
                          style={{
                            paddingHorizontal: 14,
                            paddingVertical: 6,
                            borderRadius: 16,
                            backgroundColor: (editingItem ? editingItem.category : newItem.category) === cat ? theme.primary : theme.background,
                            borderWidth: 1,
                            borderColor: (editingItem ? editingItem.category : newItem.category) === cat ? theme.primary : theme.border,
                            marginRight: 6,
                          }}
                          onPress={() => editingItem ? setEditingItem({ ...editingItem, category: cat }) : setNewItem({ ...newItem, category: cat })}
                        >
                          <Text style={{
                            fontSize: 12,
                            color: (editingItem ? editingItem.category : newItem.category) === cat ? 'white' : theme.text,
                          }}>
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>Quantity</Text>
                    <TextInput
                      style={{
                        backgroundColor: theme.background,
                        borderWidth: 1,
                        borderColor: theme.border,
                        borderRadius: 10,
                        padding: 10,
                        fontSize: 14,
                        color: theme.text,
                        textAlign: 'center',
                      }}
                      keyboardType="numeric"
                      value={String(editingItem ? editingItem.quantity : newItem.quantity)}
                      onChangeText={(v) => {
                        const qty = parseInt(v) || 1;
                        editingItem ? setEditingItem({ ...editingItem, quantity: qty }) : setNewItem({ ...newItem, quantity: qty });
                      }}
                    />
                  </View>
                  <View style={{ flex: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 6 }}>Note (Optional)</Text>
                    <TextInput
                      style={{
                        backgroundColor: theme.background,
                        borderWidth: 1,
                        borderColor: theme.border,
                        borderRadius: 10,
                        padding: 10,
                        fontSize: 14,
                        color: theme.text,
                      }}
                      placeholder="e.g., Pack in carry-on"
                      placeholderTextColor={theme.mutedText}
                      value={editingItem ? editingItem.note : newItem.note}
                      onChangeText={(v) => editingItem ? setEditingItem({ ...editingItem, note: v }) : setNewItem({ ...newItem, note: v })}
                    />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border }}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={{ color: theme.text, textAlign: 'center', fontWeight: '500' }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: theme.primary }}
                    onPress={editingItem ? editItem : addItem}
                  >
                    <Text style={{ color: 'white', textAlign: 'center', fontWeight: '600' }}>{editingItem ? 'Save' : 'Add Item'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const InsightsScreen = ({ theme, getInsights, trips, currentTip }) => {
  const insights = getInsights();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} showsVerticalScrollIndicator={false}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20 }}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: theme.text }}>Insights</Text>
        <Text style={{ fontSize: 14, color: theme.mutedText, marginBottom: 16 }}>Your travel patterns at a glance</Text>

        {trips.length === 0 ? (
          <View style={{ justifyContent: 'center', alignItems: 'center', padding: 40, marginTop: 40 }}>
            <Icon name="bar-chart-2" size={48} color={theme.mutedText} />
            <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text, marginTop: 16 }}>Not enough travel data yet</Text>
            <Text style={{ fontSize: 14, color: theme.mutedText, textAlign: 'center', marginTop: 4 }}>Create a few trips to see your travel insights.</Text>
          </View>
        ) : (
          <>
            <View style={{
              flexDirection: 'row',
              gap: 12,
              marginBottom: 16,
            }}>
              <View style={{
                flex: 1,
                backgroundColor: theme.card,
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: theme.border,
                alignItems: 'center',
              }}>
                <Text style={{ fontSize: 28, fontWeight: '700', color: theme.primary }}>{insights.averageCompletion}%</Text>
                <Text style={{ fontSize: 12, color: theme.mutedText, textAlign: 'center' }}>Average Packing Completion</Text>
              </View>
              <View style={{
                flex: 1,
                backgroundColor: theme.card,
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: theme.border,
                alignItems: 'center',
              }}>
                <Text style={{ fontSize: 28, fontWeight: '700', color: theme.primary }}>{insights.totalTrips}</Text>
                <Text style={{ fontSize: 12, color: theme.mutedText, textAlign: 'center' }}>Trips Planned</Text>
              </View>
            </View>

            <View style={{
              flexDirection: 'row',
              gap: 12,
              marginBottom: 16,
            }}>
              <View style={{
                flex: 1,
                backgroundColor: theme.card,
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: theme.border,
              }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 8 }}>Top Categories</Text>
                {insights.topCategories.length > 0 ? insights.topCategories.map((cat, i) => (
                  <Text key={i} style={{ fontSize: 13, color: theme.mutedText, marginBottom: 2 }}>• {cat}</Text>
                )) : <Text style={{ fontSize: 13, color: theme.mutedText }}>No data yet</Text>}
              </View>
              <View style={{
                flex: 1,
                backgroundColor: theme.card,
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: theme.border,
              }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 8 }}>Frequent Items</Text>
                {insights.topItems.length > 0 ? insights.topItems.map((item, i) => (
                  <Text key={i} style={{ fontSize: 13, color: theme.mutedText, marginBottom: 2 }}>• {item}</Text>
                )) : <Text style={{ fontSize: 13, color: theme.mutedText }}>No data yet</Text>}
              </View>
            </View>

            <View style={{
              backgroundColor: theme.card,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: theme.border,
              marginBottom: 16,
            }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 4 }}>Travel Summary</Text>
              <Text style={{ fontSize: 13, color: theme.mutedText }}>
                {insights.completed} completed trips • {insights.totalItems} items packed
              </Text>
            </View>

            <View style={{
              backgroundColor: theme.primary,
              borderRadius: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: 'white', marginBottom: 4 }}>💡 Smart Tip</Text>
              <Text style={{ fontSize: 14, color: '#90CDF4' }}>{currentTip}</Text>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
};

const ProfileScreen = ({ theme, themeMode, setThemeMode, onNavigate }) => {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} showsVerticalScrollIndicator={false}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20 }}>
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: theme.primary,
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            <Icon name="user" size={40} color="white" />
          </View>
          <Text style={{ fontSize: 22, fontWeight: '700', color: theme.text, marginTop: 12 }}>TripKit</Text>
          <Text style={{ fontSize: 14, color: theme.mutedText }}>Pack smarter. Travel easier.</Text>
        </View>

        <ProfileSection theme={theme} title="Preferences">
          <TouchableOpacity
            style={{
              backgroundColor: theme.card,
              borderRadius: 12,
              padding: 16,
              borderWidth: 1,
              borderColor: theme.border,
            }}
            onPress={() => onNavigate('Settings')}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="moon" size={20} color={theme.mutedText} />
                <Text style={{ fontSize: 15, color: theme.text, marginLeft: 12 }}>Appearance</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: theme.mutedText, marginRight: 8 }}>
                  {themeMode === 'system' ? 'System' : themeMode.charAt(0).toUpperCase() + themeMode.slice(1)}
                </Text>
                <Icon name="chevron-right" size={16} color={theme.mutedText} />
              </View>
            </View>
          </TouchableOpacity>
        </ProfileSection>

        <ProfileSection theme={theme} title="App">
          <ProfileRow
            theme={theme}
            icon="settings"
            label="Settings"
            onPress={() => onNavigate('Settings')}
          />
          <ProfileRow
            theme={theme}
            icon="info"
            label="About TripKit"
            onPress={() => onNavigate('About')}
          />
          <ProfileRow
            theme={theme}
            icon="refresh-cw"
            label={`Version ${APP_VERSION}`}
            onPress={() => {
              Alert.alert('Update Check', 'You\'re using the latest version (1.0.0)');
            }}
          />
        </ProfileSection>

        <ProfileSection theme={theme} title="Developer">
          <View style={{
            backgroundColor: theme.card,
            borderRadius: 12,
            padding: 16,
            borderWidth: 1,
            borderColor: theme.border,
          }}>
            <Text style={{ fontSize: 15, fontWeight: '500', color: theme.text }}>Marjan Yousafzai</Text>
            <Text style={{ fontSize: 13, color: theme.mutedText, marginTop: 4 }}>Full Stack Developer</Text>
            <TouchableOpacity
              style={{ marginTop: 8 }}
              onPress={() => Linking.openURL('mailto:yousafzaimarjan05@gmail.com')}
            >
              <Text style={{ fontSize: 13, color: theme.primary }}>yousafzaimarjan05@gmail.com</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
              <TouchableOpacity onPress={() => Linking.openURL('https://github.com/yousafzai05')}>
                <Text style={{ fontSize: 13, color: theme.primary }}>GitHub</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Linking.openURL('https://www.linkedin.com/in/marjan-yousafzai/')}>
                <Text style={{ fontSize: 13, color: theme.primary }}>LinkedIn</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ProfileSection>
      </View>
    </ScrollView>
  );
};

const ProfileSection = ({ theme, title, children }) => (
  <View style={{ marginBottom: 20 }}>
    <Text style={{ fontSize: 13, fontWeight: '600', color: theme.mutedText, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
      {title}
    </Text>
    {children}
  </View>
);

const ProfileRow = ({ theme, icon, label, onPress }) => (
  <TouchableOpacity
    style={{
      backgroundColor: theme.card,
      padding: 14,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}
    onPress={onPress}
  >
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Icon name={icon} size={18} color={theme.mutedText} />
      <Text style={{ fontSize: 15, color: theme.text, marginLeft: 12 }}>{label}</Text>
    </View>
    <Icon name="chevron-right" size={16} color={theme.mutedText} />
  </TouchableOpacity>
);

const SettingsScreen = ({ theme, themeMode, setThemeMode, onNavigate }) => {
  const options = ['Light', 'Dark', 'System Default'];
  const values = ['light', 'dark', 'system'];

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <TouchableOpacity onPress={() => onNavigate('Profile')} style={{ marginRight: 12 }}>
            <Icon name="arrow-left" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 22, fontWeight: '700', color: theme.text }}>Settings</Text>
        </View>

        <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text, marginBottom: 12 }}>Appearance</Text>
        <View style={{
          backgroundColor: theme.card,
          borderRadius: 16,
          padding: 12,
          borderWidth: 1,
          borderColor: theme.border,
        }}>
          {options.map((label, i) => (
            <TouchableOpacity
              key={i}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 8,
                borderBottomWidth: i < options.length - 1 ? 1 : 0,
                borderBottomColor: theme.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
              onPress={() => setThemeMode(values[i])}
            >
              <Text style={{ fontSize: 15, color: theme.text }}>{label}</Text>
              {themeMode === values[i] && <Icon name="check-circle" size={20} color={theme.primary} />}
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ marginTop: 24 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text, marginBottom: 12 }}>About</Text>
          <View style={{
            backgroundColor: theme.card,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: theme.border,
          }}>
            <Text style={{ fontSize: 14, color: theme.text }}>TripKit {APP_VERSION}</Text>
            <Text style={{ fontSize: 13, color: theme.mutedText, marginTop: 4 }}>Pack smarter. Travel easier.</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const AboutScreen = ({ theme, onNavigate }) => {
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <TouchableOpacity onPress={() => onNavigate('Profile')} style={{ marginRight: 12 }}>
            <Icon name="arrow-left" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 22, fontWeight: '700', color: theme.text }}>About TripKit</Text>
        </View>

        <View style={{
          backgroundColor: theme.card,
          borderRadius: 16,
          padding: 20,
          borderWidth: 1,
          borderColor: theme.border,
        }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: theme.text }}>TripKit</Text>
          <Text style={{ fontSize: 14, color: theme.mutedText, marginTop: 4 }}>Pack smarter. Travel easier.</Text>
          <Text style={{ fontSize: 14, color: theme.text, marginTop: 16, lineHeight: 22 }}>
            TripKit helps travelers create personalized packing plans using destination information, travel preferences and live weather conditions.
          </Text>

          <View style={{ marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: theme.border }}>
            <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text }}>Version {APP_VERSION}</Text>
            <Text style={{ fontSize: 14, color: theme.mutedText, marginTop: 4 }}>Developer: Marjan Yousafzai</Text>
            <TouchableOpacity onPress={() => Linking.openURL('mailto:yousafzaimarjan05@gmail.com')}>
              <Text style={{ fontSize: 14, color: theme.primary, marginTop: 2 }}>yousafzaimarjan05@gmail.com</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
              <TouchableOpacity onPress={() => Linking.openURL('https://github.com/yousafzai05')}>
                <Text style={{ fontSize: 14, color: theme.primary }}>GitHub</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Linking.openURL('https://www.linkedin.com/in/marjan-yousafzai/')}>
                <Text style={{ fontSize: 14, color: theme.primary }}>LinkedIn</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};