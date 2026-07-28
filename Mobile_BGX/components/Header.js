import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Platform } from 'react-native';
import { Ionicons, FontAwesome5, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSelector } from 'react-redux';

const Header = ({ 
  studentInfo = {}, 
  onRegisterParking, 
  onNotificationPress,
  onLocationPress,
  navigation,
  currentParkingInfo = null // Thông tin xe đang gửi
}) => {
  const name = studentInfo?.name || 'Người dùng';
  const id = studentInfo?.userCode || '';
  const role = studentInfo?.role || '';

  // Lấy số thông báo chưa đọc từ Redux
  const unreadNotificationCount = useSelector(state => state.user.unreadNotificationCount || 0);
  const hasUnread = unreadNotificationCount > 0;

  const dateOfBirth = studentInfo?.dateOfBirth;

  // Kiểm tra xem hôm nay có phải ngày sinh nhật của người dùng không
  const checkIsBirthday = (dob) => {
    if (!dob) return false;
    const today = new Date();
    const todayMonth = today.getMonth(); // 0 - 11
    const todayDay = today.getDate(); // 1 - 31

    // Kiểm tra định dạng Date object hoặc ISO String
    const parsedDate = new Date(dob);
    if (!isNaN(parsedDate.getTime())) {
      if (parsedDate.getUTCMonth() === todayMonth && parsedDate.getUTCDate() === todayDay) {
        return true;
      }
      if (parsedDate.getMonth() === todayMonth && parsedDate.getDate() === todayDay) {
        return true;
      }
    }

    // Kiểm tra chuỗi định dạng DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD
    if (typeof dob === 'string') {
      const parts = dob.trim().split(/[\/\-\s]/);
      if (parts.length >= 2) {
        let day, month;
        if (parts[0].length === 4) {
          // YYYY-MM-DD
          month = parseInt(parts[1], 10) - 1;
          day = parseInt(parts[2], 10);
        } else {
          // DD-MM-YYYY hoặc DD/MM/YYYY
          day = parseInt(parts[0], 10);
          month = parseInt(parts[1], 10) - 1;
        }
        if (day === todayDay && month === todayMonth) {
          return true;
        }
      }
    }

    return false;
  };

  const isBirthday = checkIsBirthday(dateOfBirth);

  // Lời chào & Icon 2D theo thời gian trong ngày
  const getGreetingData = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return {
        text: 'Chào buổi sáng',
        icon: <Ionicons name="sunny-outline" size={15} color="#FFD54F" style={{ marginLeft: 5 }} />
      };
    }
    if (hour >= 12 && hour < 18) {
      return {
        text: 'Chào buổi chiều',
        icon: <Ionicons name="sunny" size={15} color="#FFD54F" style={{ marginLeft: 5 }} />
      };
    }
    return {
      text: 'Chào buổi tối',
      icon: <Ionicons name="moon-outline" size={15} color="#E0E0E0" style={{ marginLeft: 5 }} />
    };
  };

  const greetingData = getGreetingData();

  const handleNotificationPress = () => {
    if (onNotificationPress) {
      onNotificationPress();
    } else if (navigation) {
      navigation.navigate('Notifications');
    }
  };

  // Kiểm tra có xe đang gửi không
  const isParking = currentParkingInfo !== null;

  return (
    <LinearGradient
      colors={['#0B3C7B', '#1565C0', '#1976D2']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.headerContainer}
    >
      {/* Họa tiết vòng tròn viền mờ tạo chiều sâu */}
      <View style={styles.bgCircle1} />
      <View style={styles.bgCircle2} />

      {/* Top Bar: Logo trường + Thương hiệu app + Nút thông báo */}
      <View style={styles.topBar}>
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge}>
            <Image
              source={require('../assets/favicon.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <View style={styles.brandTextContainer}>
            <View style={styles.brandTitleRow}>
              <Text style={styles.brandTitle}>IUH PARKING</Text>
              <View style={styles.liveTag}>
                <Text style={styles.liveTagText}>BGX</Text>
              </View>
            </View>
            <Text style={styles.brandSubtitle}>Hệ Thống Bãi Đỗ Xe Thông Minh</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.notificationButton}
          onPress={handleNotificationPress}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
          {hasUnread && (
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Thông tin người dùng & Lời chào */}
      <View style={styles.userSection}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.statusDot} />
        </View>

        <View style={styles.userTextContainer}>
          <View style={styles.greetingRow}>
            <Text style={styles.greeting}>{greetingData.text}</Text>
            {greetingData.icon}
          </View>

          <View style={styles.userNameRow}>
            <Text style={styles.userName} numberOfLines={1}>{name}</Text>
            {isBirthday && (
              <FontAwesome5 name="birthday-cake" size={15} color="#FFD700" style={{ marginLeft: 6 }} />
            )}
          </View>

          {(id || role) && (
            <View style={styles.userBadge}>
              <MaterialIcons name="badge" size={12} color="#E3F2FD" style={{ marginRight: 4 }} />
              <Text style={styles.userBadgeText}>
                {id}{role ? ` • ${role}` : ''}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Thẻ trạng thái xe (Đang gửi / Chưa gửi) */}
      <TouchableOpacity
        style={[
          styles.parkingCard,
          isParking ? styles.parkingCardActive : styles.parkingCardInactive
        ]}
        onPress={onRegisterParking}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeaderRow}>
          <View style={[
            styles.statusBadge,
            isParking ? styles.statusBadgeActive : styles.statusBadgeInactive
          ]}>
            <View style={[
              styles.statusPulseDot,
              { backgroundColor: isParking ? '#00E676' : '#FFD54F' }
            ]} />
            <Text style={[
              styles.statusBadgeText,
              { color: isParking ? '#00E676' : '#FFF8E1' }
            ]}>
              {isParking ? 'ĐANG GỬI XE' : 'CHƯA GỬI XE'}
            </Text>
          </View>

          <View style={styles.actionArrowContainer}>
            <Text style={styles.actionArrowText}>
              {isParking ? 'Chi tiết' : 'Lịch sử'}
            </Text>
            <MaterialIcons name="chevron-right" size={18} color="rgba(255, 255, 255, 0.9)" />
          </View>
        </View>

        <View style={styles.cardMainContent}>
          <View style={[
            styles.parkingIconWrapper,
            isParking ? styles.iconWrapperActive : styles.iconWrapperInactive
          ]}>
            <FontAwesome5 
              name={isParking ? (currentParkingInfo?.vehicleType === 'Car' ? 'car' : 'motorcycle') : 'parking'} 
              size={22} 
              color="#FFFFFF"
            />
          </View>

          <View style={styles.parkingDetails}>
            {isParking && currentParkingInfo ? (
              <>
                <View style={styles.licensePlateContainer}>
                  <MaterialIcons 
                    name={currentParkingInfo.vehicleType === 'Car' ? 'directions-car' : 'two-wheeler'} 
                    size={14} 
                    color="#FFFFFF" 
                  />
                  <Text style={styles.licensePlateText}>{currentParkingInfo.vehiclePlate}</Text>
                </View>

                <View style={styles.infoRow}>
                  <MaterialIcons name="place" size={13} color="#BBDEFB" />
                  <Text style={styles.infoText} numberOfLines={1}>
                    {currentParkingInfo.stationId} • {currentParkingInfo.parkingLot}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons name="time-outline" size={13} color="#BBDEFB" />
                  <Text style={styles.infoText}>
                    Vào lúc: {currentParkingInfo.checkInTime}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.emptyParkingContainer}>
                <Text style={styles.emptyTitle}>Bạn chưa gửi xe nào</Text>
                <Text style={styles.emptySubtitle}>Chạm để xem lịch sử gửi xe & bãi đỗ</Text>
              </View>
            )}
          </View>
        </View>

        {/* Nút truy cập nhanh vị trí phương tiện */}
        <View style={styles.cardFooterRow}>
          <TouchableOpacity
            style={styles.locationChip}
            onPress={(e) => {
              e.stopPropagation();
              if (onLocationPress) {
                onLocationPress();
              } else if (navigation) {
                navigation.navigate('ParkingLocation');
              } else if (onRegisterParking) {
                onRegisterParking();
              }
            }}
            activeOpacity={0.8}
          >
            <View style={styles.locationChipLeft}>
              <MaterialIcons name="my-location" size={14} color="#0B3C7B" style={{ marginRight: 6 }} />
              <Text style={styles.locationChipText}>
                {isParking ? 'Truy cập nhanh vị trí phương tiện' : 'Xem vị trí bãi đỗ xe'}
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={16} color="#0B3C7B" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingTop: Platform.OS === 'ios' ? 50 : 44,
    paddingBottom: 20,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    position: 'relative',
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#0A3871',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  bgCircle1: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  bgCircle2: {
    position: 'absolute',
    bottom: -30,
    left: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 3,
    marginRight: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTextContainer: {
    justifyContent: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  liveTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 6,
  },
  liveTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF5252',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#1565C0',
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 14,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingTop: 4,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 22,
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#00E676',
    borderWidth: 2,
    borderColor: '#1565C0',
  },
  userTextContainer: {
    flex: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  greeting: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
    fontWeight: '500',
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 19,
    letterSpacing: 0.3,
  },
  userBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  userBadgeText: {
    color: '#E3F2FD',
    fontSize: 11,
    fontWeight: '600',
  },
  parkingCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.2,
  },
  parkingCardActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  parkingCardInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeActive: {
    backgroundColor: 'rgba(0, 230, 118, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(0, 230, 118, 0.4)',
  },
  statusBadgeInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  statusPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  actionArrowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionArrowText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    fontWeight: '600',
    marginRight: 2,
  },
  cardMainContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  parkingIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconWrapperActive: {
    backgroundColor: 'rgba(255, 152, 0, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 152, 0, 0.5)',
  },
  iconWrapperInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  parkingDetails: {
    flex: 1,
  },
  licensePlateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D47A1',
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  licensePlateText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 6,
    letterSpacing: 1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  infoText: {
    color: '#E3F2FD',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 5,
  },
  emptyParkingContainer: {
    justifyContent: 'center',
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  emptySubtitle: {
    color: '#BBDEFB',
    fontSize: 12,
    fontWeight: '400',
  },
  cardFooterRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  locationChipLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationChipText: {
    color: '#0B3C7B',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default Header;