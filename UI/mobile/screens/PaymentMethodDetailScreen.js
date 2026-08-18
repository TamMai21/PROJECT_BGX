import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  ScrollView
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const PaymentMethodDetailScreen = ({ route, navigation }) => {
  const { method } = route.params;
  const [isDefault, setIsDefault] = useState(method.id === 1);

  const handleRemove = () => {
    Alert.alert(
      'Xác nhận xóa',
      `Bạn có chắc muốn xóa phương thức thanh toán ${method.name}?`,
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Thành công', 'Đã xóa phương thức thanh toán', [
              {
                text: 'OK',
                onPress: () => navigation.goBack(),
              },
            ]);
          },
        },
      ]
    );
  };

  const handleSetDefault = () => {
    if (!isDefault) {
      setIsDefault(true);
      Alert.alert('Thành công', `Đã đặt ${method.name} làm phương thức thanh toán mặc định`);
    }
  };

  const DetailItem = ({ label, value, icon }) => (
    <View style={styles.detailItem}>
      <View style={styles.detailLeft}>
        <View style={styles.detailIconContainer}>
          <MaterialIcons name={icon} size={18} color="#1565C0" />
        </View>
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );

  const ActionButton = ({ icon, text, onPress, color = '#1565C0', disabled = false }) => (
    <TouchableOpacity
      style={styles.actionButton}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={[styles.actionIconContainer, { backgroundColor: `${color}15` }]}>
        <MaterialIcons name={icon} size={22} color={disabled ? '#BDBDBD' : color} />
      </View>
      <Text style={[styles.actionText, { color: disabled ? '#BDBDBD' : color }]}>
        {text}
      </Text>
      <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết phương thức</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Method Card */}
        <View style={styles.methodCard}>
          <View style={styles.methodIconWrapper}>
            <View style={[styles.methodIcon, { backgroundColor: method.color }]}>
              <MaterialIcons name={method.icon} size={36} color="white" />
            </View>
            {isDefault && (
              <View style={styles.starBadge}>
                <MaterialIcons name="star" size={16} color="#FF9800" />
              </View>
            )}
          </View>
          
          <Text style={styles.methodName}>{method.name}</Text>
          <Text style={styles.methodNumber}>{method.number}</Text>
          
          {isDefault && (
            <View style={styles.defaultBadge}>
              <MaterialIcons name="verified" size={14} color="#4CAF50" />
              <Text style={styles.defaultBadgeText}>Phương thức mặc định</Text>
            </View>
          )}

          <View style={styles.methodType}>
            <Text style={styles.methodTypeText}>
              {method.type === 'bank' ? 'Tài khoản ngân hàng' : 'Ví điện tử'}
            </Text>
          </View>
        </View>

        {/* Details Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="info-outline" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Thông tin chi tiết</Text>
          </View>

          <DetailItem
            icon="account-balance"
            label="Tên ngân hàng"
            value={method.name}
          />
          <View style={styles.divider} />
          
          <DetailItem
            icon="credit-card"
            label="Số tài khoản"
            value={method.number}
          />
          <View style={styles.divider} />
          
          <DetailItem
            icon="person"
            label="Chủ tài khoản"
            value="Nguyễn Văn A"
          />
          <View style={styles.divider} />
          
          <DetailItem
            icon="event"
            label="Ngày thêm"
            value="01/01/2025"
          />
        </View>

        {/* Actions Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="settings" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Tùy chọn</Text>
          </View>

          <ActionButton
            icon="star"
            text="Đặt làm mặc định"
            onPress={handleSetDefault}
            color="#FF9800"
            disabled={isDefault}
          />
          <View style={styles.divider} />

          <ActionButton
            icon="edit"
            text="Chỉnh sửa thông tin"
            onPress={() => navigation.navigate('EditPaymentMethod', { method })}
            color="#1565C0"
          />
          <View style={styles.divider} />

          <ActionButton
            icon="delete-outline"
            text="Xóa phương thức"
            onPress={handleRemove}
            color="#F44336"
          />
        </View>

        {/* Security Card */}
        <View style={styles.securityCard}>
          <View style={styles.securityIconContainer}>
            <MaterialIcons name="verified-user" size={28} color="#4CAF50" />
          </View>
          <View style={styles.securityContent}>
            <Text style={styles.securityTitle}>Bảo mật & An toàn</Text>
            <Text style={styles.securityText}>
              Thông tin thanh toán được mã hóa và bảo vệ theo tiêu chuẩn PCI DSS
            </Text>
          </View>
        </View>

        {/* Usage Stats */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Thống kê sử dụng</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <MaterialIcons name="payment" size={24} color="#1565C0" />
              <Text style={styles.statValue}>12</Text>
              <Text style={styles.statLabel}>Giao dịch</Text>
            </View>
            <View style={styles.statBox}>
              <MaterialIcons name="schedule" size={24} color="#FF9800" />
              <Text style={styles.statValue}>Hôm qua</Text>
              <Text style={styles.statLabel}>Lần cuối</Text>
            </View>
          </View>
        </View>
      </ScrollView>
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
  methodCard: {
    backgroundColor: 'white',
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  methodIconWrapper: {
    position: 'relative',
    marginBottom: 20,
  },
  methodIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  starBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  methodName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 6,
  },
  methodNumber: {
    fontSize: 16,
    color: '#78909C',
    fontWeight: '500',
    marginBottom: 12,
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
    gap: 6,
  },
  defaultBadgeText: {
    color: '#4CAF50',
    fontWeight: '600',
    fontSize: 13,
  },
  methodType: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  methodTypeText: {
    fontSize: 12,
    color: '#78909C',
    fontWeight: '500',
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
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  detailIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#78909C',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
  },
  divider: {
    height: 1,
    backgroundColor: '#F5F5F5',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  securityCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 16,
    elevation: 2,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  securityIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  securityContent: {
    flex: 1,
  },
  securityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 4,
  },
  securityText: {
    fontSize: 13,
    color: '#78909C',
    lineHeight: 18,
  },
  statsCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#212121',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#78909C',
  },
});

export default PaymentMethodDetailScreen;