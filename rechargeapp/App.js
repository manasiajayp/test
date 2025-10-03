import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [search, setSearch] = useState('');
  const [favourites, setFavourites] = useState([]);
  const [expoPushToken, setExpoPushToken] = useState('');
  const [permissionStatus, setPermissionStatus] = useState(null);
  const notificationListener = useRef();

  const plans = [
    { id: '1', title: '₹199 – 1GB/day for 28 days' },
    { id: '2', title: '₹399 – 1.5GB/day for 56 days' },
    { id: '3', title: '₹599 – 2GB/day for 84 days' },
    { id: '4', title: '₹2999 – 2.5GB/day for 365 days' },
  ];

  useEffect(() => {
    // Listen to notifications
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log("📲 Notification Received:", notification);
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener.current);
    };
  }, []);

  const requestPushToken = async () => {
    const token = await registerForPushNotificationsAsync();
    setExpoPushToken(token || '');
    setPermissionStatus(token ? 'granted' : 'denied');

    if (token) {
      sendTokenToBackend(token);
    }
  };

  const sendTokenToBackend = async (token) => {
    try {
      await fetch("http://YOUR_BACKEND_PUBLIC_IP:8080/api/registerToken", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "demoUser", token })
      });
      console.log("✅ Token sent to backend");
    } catch (err) {
      console.error("❌ Failed to send token to backend", err);
    }
  };

  const toggleFavourite = (id) => {
    setFavourites(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const filtered = plans.filter(p => p.title.toLowerCase().includes(search.toLowerCase()));
  const favPlans = plans.filter(p => favourites.includes(p.id));

  const renderPlan = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardText}>{item.title}</Text>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.rechargeBtn}>
          <Text style={styles.rechargeText}>Recharge</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => toggleFavourite(item.id)}>
          <Ionicons
            name={favourites.includes(item.id) ? 'star' : 'star-outline'}
            size={22}
            color={favourites.includes(item.id) ? '#FFD700' : '#888'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderContent = () => {
    if (activeTab === 'Home' || activeTab === 'Recharge') {
      return (
        <>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color="#666" style={{marginRight: 6}}/>
            <TextInput
              placeholder="Search recharge plans..."
              value={search}
              onChangeText={setSearch}
              style={{ flex: 1 }}
            />
          </View>

          <Text style={styles.sectionTitle}>Recommended Plans</Text>
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            renderItem={renderPlan}
            ListEmptyComponent={<Text style={styles.empty}>No plans found</Text>}
          />

          <View style={{ padding: 12 }}>
            <Text style={{ fontSize: 14, color: '#333' }}>
              Push Notifications Permission: {permissionStatus || "unknown"}
            </Text>
            <Text style={{ fontSize: 14, color: '#333' }}>
              Expo Push Token: {expoPushToken || "No token yet"}
            </Text>
            <TouchableOpacity style={styles.getTokenBtn} onPress={requestPushToken}>
              <Text style={styles.getTokenText}>Get Push Token</Text>
            </TouchableOpacity>
          </View>
        </>
      );
    }

    if (activeTab === 'Favourites') {
      return (
        <>
          <Text style={styles.sectionTitle}>Favourite Plans</Text>
          <FlatList
            data={favPlans}
            keyExtractor={item => item.id}
            renderItem={renderPlan}
            ListEmptyComponent={<Text style={styles.empty}>No favourites yet</Text>}
          />
        </>
      );
    }
  };

  const [activeTab, setActiveTab] = useState('Home');

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.logo}>📶PlanEase</Text>
        <View style={styles.topIcons}>
          <Ionicons name="notifications-outline" size={24} color="#fff" style={styles.icon}/>
          <Ionicons name="person-circle-outline" size={26} color="#fff" style={styles.icon}/>
        </View>
      </View>

      {renderContent()}

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('Home')}>
          <Ionicons name="home" size={22} color="#fff" />
          <Text style={styles.tabText}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('Recharge')}>
          <Ionicons name="flash" size={22} color="#fff" />
          <Text style={styles.tabText}>Recharge</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('Favourites')}>
          <Ionicons name="star" size={22} color="#fff" />
          <Text style={styles.tabText}>Favourites</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

async function registerForPushNotificationsAsync() {
  if (!Constants.isDevice) {
    alert('⚠️ Must use a physical device for Push Notifications');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  console.log("Existing notification permission:", existingStatus);

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
    console.log("Requested permission result:", status);
  }

  if (finalStatus !== 'granted') {
    alert('❌ Notification permission denied. Please enable it in your device settings.');
    return null;
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;
  console.log("✅ Expo Push Token:", token);

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  return token;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#0a84ff' },
  logo: { fontSize: 22, fontWeight: '700', color: '#fff' },
  topIcons: { flexDirection: 'row' },
  icon: { marginLeft: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 12, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#e0e0e0' },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginHorizontal: 14, marginTop: 8, marginBottom: 6, color: '#333' },
  card: { backgroundColor: '#fff', marginHorizontal: 14, marginVertical: 6, padding: 16, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  cardText: { fontSize: 16, marginBottom: 10 },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rechargeBtn: { backgroundColor: '#0a84ff', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  rechargeText: { color: '#fff', fontWeight: '600' },
  empty: { textAlign: 'center', color: '#888', marginTop: 20 },
  bottomBar: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#0a84ff', paddingVertical: 10 },
  tab: { alignItems: 'center' },
  tabText: { color: '#fff', fontSize: 12, marginTop: 2 },
  getTokenBtn: { backgroundColor: '#0a84ff', padding: 10, borderRadius: 8, marginTop: 12 },
  getTokenText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
});
