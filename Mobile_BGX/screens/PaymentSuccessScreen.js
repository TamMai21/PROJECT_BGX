import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { API_URL, NOTIFICATION_URL } from '@env';
import { fetchUserAccount, updateBalance } from '../redux/slice/userSlice';
import { SafeAreaView } from 'react-native-safe-area-context';

import AsyncStorage from '@react-native-async-storage/async-storage';

const PaymentSuccessScreen = ({ navigation, route }) => {
  const { amount, description, type, paymentMethod, date, packageId } = route.params || {};
  const user = useSelector(state => state.user);

  const userInfo = user.userData.userData || {
    userCode: '',
    name: '',
    phoneNumber: '',
    email: '',
    gender: true,
    dateOfBirth: '',
    address: '',
    role: '',
    balance: 0,
    ewalletId: ''
  };
  const dispatch = useDispatch();
  
  useEffect(() => {
    dispatch(updateBalance({ ewalletId: userInfo.ewalletId, amount: type === 'topup' ? amount : -amount }));

    if (packageId || type === 'membership') {
      const targetPackageId = packageId || 'student-basic';
      const targetPkgName = route.params?.packageName || description || 'Gói đỗ xe';
      AsyncStorage.setItem('@user_active_membership', targetPackageId)
        .then(() => console.log('✅ Active membership package saved:', targetPackageId))
        .catch(err => console.log('❌ Error saving active membership:', err));

      if (userInfo.userCode) {
        const apiBaseUrl = API_URL || 'http://192.168.1.79:1014';
        axios.post(`${apiBaseUrl}/api/user/package/register`, {
          userCode: userInfo.userCode,
          packageId: targetPackageId,
          packageName: targetPkgName,
          durationDays: 30
        })
        .then(() => console.log('✅ Mobile package saved to Mongo DB'))
        .catch(err => console.log('❌ Mobile error saving package DB:', err?.message));
      }
    }

    if (userInfo.userCode && type !== 'topup') {
      const notificationBaseUrl = NOTIFICATION_URL ||
        (API_URL ? API_URL.replace(':1014', ':3001') : 'http://192.168.1.79:3001');
      const NOTIFY_API = `${notificationBaseUrl}/api/notifications`;
      const formattedAmount = amount ? amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ' : '0đ';
      const isMembership = type === 'membership' || packageId;
      const pkgTitleName = route.params?.packageName || description || 'Gói đỗ xe';

      const notiData = {
        userId: userInfo.userCode,
        title: type === 'topup' 
          ? "Nạp tiền ví thành công" 
          : isMembership 
          ? "Kích hoạt gói thành viên thành công" 
          : "Giao dịch ví thành công",
        message: type === 'topup'
          ? `Bạn vừa nạp thành công ${formattedAmount} vào ví IUH Parking Pay qua VNPAY Gateway.`
          : isMembership
          ? `Chúc mừng bạn đã đăng ký thành công ${pkgTitleName} trị giá ${formattedAmount}. Gói dịch vụ đỗ xe của bạn đã có hiệu lực!`
          : `Giao dịch ${formattedAmount} đã hoàn tất thành công.`,
        type: type === 'topup' ? "deposit" : isMembership ? "membership" : "wallet"
      };

      axios.post(NOTIFY_API, notiData)
        .then(() => console.log('✅ Registration notification sent successfully'))
        .catch(err => console.log('❌ Error sending registration notification:', err?.message));

      if (isMembership) {
        // Gửi thêm thông báo nhắc nhở gia hạn/sắp hết hạn
        const reminderNotiData = {
          userId: userInfo.userCode,
          title: "⏰ Nhắc nhở gói thành viên sắp hết hạn",
          message: `Gói đỗ xe ${pkgTitleName} của bạn sắp hết hạn trong vài ngày tới. Vui lòng gia hạn để không bị gián đoạn quyền lợi đỗ xe ưu tiên!`,
          type: "reminder"
        };
        axios.post(NOTIFY_API, reminderNotiData)
          .then(() => console.log('✅ Expiry reminder notification sent'))
          .catch(err => console.log('❌ Error sending reminder notification:', err?.message));
      }
    }
  }, [dispatch, userInfo.userCode]);

  const formatCurrency = (value) => {
    if (!value) return '0đ';
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTransactionInfo = () => {
    switch (type) {
      case 'topup':
        return {
          title: 'Nạp tiền thành công',
          subtitle: 'Số dư đã được cập nhật',
          icon: 'add-circle',
          color: '#4CAF50',
          bg: '#E8F5E9'
        };
      case 'withdraw':
        return {
          title: 'Rút tiền thành công',
          subtitle: 'Tiền sẽ chuyển về tài khoản trong 24h',
          icon: 'remove-circle',
          color: '#FF9800',
          bg: '#FFF3E0'
        };
      case 'membership':
        return {
          title: 'Đăng ký thành công',
          subtitle: 'Gói thành viên đã được kích hoạt',
          icon: 'card-membership',
          color: '#9C27B0',
          bg: '#F3E5F5'
        };
      case 'promotion':
        return {
          title: 'Áp dụng thành công',
          subtitle: 'Khuyến mãi đã được sử dụng',
          icon: 'local-offer',
          color: '#E91E63',
          bg: '#FCE4EC'
        };
      default:
        return {
          title: 'Thanh toán thành công',
          subtitle: 'Giao dịch đã được xử lý',
          icon: 'check-circle',
          color: '#4CAF50',
          bg: '#E8F5E9'
        };
    }
  };

  const transactionInfo = getTransactionInfo();
  const transactionId = Math.random().toString(36).substring(2, 10).toUpperCase();

  const DetailRow = ({ icon, label, value }) => (
    <View style={styles.detailRow}>
      <View style={styles.detailLeft}>
        <View style={styles.detailIconContainer}>
          <MaterialIcons name={icon} size={18} color="#1565C0" />
        </View>
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Main')}>
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết giao dịch</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Success Card */}
        <View style={styles.successCard}>
          <View style={[styles.successIconContainer, { backgroundColor: transactionInfo.bg }]}>
            <View style={styles.successIconInner}>
              <MaterialIcons name={transactionInfo.icon} size={64} color={transactionInfo.color} />
            </View>
          </View>
          <Text style={styles.successTitle}>{transactionInfo.title}</Text>
          <Text style={styles.successSubtitle}>{transactionInfo.subtitle}</Text>
          <View style={styles.amountContainer}>
            <Text style={styles.amountLabel}>Số tiền</Text>
            <Text style={[styles.successAmount, { color: transactionInfo.color }]}>
              {formatCurrency(amount)}
            </Text>
          </View>
        </View>

        {/* Transaction Details */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="receipt-long" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Thông tin giao dịch</Text>
          </View>

          <DetailRow icon="description" label="Mô tả" value={description} />
          <View style={styles.divider} />
          
          <DetailRow icon="payment" label="Phương thức" value={paymentMethod} />
          <View style={styles.divider} />
          
          <DetailRow icon="schedule" label="Thời gian" value={formatDate(date)} />
          <View style={styles.divider} />
          
          <DetailRow icon="tag" label="Mã GD" value={transactionId} />
        </View>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <MaterialIcons name="verified" size={24} color="#4CAF50" />
          <View style={styles.statusContent}>
            <Text style={styles.statusTitle}>Giao dịch đã hoàn tất</Text>
            <Text style={styles.statusText}>
              Bạn có thể xem chi tiết trong lịch sử giao dịch
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsCard}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('TransactionHistory')}
          >
            <View style={styles.actionIconContainer}>
              <MaterialIcons name="history" size={20} color="#1565C0" />
            </View>
            <Text style={styles.actionText}>Xem lịch sử</Text>
            <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('Main')}
          >
            <View style={styles.actionIconContainer}>
              <MaterialIcons name="home" size={20} color="#1565C0" />
            </View>
            <Text style={styles.actionText}>Về trang chủ</Text>
            <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.doneButton}
          onPress={() => {
            if (type === 'membership' || packageId) {
              navigation.navigate('Membership', { activePackageId: packageId || 'student-basic' });
            } else {
              navigation.navigate('Main');
            }
          }}
          activeOpacity={0.8}
        >
          <MaterialIcons name="check" size={22} color="white" />
          <Text style={styles.doneButtonText}>Hoàn Tất</Text>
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
  successCard: {
    backgroundColor: 'white',
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  successIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successIconInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 14,
    color: '#78909C',
    marginBottom: 24,
    textAlign: 'center',
  },
  amountContainer: {
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 13,
    color: '#78909C',
    marginBottom: 4,
  },
  successAmount: {
    fontSize: 36,
    fontWeight: '700',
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
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    maxWidth: '50%',
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: '#F5F5F5',
  },
  statusCard: {
    flexDirection: 'row',
    backgroundColor: '#E8F5E9',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 12,
  },
  statusContent: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 2,
  },
  statusText: {
    fontSize: 13,
    color: '#558B2F',
  },
  actionsCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#212121',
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
  doneButton: {
    backgroundColor: '#1565C0',
    borderRadius: 12,
    paddingVertical: 14,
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
  doneButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default PaymentSuccessScreen;
