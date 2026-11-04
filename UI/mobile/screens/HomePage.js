import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import Header from '../components/Header';
import FeatureGrid from '../components/FeatureGrid';
import { useSelector, useDispatch } from 'react-redux';
import { fetchParkingData, resetParkingLoading } from '../redux/slice/userSlice';
import FullScreenLoader from '../components/FullScreenLoader';

const { width } = Dimensions.get('window');

const HomePage = ({ navigation, promotions, announcements }) => {
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [currentParkingInfo, setCurrentParkingInfo] = useState(null);

  // Lấy từ Redux
  const user = useSelector(state => state.user);
  const { 
    parkingLots, 
    tickets, 
    parkingLoading, 
    lastParkingFetch, 
    cacheTimeout,
    isAuthenticated // THÊM isAuthenticated
  } = useSelector(state => state.user);

  const userInfo = user.userData.userData || {
    userCode: '',
    name: '',
    phoneNumber: '',
    email: '',
    gender: true,
    dateOfBirth: '',
    address: '',
    role: '',
    balance: 0
  };

  // Format time
  const formatTime = (timeStr) => {
    if (!timeStr) return null;
    const date = new Date(timeStr);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

// Metadata chi tiết các khu vực bãi xe trong trường (Khớp với thuyết minh Đồ án)
const PARKING_LOT_METADATA = {
  'GL': {
    friendlyName: 'Khu Giảng đường H-X (GL)',
    location: 'Cổng 2 • Dãy phòng học lý thuyết',
    iconColor: '#1565C0',
    iconBg: '#E3F2FD',
  },
  'GR': {
    friendlyName: 'Khu Giảng đường A-B (GR)',
    location: 'Cổng 1 • Tòa nhà trung tâm hiệu bộ',
    iconColor: '#1565C0',
    iconBg: '#E3F2FD',
  },
  'BL': {
    friendlyName: 'Khu Thư viện trung tâm (BL)',
    location: 'Tòa nhà Thư viện trung tâm 7 tầng',
    iconColor: '#E65100',
    iconBg: '#FFF3E0',
  },
  'BR': {
    friendlyName: 'Khu Ký túc xá sinh viên (BR)',
    location: 'Khuôn viên Ký túc xá sinh viên',
    iconColor: '#2E7D32',
    iconBg: '#E8F5E9',
  },
  'VR': {
    friendlyName: 'Khu Nhà thi đấu & Thể thao (VR)',
    location: 'Cạnh Sân vận động & Nhà thể thao',
    iconColor: '#C62828',
    iconBg: '#FFEBEE',
  },
  'G1L': {
    friendlyName: 'Khu Giảng đường tầng 1 (G1L)',
    location: 'Bãi xe nổi tầng 1 bên trái',
    iconColor: '#1565C0',
    iconBg: '#E3F2FD',
  },
  'T': {
    friendlyName: 'Bãi xe sân thượng (T)',
    location: 'Tầng thượng tòa nhà giữ xe',
    iconColor: '#1565C0',
    iconBg: '#E3F2FD',
  },
};

  // Map parking areas với useMemo
  const parkingAreas = useMemo(() => {
    if (!isAuthenticated) return [];
    return (parkingLots || []).map(p => {
      const rawCode = String(p.parkingLotName || p.code || p.name || '').trim().toUpperCase();
      const meta = PARKING_LOT_METADATA[rawCode] || {};
      const cap = parseInt(p.capacity || p.totalSpot || 500, 10);
      const occ = parseInt(p.currentVehicles || p.occupiedSpot || 0, 10);
      const avail = typeof p.available === 'number' ? p.available : Math.max(0, cap - occ);

      return {
        id: p.parkingLotId || p.id || rawCode,
        code: rawCode,
        name: meta.friendlyName || (rawCode ? `Khu vực ${rawCode}` : p.name || 'Bãi xe'),
        location: meta.location || p.location || p.description || 'Đại học Công nghiệp TP.HCM',
        description: meta.location || p.location || p.description || 'Đại học Công nghiệp TP.HCM',
        iconColor: meta.iconColor || '#1565C0',
        iconBg: meta.iconBg || '#E3F2FD',
        total: cap,
        available: avail,
        status: p.status || 'Active',
        updatedAt: p.updatedAt
      };
    });
  }, [parkingLots, isAuthenticated]);

  // Tính toán xe đang gửi
  useEffect(() => {
    if (!isAuthenticated) return;
    
    if (tickets.length > 0 && parkingLots.length > 0) {
      for (const ticket of tickets) {
        if (ticket.detailInOut && Array.isArray(ticket.detailInOut) && ticket.detailInOut.length > 0) {
          const sortedDetails = [...ticket.detailInOut].sort(
            (a, b) => new Date(a?.timeIn || 0) - new Date(b?.timeIn || 0)
          );
          
          const lastDetail = sortedDetails[sortedDetails.length - 1];
          
          if (lastDetail && !lastDetail.timeOut) {
            const parkingLot = parkingLots.find(lot => lot.parkingLotName === ticket.stationId);
            setCurrentParkingInfo({
              vehiclePlate: lastDetail.vehicle?.plate || ticket.licensePlate || 'N/A',
              vehicleType: lastDetail.vehicle?.type || 'Motorcycle',
              stationId: ticket.stationId,
              parkingLot: ticket.parkingLotName || parkingLot?.description || 'N/A',
              checkInTime: formatTime(lastDetail.timeIn) || 'N/A',
              ticketId: ticket._id || ticket.id,
              detail: lastDetail,
            });
            return;
          }
        } else if (!ticket.timeOut) {
          // Flat ticket case
          const parkingLot = parkingLots.find(lot => lot.parkingLotName === ticket.stationId);
          setCurrentParkingInfo({
            vehiclePlate: ticket.licensePlate || ticket.vehicle?.plate || 'N/A',
            vehicleType: ticket.vehicle?.type || 'Motorcycle',
            stationId: ticket.stationId,
            parkingLot: ticket.parkingLotName || parkingLot?.description || 'N/A',
            checkInTime: formatTime(ticket.timeIn) || 'N/A',
            ticketId: ticket._id || ticket.id,
            detail: ticket,
          });
          return;
        }
      }
      setCurrentParkingInfo(null);
    }
  }, [tickets, parkingLots, isAuthenticated]); // THÊM dependency

  // Ref chống gọi lặp vô tận
  const isFetchingRef = useRef(false);

  // Fetch data với cache check
  const fetchData = useCallback(async (forceRefresh = false) => {
    if (!isAuthenticated) return;
    // Chống gọi đồng thời
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    const now = Date.now();
    const shouldFetch = forceRefresh || !lastParkingFetch || (now - lastParkingFetch > cacheTimeout);

    if (!shouldFetch) {
      isFetchingRef.current = false;
      return;
    }

    try {
      if (forceRefresh) setRefreshing(true);

      await dispatch(fetchParkingData(user)).unwrap();
    } catch (error) {
      console.warn('⚠️ Không tải được dữ liệu đỗ xe:', error?.message || error);
      dispatch(resetParkingLoading());
    } finally {
      if (forceRefresh) setRefreshing(false);
      isFetchingRef.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]); // Chỉ phụ thuộc vào isAuthenticated, dùng ref tương thích

  // Chỉ gọi 1 lần khi isAuthenticated thay đổi
  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]); // Không dùng [fetchData] tránh vòng lặp

  const onRefresh = useCallback(() => {
    if (!isAuthenticated) return; // THÊM kiểm tra
    fetchData(true);
  }, [fetchData, isAuthenticated]); // THÊM dependency

  const handleRegisterParking = useCallback(() => {
    navigation.navigate('Home', { screen: 'ParkingHistory' });
  }, [navigation]);

  const handleFeaturePress = useCallback((featureId) => {
    switch (featureId) {
      case 'membership':
        navigation.navigate('Membership');
        break;
      case 'parking-history':
        navigation.navigate('Home', { screen: 'ParkingHistory' });
        break;
      case 'vehicle-location':
        navigation.navigate('ParkingLocation');
        break;
      case 'wallet':
        navigation.navigate('Wallet');
        break;
      case 'support':
        navigation.navigate('Profile', { screen: 'Help' });
        break;
      default:
        console.warn(`Unknown feature: ${featureId}`);
    }
  }, [navigation]);

  const handleWalletAction = useCallback((action) => {
    switch (action) {
      case 'topup':
        navigation.navigate('TopUp');
        break;
      case 'payment':
        navigation.navigate('Payment');
        break;
      case 'withdraw':
        navigation.navigate('Withdraw');
        break;
      case 'history':
        navigation.navigate('TransactionHistory');
        break;
      default:
        navigation.navigate('Wallet');
    }
  }, [navigation]);

  const formatCurrency = useCallback((amount) => {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
  }, []);

  const renderParkingArea = useCallback(({ item }) => {
    const total = item.total || 500;
    const avail = Math.max(0, item.available);
    const fillPercent = Math.max(0, Math.min(100, Math.round((avail / total) * 100)));

    let statusBadge = {
      label: 'Còn chỗ',
      badgeBg: '#E8F5E9',
      textColor: '#2E7D32',
      barColor: '#43A047',
    };

    if (avail <= 15 || fillPercent <= 5) {
      statusBadge = {
        label: 'Đã đầy',
        badgeBg: '#FFEBEE',
        textColor: '#C62828',
        barColor: '#E53935',
      };
    } else if (avail <= 60 || fillPercent <= 15) {
      statusBadge = {
        label: 'Sắp đầy',
        badgeBg: '#FFF3E0',
        textColor: '#E65100',
        barColor: '#FB8C00',
      };
    }

    return (
      <TouchableOpacity
        style={styles.parkingItem}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('ParkingDetail', { parkingArea: item })}
      >
        <View style={styles.parkingInfo}>
          <View style={[styles.parkingIconContainer, { backgroundColor: item.iconBg || '#E3F2FD' }]}>
            <FontAwesome5 name="parking" size={18} color={item.iconColor || '#1565C0'} />
          </View>
          <View style={styles.parkingTextContainer}>
            <View style={styles.parkingTitleRow}>
              <Text style={styles.parkingName} numberOfLines={1}>
                {item.name}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: statusBadge.badgeBg }]}>
                <Text style={[styles.statusBadgeText, { color: statusBadge.textColor }]}>
                  {statusBadge.label}
                </Text>
              </View>
            </View>

            <View style={styles.parkingMetaRow}>
              <Text style={styles.parkingLocation} numberOfLines={1}>
                <MaterialIcons name="place" size={13} color="#757575" /> {item.location}
              </Text>
            </View>

            <View style={styles.parkingNumbersRow}>
              <Text style={styles.parkingStatus}>
                Còn trống: <Text style={[styles.parkingSlotHighlight, { color: statusBadge.textColor }]}>{avail}</Text> / {total} chỗ
              </Text>
              <Text style={[styles.parkingPercentText, { color: statusBadge.textColor }]}>
                {fillPercent}% trống
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.parkingStatusBar}>
          <View
            style={[
              styles.parkingStatusFill,
              {
                width: `${fillPercent}%`,
                backgroundColor: statusBadge.barColor,
              }
            ]}
          />
        </View>
      </TouchableOpacity>
    );
  }, [navigation]);

  const renderPromotionItem = useCallback(({ item }) => (
    <TouchableOpacity
      style={[styles.promotionCard, { backgroundColor: item.color }]}
      onPress={() => navigation.navigate('PromotionDetail', { promotion: item })}
    >
      <View style={styles.promotionIcon}>
        <MaterialIcons name={item.icon} size={24} color={item.iconColor} />
      </View>
      <Text style={styles.promotionTitle}>{item.title}</Text>
      <Text style={styles.promotionDesc}>{item.description}</Text>
    </TouchableOpacity>
  ), [navigation]);

  // REDIRECT nếu không authenticated
  useEffect(() => {
    if (!isAuthenticated && navigation) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    }
  }, [isAuthenticated, navigation]);

  return (
    <View style={styles.container}>
      <FullScreenLoader visible={parkingLoading && !refreshing} message="Đang tải dữ liệu..." />
      <StatusBar barStyle="light-content" backgroundColor="#0B3C7B" />
      <Header
        studentInfo={userInfo}
        onRegisterParking={handleRegisterParking}
        onNotificationPress={() => navigation.navigate('Notifications')}
        onLocationPress={() => navigation.navigate('ParkingLocation')}
        navigation={navigation}
        currentParkingInfo={currentParkingInfo}
      />

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Wallet Card */}
        <View style={styles.walletCardContainer}>
          <View style={styles.walletHeader}>
            <View style={styles.walletTitleContainer}>
              <MaterialIcons name="account-balance-wallet" size={20} color="#1565C0" />
              <Text style={styles.walletTitle}>Ví Điện Tử</Text>
            </View>
            <TouchableOpacity onPress={() => handleWalletAction('history')}>
              <Text style={styles.viewAllText}>Xem lịch sử</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.balanceContainer}>
            <Text style={styles.balanceLabel}>Số dư hiện tại</Text>
            <Text style={styles.balanceAmount}>
              {formatCurrency(userInfo.balance || 0)}
            </Text>
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleWalletAction('topup')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#E3F2FD' }]}>
                <MaterialIcons name="add" size={24} color="#1565C0" />
              </View>
              <Text style={styles.actionText}>Nạp tiền</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleWalletAction('payment')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#E8F5E9' }]}>
                <MaterialIcons name="payment" size={24} color="#4CAF50" />
              </View>
              <Text style={styles.actionText}>Thanh toán</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleWalletAction('withdraw')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#FFF3E0' }]}>
                <MaterialIcons name="account-balance-wallet" size={24} color="#FF9800" />
              </View>
              <Text style={styles.actionText}>Rút tiền</Text>
            </TouchableOpacity>
          </View>
        </View>

        <FeatureGrid onFeaturePress={handleFeaturePress} />

        {parkingAreas?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Trạng thái bãi đỗ xe</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ParkingMap')}>
                <Text style={styles.viewAllText}>Xem bản đồ</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={parkingAreas}
              renderItem={renderParkingArea}
              keyExtractor={item => item.id.toString()}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {promotions?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Khuyến mãi</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Promotions')}>
                <Text style={styles.viewAllText}>Xem tất cả</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              data={promotions}
              renderItem={renderPromotionItem}
              keyExtractor={item => item.id.toString()}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.promotionList}
            />
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
  },
  viewAllText: {
    fontSize: 14,
    color: '#1565C0',
    fontWeight: '500',
  },
  sectionTitleWithLive: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2E7D32',
    marginRight: 5,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2E7D32',
    letterSpacing: 0.2,
  },
  parkingItem: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  parkingInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  parkingIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  parkingTextContainer: {
    flex: 1,
  },
  parkingTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  parkingName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A237E',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  parkingMetaRow: {
    marginBottom: 6,
  },
  parkingLocation: {
    fontSize: 12,
    color: '#616161',
  },
  parkingNumbersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  parkingStatus: {
    fontSize: 13,
    color: '#424242',
  },
  parkingSlotHighlight: {
    fontWeight: '700',
    fontSize: 14,
  },
  parkingPercentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  parkingStatusBar: {
    height: 6,
    backgroundColor: '#ECEFF1',
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 10,
  },
  parkingStatusFill: {
    height: '100%',
    borderRadius: 3,
  },
  promotionList: {
    paddingRight: 16,
  },
  promotionCard: {
    width: width * 0.7,
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  promotionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  promotionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 8,
  },
  promotionDesc: {
    fontSize: 14,
    color: '#424242',
    lineHeight: 20,
  },
  walletCardContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  walletTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginLeft: 8,
  },
  balanceContainer: {
    marginBottom: 16,
  },
  balanceLabel: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    alignItems: 'center',
    width: '30%',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#424242',
    textAlign: 'center',
  },
});

export default HomePage;