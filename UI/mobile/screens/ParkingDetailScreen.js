import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
} from 'react-native';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const ParkingDetailScreen = ({ navigation, route }) => {
  const { parkingArea } = route.params;
  const [isRegistering, setIsRegistering] = useState(false);

  const handleRegisterParking = () => {
    setIsRegistering(true);
    setTimeout(() => {
      setIsRegistering(false);
      navigation.navigate('PaymentSuccess', { 
        title: 'Đăng ký thành công',
        message: `Bạn đã đăng ký gửi xe tại ${parkingArea.name} thành công.`,
        buttonText: 'Xem lịch sử gửi xe',
        nextScreen: 'ParkingHistory'
      });
    }, 1500);
  };

  const availabilityPercent = Math.round((parkingArea.available / parkingArea.total) * 100);
  const getAvailabilityColor = () => {
    if (parkingArea.available < 15) return '#F44336';
    if (parkingArea.available < 30) return '#FF9800';
    return '#4CAF50';
  };

  const getAvailabilityStatus = () => {
    if (parkingArea.available < 15) return { text: 'Gần đầy', icon: 'warning' };
    if (parkingArea.available < 30) return { text: 'Còn ít', icon: 'info' };
    return { text: 'Còn nhiều', icon: 'check-circle' };
  };

  const InfoItem = ({ icon, text, iconColor = '#1565C0' }) => (
    <View style={styles.infoItem}>
      <View style={[styles.infoIconContainer, { backgroundColor: `${iconColor}15` }]}>
        <MaterialIcons name={icon} size={20} color={iconColor} />
      </View>
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );

  const RuleItem = ({ text }) => (
    <View style={styles.ruleItem}>
      <View style={styles.ruleIconContainer}>
        <MaterialIcons name="check" size={16} color="#4CAF50" />
      </View>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );

  const status = getAvailabilityStatus();
  const availabilityColor = getAvailabilityColor();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết bãi đỗ xe</Text>
        <TouchableOpacity>
          <Ionicons name="share-outline" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Parking Info Card */}
        <View style={styles.parkingCard}>
          <View style={styles.parkingHeader}>
            <View style={styles.parkingIconWrapper}>
              <FontAwesome5 name="parking" size={32} color="#1565C0" />
            </View>
            <View style={styles.parkingInfo}>
              <Text style={styles.parkingName}>{parkingArea.name}</Text>
              <Text style={styles.parkingLocation}>{parkingArea.description || 'Khu vực'}</Text>
            </View>
          </View>

          {/* Availability Status */}
          <View style={styles.availabilityCard}>
            <View style={styles.availabilityHeader}>
              <View style={styles.availabilityLeft}>
                <MaterialIcons name={status.icon} size={20} color={availabilityColor} />
                <Text style={[styles.availabilityStatus, { color: availabilityColor }]}>
                  {status.text}
                </Text>
              </View>
              <Text style={styles.availabilityPercent}>{availabilityPercent}%</Text>
            </View>

            <View style={styles.availabilityNumbers}>
              <View style={styles.numberBox}>
                <Text style={styles.numberValue}>{parkingArea.available}</Text>
                <Text style={styles.numberLabel}>Còn trống</Text>
              </View>
              <View style={styles.numberDivider} />
              <View style={styles.numberBox}>
                <Text style={styles.numberValue}>{parkingArea.total}</Text>
                <Text style={styles.numberLabel}>Tổng số</Text>
              </View>
            </View>

            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${availabilityPercent}%`,
                    backgroundColor: availabilityColor
                  }
                ]}
              />
            </View>
          </View>
        </View>

        {/* Information Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="info-outline" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Thông tin chi tiết</Text>
          </View>

          <InfoItem icon="location-on" text={`Khu vực: ${parkingArea.description || '...'}`} />
          <InfoItem icon="access-time" text={`Giờ mở cửa: ${parkingArea.openTime || '06:00'} - ${parkingArea.closeTime || '22:00'}`} iconColor="#FF9800" />
          <InfoItem icon="two-wheeler" text="Loại xe: Xe máy, Xe đạp" iconColor="#4CAF50" />
          <InfoItem icon="payments" text="Phí gửi xe: 4.000đ / lượt" iconColor="#9C27B0" />
        </View>

        {/* Features Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="stars" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Tiện ích</Text>
          </View>

          <View style={styles.featuresGrid}>
            <View style={styles.featureBox}>
              <MaterialIcons name="security" size={28} color="#4CAF50" />
              <Text style={styles.featureText}>Camera 24/7</Text>
            </View>
            <View style={styles.featureBox}>
              <MaterialIcons name="wb-sunny" size={28} color="#FF9800" />
              <Text style={styles.featureText}>Mái che</Text>
            </View>
            <View style={styles.featureBox}>
              <MaterialIcons name="local-fire-department" size={28} color="#F44336" />
              <Text style={styles.featureText}>PCCC</Text>
            </View>
            <View style={styles.featureBox}>
              <MaterialIcons name="support-agent" size={28} color="#1565C0" />
              <Text style={styles.featureText}>Bảo vệ</Text>
            </View>
          </View>
        </View>

        {/* Rules Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="rule" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Quy định gửi xe</Text>
          </View>

          <RuleItem text="Xuất trình thẻ sinh viên khi gửi và lấy xe" />
          <RuleItem text="Giữ phiếu gửi xe cẩn thận, không làm mất" />
          <RuleItem text="Không để tài sản có giá trị trên xe" />
          <RuleItem text="Tuân thủ hướng dẫn của nhân viên bãi xe" />
        </View>

        {/* Contact Section */}
        <View style={styles.contactCard}>
          <MaterialIcons name="headset-mic" size={24} color="#1565C0" />
          <View style={styles.contactContent}>
            <Text style={styles.contactTitle}>Cần hỗ trợ?</Text>
            <Text style={styles.contactText}>Liên hệ bảo vệ: 1900 1234</Text>
          </View>
        </View>
      </ScrollView>

      {/* Register Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.registerButton, isRegistering && styles.registeringButton]}
          onPress={handleRegisterParking}
          disabled={isRegistering}
          activeOpacity={0.8}
        >
          <MaterialIcons 
            name={isRegistering ? "hourglass-empty" : "directions-car"} 
            size={22} 
            color="white" 
          />
          <Text style={styles.registerButtonText}>
            {isRegistering ? 'Đang đăng ký...' : 'Đăng Ký Gửi Xe'}
          </Text>
        </TouchableOpacity>
      </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  parkingCard: {
    backgroundColor: 'white',
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  parkingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  parkingIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  parkingInfo: {
    flex: 1,
  },
  parkingName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 4,
  },
  parkingLocation: {
    fontSize: 14,
    color: '#78909C',
  },
  availabilityCard: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
  },
  availabilityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  availabilityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  availabilityStatus: {
    fontSize: 15,
    fontWeight: '600',
  },
  availabilityPercent: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
  },
  availabilityNumbers: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  numberBox: {
    flex: 1,
    alignItems: 'center',
  },
  numberValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1565C0',
  },
  numberLabel: {
    fontSize: 13,
    color: '#78909C',
    marginTop: 4,
  },
  numberDivider: {
    width: 1,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  section: {
    backgroundColor: 'white',
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#546E7A',
    fontWeight: '500',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featureBox: {
    width: '47%',
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  featureText: {
    fontSize: 13,
    color: '#546E7A',
    marginTop: 8,
    fontWeight: '600',
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  ruleIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ruleText: {
    flex: 1,
    fontSize: 14,
    color: '#546E7A',
    lineHeight: 20,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  contactContent: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  contactText: {
    fontSize: 13,
    color: '#1565C0',
    fontWeight: '500',
  },
  footer: {
    backgroundColor: 'white',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  registerButton: {
    backgroundColor: '#1565C0',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 4,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  registeringButton: {
    backgroundColor: '#90CAF9',
  },
  registerButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default ParkingDetailScreen;