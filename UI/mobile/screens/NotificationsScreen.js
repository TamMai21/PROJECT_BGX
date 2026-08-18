import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Alert
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import io from 'socket.io-client';
import { NOTIFICATION_URL, API_URL } from '@env';
import axios from 'axios';
import { fetchUserAccount, setUnreadNotificationCount, decrementUnreadNotificationCount } from '../redux/slice/userSlice';
import { SafeAreaView } from 'react-native-safe-area-context';
import FullScreenLoader from '../components/FullScreenLoader';

const getNotifyServer = () => {
  if (NOTIFICATION_URL && NOTIFICATION_URL !== 'undefined') {
    return NOTIFICATION_URL;
  }
  if (API_URL && API_URL !== 'undefined') {
    return API_URL.replace(':1014', ':3001');
  }
  return 'http://192.168.0.252:3001';
};

const NOTIFY_SERVER = getNotifyServer();
const NOTIFY_API_SERVER = (API_URL && API_URL !== 'undefined') ? API_URL : 'http://192.168.0.252:1014';

const NotificationsScreen = ({ navigation }) => {
  const user = useSelector(state => state.user);
  const userInfo = user?.userData?.userData || user?.userData || {};
  const userCode = userInfo.userCode || user?.userData?.userCode || '';

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null);
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();

  const dedupeById = (arr) => {
    const map = new Map();
    for (const item of arr) map.set(item._id, item);
    return Array.from(map.values());
  };

  const upsertById = (arr, item) => {
    const map = new Map(arr.map(n => [n._id, n]));
    map.set(item._id, { ...map.get(item._id), ...item });
    return Array.from(map.values());
  };

  const sortByCreatedAtDesc = (arr) =>
    [...arr].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Synchronize unread notifications count with Redux safely after render
  useEffect(() => {
    const count = notifications.filter(n => !n.isRead).length;
    setUnreadCount(count);
    dispatch(setUnreadNotificationCount(count));
  }, [notifications, dispatch]);

  useEffect(() => {
    if (!userCode) return;
    getNotifications(userCode);
  }, [userCode]);

  const getNotifications = async (code) => {
    try {
      const baseURL = `${NOTIFY_API_SERVER}/api/notifications/${code}`;
      setLoading(true);
      const response = await axios.get(baseURL, { timeout: 5000 });

      const uniq = dedupeById(response.data || []);
      const sorted = sortByCreatedAtDesc(uniq);

      setNotifications(sorted);
    } catch (error) {
      console.log('Thông báo chưa có hoặc không thể kết nối tới server thông báo:', error?.message);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!userCode) return;
    if (socketRef.current) return;

    let newSocket = null;
    try {
      newSocket = io(NOTIFY_SERVER, { transports: ['websocket', 'polling'], timeout: 8000, reconnection: true });
      socketRef.current = newSocket;

      newSocket.on('connect', () => {
        console.log('✅ Socket connected to Notification server');
        newSocket.emit('register', userCode);
      });

      newSocket.off('new_notification');

      newSocket.on('new_notification', (data) => {
        console.log('📩 Notification received:', data);

        setNotifications(prev => {
          const existed = prev.some(n => n._id === data._id);
          const merged = existed ? upsertById(prev, data) : [data, ...prev];
          return sortByCreatedAtDesc(merged);
        });
      });
    } catch (err) {
      console.log('Socket connection failed:', err?.message);
    }

    return () => {
      try {
        if (newSocket) {
          newSocket.off('new_notification');
          newSocket.disconnect();
        }
      } catch (e) {
        // ignore
      }
      socketRef.current = null;
    };
  }, [userCode, dispatch]);

  const markAsRead = async (_id) => {
    try {
      const baseURL = `${NOTIFY_API_SERVER}/api/notifications/${_id}/read`;
      setLoading(true);
      await axios.put(baseURL);
      setNotifications(prev => prev.map(it => it._id === _id ? { ...it, isRead: true } : it));
    } catch (error) {
      console.log('Lỗi khi đánh dấu đã đọc:', error?.message);
    } finally {
      setLoading(false);
    }
  };

  const markAllAsRead = async () => {
    try {
      const baseURL = `${NOTIFY_API_SERVER}/api/notifications/mark-all-read/${userCode}`;
      setLoading(true);
      await axios.put(baseURL);
      setNotifications(prev => prev.map(item => ({ ...item, isRead: true })));
      setUnreadCount(0);
      dispatch(setUnreadNotificationCount(0));
    } catch (error) {
      console.log('Lỗi khi đánh dấu tất cả đã đọc:', error?.message);
    } finally {
      setLoading(false);
    }
  };

  const getNotificationConfig = (type) => {
    const configs = {
      payment: { icon: 'payment', color: '#1565C0', bg: '#E3F2FD', label: 'Thanh toán' },
      deposit: { icon: 'account-balance-wallet', color: '#2E7D32', bg: '#E8F5E9', label: 'Nạp tiền' },
      membership: { icon: 'card-membership', color: '#7B1FA2', bg: '#F3E5F5', label: 'Gói đỗ xe' },
      reminder: { icon: 'access-time', color: '#FF9800', bg: '#FFF3E0', label: 'Nhắc nhở' },
      promotion: { icon: 'local-offer', color: '#E91E63', bg: '#FCE4EC', label: 'Khuyến mãi' },
      transfer: { icon: 'swap-horiz', color: '#4CAF50', bg: '#E8F5E9', label: 'Chuyển khoản' },
      system: { icon: 'system-update', color: '#9C27B0', bg: '#F3E5F5', label: 'Hệ thống' },
    };
    return configs[type] || { icon: 'notifications', color: '#78909C', bg: '#F5F5F5', label: 'Thông báo' };
  };

  const formatDateTime = (createdAt) => {
    const dateObj = new Date(createdAt || Date.now());
    if (isNaN(dateObj)) return { date: '--/--/----', time: '--:--', relative: '' };

    const now = new Date();
    const diff = now - dateObj;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    let relative = '';
    if (minutes < 1) relative = 'Vừa xong';
    else if (minutes < 60) relative = `${minutes} phút trước`;
    else if (hours < 24) relative = `${hours} giờ trước`;
    else if (days < 7) relative = `${days} ngày trước`;

    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const year = dateObj.getFullYear();
    const h = String(dateObj.getHours()).padStart(2, '0');
    const m = String(dateObj.getMinutes()).padStart(2, '0');

    return { 
      date: `${day}/${month}/${year}`, 
      time: `${h}:${m}`,
      relative
    };
  };

  const renderItem = ({ item }) => {
    console.log('item: ', item);
    const config = getNotificationConfig(item.type);
    const { time, date, relative } = formatDateTime(item.createdAt);

    return (
      <TouchableOpacity
        style={[styles.notificationItem, !item.isRead && styles.unreadItem]}
        onPress={() => markAsRead(item._id)}
        activeOpacity={0.7}
      >
        <View style={[styles.notificationIconContainer, { backgroundColor: config.bg }]}>
          <MaterialIcons name={config.icon} size={24} color={config.color} />
        </View>

        <View style={styles.notificationContent}>
          <View style={styles.notificationHeader}>
            <View style={[styles.typeBadge, { backgroundColor: config.bg }]}>
              <Text style={[styles.typeText, { color: config.color }]}>{config.label}</Text>
            </View>
            {!item.isRead && <View style={styles.unreadDot} />}
          </View>

          <Text style={[styles.notificationTitle, !item.isRead && styles.unreadText]}>
            {item.title}
          </Text>
          <Text style={styles.notificationMessage} numberOfLines={2}>
            {item.message}
          </Text>

          <View style={styles.timeContainer}>
            <Ionicons name="time-outline" size={14} color="#B0BEC5" />
            <Text style={styles.notificationTime}>
              {relative || `${time} - ${date}`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => {
    return (
      <View style={styles.headerSection}>
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <View style={styles.statIconContainer}>
              <MaterialIcons name="notifications-active" size={24} color="#1565C0" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statValue}>{unreadCount}</Text>
              <Text style={styles.statLabel}>Chưa đọc</Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <View style={styles.statIconContainer}>
              <MaterialIcons name="inbox" size={24} color="#4CAF50" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statValue}>{notifications.length}</Text>
              <Text style={styles.statLabel}>Tổng số</Text>
            </View>
          </View>
        </View>

        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.markAllButton}
            onPress={markAllAsRead}
            activeOpacity={0.7}
          >
            <MaterialIcons name="done-all" size={20} color="white" />
            <Text style={styles.markAllButtonText}>Đánh dấu tất cả đã đọc</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <MaterialIcons name="notifications-off" size={64} color="#BDBDBD" />
      </View>
      <Text style={styles.emptyTitle}>Không có thông báo</Text>
      <Text style={styles.emptyText}>
        Bạn sẽ nhận được thông báo về các hoạt động quan trọng tại đây
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FullScreenLoader visible={loading} message="Đang tải thông báo..." />
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Thông báo</Text>
      </View>

      <View style={styles.container}>
        <FlatList
          data={notifications}
          renderItem={renderItem}
          keyExtractor={item => item._id.toString()}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={notifications.length === 0 ? { flex: 1 } : { paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1565C0',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#1565C0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  headerSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  statsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
  },
  statLabel: {
    fontSize: 13,
    color: '#78909C',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  markAllButton: {
    backgroundColor: '#1565C0',
    borderRadius: 10,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 2,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  markAllButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  notificationItem: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  unreadItem: {
    borderLeftWidth: 4,
    borderLeftColor: '#1565C0',
    elevation: 2,
  },
  notificationIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1565C0',
  },
  notificationTitle: {
    fontSize: 15,
    color: '#212121',
    marginBottom: 6,
    fontWeight: '500',
  },
  unreadText: {
    fontWeight: '700',
  },
  notificationMessage: {
    fontSize: 14,
    color: '#78909C',
    lineHeight: 20,
    marginBottom: 8,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notificationTime: {
    fontSize: 12,
    color: '#B0BEC5',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#78909C',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default NotificationsScreen;
