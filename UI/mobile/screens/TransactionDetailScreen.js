import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Share,
  Alert
} from 'react-native';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const TransactionDetailScreen = ({ route, navigation }) => {
  const transaction = route?.params?.transaction || {};

  // Format số tiền VNĐ
  const formatCurrency = (amount) => {
    if (amount === undefined || amount === null) return '0 đ';
    const num = Math.abs(Number(amount) || 0);
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
  };

  // Hiển thị biểu tượng cho danh mục giao dịch
  const getCategoryIcon = (category) => {
    switch (category) {
      case 'parking':
        return <FontAwesome5 name="motorcycle" size={24} color="white" />;
      case 'deposit':
      case 'topup':
        return <MaterialIcons name="account-balance-wallet" size={26} color="white" />;
      case 'refund':
        return <MaterialIcons name="replay" size={24} color="white" />;
      case 'package':
        return <MaterialIcons name="card-membership" size={26} color="white" />;
      case 'transfer_out':
        return <MaterialIcons name="arrow-upward" size={26} color="white" />;
      case 'transfer_in':
        return <MaterialIcons name="arrow-downward" size={26} color="white" />;
      default:
        return <MaterialIcons name="payment" size={24} color="white" />;
    }
  };

  // Hiển thị màu cho danh mục giao dịch
  const getCategoryColor = (category) => {
    switch (category) {
      case 'parking':
        return '#1565C0';
      case 'deposit':
      case 'topup':
      case 'transfer_in':
        return '#2E7D32';
      case 'transfer_out':
        return '#C62828';
      case 'refund':
        return '#F57C00';
      case 'package':
        return '#6A1B9A';
      default:
        return '#0288D1';
    }
  };

  // Hiển thị tên danh mục
  const getCategoryName = (category) => {
    switch (category) {
      case 'parking':
        return 'Phí đỗ xe';
      case 'deposit':
      case 'topup':
        return 'Nạp tiền ví';
      case 'transfer_in':
        return 'Nhận tiền chuyển khoản';
      case 'transfer_out':
        return 'Chuyển tiền ví';
      case 'refund':
        return 'Hoàn tiền';
      case 'package':
        return 'Gói xe tháng';
      default:
        return 'Giao dịch ví SmartPark';
    }
  };

  // Kênh thực hiện giao dịch
  const getChannelName = (category, title = '') => {
    const t = title.toLowerCase();
    if (t.includes('vnpay')) return 'Cổng thanh toán VNPAY';
    if (t.includes('vietqr')) return 'Chuyển khoản VietQR 24/7';
    if (t.includes('gói')) return 'Hệ thống kiểm soát vé tháng IUH';
    if (category === 'parking') return 'Cổng kiểm soát xe thông minh IUH';
    if (category === 'transfer_out' || category === 'transfer_in') return 'Ví điện tử SmartPark IUH';
    return 'Ví điện tử IUH Parking Pay';
  };

  // Chia sẻ thông tin giao dịch
  const handleShare = async () => {
    try {
      await Share.share({
        message: `Chi tiết giao dịch SmartPark: ${transaction.title || 'Giao dịch'} - ${formatCurrency(transaction.amount)} - ${transaction.date} ${transaction.time || ''}`,
      });
    } catch (error) {
      console.log(error.message);
    }
  };

  const handleSupport = () => {
    Alert.alert(
      'Hỗ trợ giao dịch',
      `Bạn cần hỗ trợ về giao dịch "${transaction.title || 'Giao dịch ví'}"?`,
      [
        { text: 'Đóng', style: 'cancel' },
        { 
          text: 'Tạo phiếu hỗ trợ', 
          onPress: () => {
            if (navigation && navigation.navigate) {
              navigation.navigate('SupportTickets');
            }
          }
        }
      ]
    );
  };

  const handleGoBack = () => {
    if (navigation && navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('TransactionHistory');
    }
  };

  const isIncome = transaction.type === 'income';
  const amountStr = formatCurrency(transaction.amount);
  const txCode = transaction.id ? `TRX${String(transaction.id).replace(/[^a-zA-Z0-9]/g, '').slice(-10).toUpperCase()}` : 'TRX2026110299';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={handleGoBack}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết giao dịch</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.container}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* Amount Section */}
          <View style={styles.amountSection}>
            <View style={[styles.iconContainer, { backgroundColor: getCategoryColor(transaction.category) }]}>
              {getCategoryIcon(transaction.category)}
            </View>
            <Text style={[styles.amountText, { color: isIncome ? '#2E7D32' : (Number(transaction.amount) === 0 ? '#455A64' : '#D32F2F') }]}>
              {isIncome ? '+' : '-'} {amountStr}
            </Text>
            
            <View style={[styles.statusContainer, {
              backgroundColor: transaction.status === 'completed' ? '#E8F5E9' :
                transaction.status === 'pending' ? '#FFF3E0' : '#FFEBEE'
            }]}>
              <View style={[styles.statusDot, {
                backgroundColor: transaction.status === 'completed' ? '#2E7D32' :
                  transaction.status === 'pending' ? '#F57C00' : '#D32F2F'
              }]} />
              <Text style={[styles.statusText, {
                color: transaction.status === 'completed' ? '#2E7D32' :
                  transaction.status === 'pending' ? '#F57C00' : '#D32F2F'
              }]}>
                {transaction.status === 'completed' ? 'Giao dịch thành công' :
                  transaction.status === 'pending' ? 'Đang xử lý' : 'Thất bại'}
              </Text>
            </View>
          </View>

          {/* Card Thông tin giao dịch */}
          <View style={styles.detailsCard}>
            <Text style={styles.detailsTitle}>THÔNG TIN CHI TIẾT</Text>
            
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Nội dung giao dịch</Text>
              <Text style={styles.detailValueBold}>{transaction.title || 'Giao dịch ví'}</Text>
            </View>
            
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Loại giao dịch</Text>
              <Text style={styles.detailValue}>{getCategoryName(transaction.category)}</Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Kênh thực hiện</Text>
              <Text style={styles.detailValue}>{getChannelName(transaction.category, transaction.title)}</Text>
            </View>
            
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Thời gian</Text>
              <Text style={styles.detailValue}>
                {transaction.time ? `${transaction.time} • ` : ''}{transaction.date || 'Hôm nay'}
              </Text>
            </View>
            
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Mã giao dịch</Text>
              <Text style={styles.detailValueCode}>{txCode}</Text>
            </View>

            <View style={[styles.detailItem, { borderBottomWidth: 0 }]}>
              <Text style={styles.detailLabel}>Phương thức xác thực</Text>
              <Text style={styles.detailValue}>Tự động / Smart Security</Text>
            </View>
          </View>

          {/* Thông tin hỗ trợ */}
          <TouchableOpacity style={styles.supportButton} onPress={handleSupport} activeOpacity={0.8}>
            <MaterialIcons name="headset-mic" size={22} color="#1565C0" />
            <View style={styles.supportTextGroup}>
              <Text style={styles.supportButtonText}>Khiếu nại / Cần hỗ trợ về giao dịch?</Text>
              <Text style={styles.supportSubText}>Gửi yêu cầu tới Ban Quản lý nếu số tiền bị trừ sai lệch</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color="#1565C0" />
          </TouchableOpacity>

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
    backgroundColor: '#F5F7FA',
  },
  header: {
    backgroundColor: '#1565C0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  headerBtn: {
    padding: 4,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  amountSection: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 6,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  amountText: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  detailsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 18,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  detailsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9E9E9E',
    letterSpacing: 0.5,
    marginBottom: 14,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detailLabel: {
    fontSize: 13.5,
    color: '#757575',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#212121',
    maxWidth: '65%',
    textAlign: 'right',
  },
  detailValueBold: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1565C0',
    maxWidth: '65%',
    textAlign: 'right',
  },
  detailValueCode: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#455A64',
    fontFamily: 'monospace',
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E3F2FD',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  supportTextGroup: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  supportButtonText: {
    color: '#1565C0',
    fontWeight: '700',
    fontSize: 13.5,
  },
  supportSubText: {
    color: '#757575',
    fontSize: 11.5,
    marginTop: 2,
  },
});

export default TransactionDetailScreen;