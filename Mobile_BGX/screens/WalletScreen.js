import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  FlatList,
  Dimensions,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import {
  MaterialIcons,
  Ionicons,
  FontAwesome5,
} from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchUserAccount } from '../redux/slice/userSlice';
import { getTransactionHistory } from '../services/userServices';

const { width } = Dimensions.get('window');

const WalletScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const user = useSelector(state => state.user);

  // Lấy dữ liệu người dùng thực tế từ Redux
  const userInfo = user?.userData?.userData || user?.userData?.account || user?.userData || {};
  const currentBalance = userInfo.balance !== undefined ? userInfo.balance : 0;
  const ewalletId = userInfo.ewalletId || userInfo._id;

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showBalance, setShowBalance] = useState(true);

  // Fetch dữ liệu số dư & lịch sử giao dịch thực từ Server
  const loadData = useCallback(async () => {
    try {
      setRefreshing(true);
      // 1. Cập nhật số dư mới nhất từ server
      await dispatch(fetchUserAccount()).unwrap();

      // 2. Lấy danh sách giao dịch thực tế
      const targetId = ewalletId || userInfo.userCode;
      if (targetId) {
        const res = await getTransactionHistory(targetId);
        const rawList = res?.DT?.detailTransaction || res?.DT?.[0]?.detailTransaction || (Array.isArray(res?.DT) ? res.DT : []);
        if (rawList && rawList.length > 0) {
          const mapped = rawList.map((tx, idx) => {
            const dateObj = new Date(tx.date);
            const apiType = (tx.type || '').toLowerCase();
            const descStr = (tx.description || '').toLowerCase();

            const isParking =
              apiType === 'parking' ||
              apiType === 'deduct' ||
              apiType === 'fee' ||
              descStr.includes('deducted') ||
              descStr.includes('parking') ||
              descStr.includes('gửi xe') ||
              descStr.includes('giữ xe');

            const isTransferSend =
              apiType === 'send' ||
              (apiType === 'transfer' && !descStr.includes('nhận')) ||
              (descStr.includes('chuyển tiền') && !descStr.includes('nhận'));

            const isReceive =
              apiType === 'receive' || descStr.includes('nhận tiền');

            let uiType = 'income';
            let category = 'deposit';
            let title = tx.description || 'Nạp tiền vào ví qua VNPAY Gateway';

            if (isParking) {
              uiType = 'expense';
              category = 'parking';
              if (descStr.includes('deducted for parking fee')) {
                title = 'Thanh toán phí gửi xe bãi xe IUH';
              }
            } else if (isTransferSend) {
              uiType = 'expense';
              category = 'transfer';
              if (descStr === 'chuyển tiền') {
                title = 'Chuyển tiền nội bộ tài khoản';
              }
            } else if (isReceive) {
              uiType = 'income';
              category = 'transfer';
              if (descStr === 'chuyển tiền') {
                title = 'Nhận tiền chuyển khoản nội bộ';
              }
            } else {
              uiType = 'income';
              category = 'deposit';
            }

            const dateStr = !isNaN(dateObj.getTime())
              ? dateObj.toLocaleDateString('vi-VN')
              : String(tx.date || '');
            const timeStr = !isNaN(dateObj.getTime())
              ? dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
              : '';

            return {
              id: tx._id || idx,
              type: uiType,
              title: title,
              amount: tx.amount || 0,
              date: dateStr,
              time: timeStr,
              status: 'completed',
              category: category,
              rawDate: dateObj.getTime() || 0
            };
          });

          // Sắp xếp mới nhất lên đầu
          mapped.sort((a, b) => b.rawDate - a.rawDate);
          setTransactions(mapped);
        }
      }
    } catch (error) {
      console.log('Error loading wallet data:', error);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [dispatch, ewalletId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const depositChannels = [
    {
      id: 'vnpay',
      name: 'Cổng VNPAY',
      subtext: 'ATM / QR / Visa',
      icon: 'payment',
      gradient: ['#005baa', '#0091ff']
    },
    {
      id: 'vietqr',
      name: 'VietQR 24/7',
      subtext: 'Chuyển khoản nhanh',
      icon: 'qr-code-scanner',
      gradient: ['#1565C0', '#1e40af']
    },
    {
      id: 'momo',
      name: 'Ví MoMo',
      subtext: 'Nạp nhanh tự động',
      icon: 'account-balance-wallet',
      gradient: ['#a21caf', '#c026d3']
    }
  ];

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'parking':
        return <FontAwesome5 name="motorcycle" size={18} color="white" />;
      case 'deposit':
        return <MaterialIcons name="add" size={18} color="white" />;
      case 'refund':
        return <MaterialIcons name="replay" size={18} color="white" />;
      case 'package':
        return <MaterialIcons name="local-offer" size={18} color="white" />;
      case 'transfer':
        return <MaterialIcons name="swap-horiz" size={18} color="white" />;
      default:
        return <MaterialIcons name="payment" size={18} color="white" />;
    }
  };

  const getCategoryGradient = (category) => {
    switch (category) {
      case 'parking':
        return ['#667eea', '#764ba2'];
      case 'deposit':
        return ['#56ab2f', '#a8e063'];
      case 'refund':
        return ['#f093fb', '#f5576c'];
      case 'package':
        return ['#fa709a', '#fee140'];
      case 'transfer':
        return ['#4facfe', '#00f2fe'];
      default:
        return ['#667eea', '#764ba2'];
    }
  };

  const formatCurrency = (amount) => {
    if (amount === undefined || amount === null) return '0 đ';
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
  };

  const renderHeader = () => (
    <LinearGradient
      colors={['#0f172a', '#1e3a8a', '#2563eb']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.header}
    >
      <View style={styles.headerContent}>
        <View style={styles.headerLeftGroup}>
          <View style={styles.headerBadge}>
            <MaterialIcons name="account-balance-wallet" size={24} color="#93c5fd" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Ví IUH Parking Pay</Text>
            <Text style={styles.headerSubtitle}>Thanh toán đỗ xe thông minh 24/7</Text>
          </View>
        </View>
        <TouchableOpacity 
          style={styles.settingsBtn}
          onPress={() => navigation.navigate('WalletSettings')}
        >
          <Ionicons name="settings-outline" size={22} color="white" />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );

  const renderBalanceCard = () => (
    <View style={styles.balanceCardContainer}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.balanceHeader}>
          <View>
            <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
            <Text style={styles.balanceAmount}>
              {showBalance ? formatCurrency(currentBalance) : '•••••••• đ'}
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.eyeButton}
            onPress={() => setShowBalance(!showBalance)}
          >
            <Ionicons name={showBalance ? "eye-outline" : "eye-off-outline"} size={24} color="white" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.actionsContainer}>
          {[
            { icon: 'add-circle', label: 'Nạp tiền', gradient: ['#56ab2f', '#a8e063'], onPress: () => navigation.navigate('TopUp') },
            { icon: 'remove-circle', label: 'Rút tiền', gradient: ['#f093fb', '#f5576c'], onPress: () => navigation.navigate('Withdraw') },
            { icon: 'swap-horiz', label: 'Chuyển', gradient: ['#4facfe', '#00f2fe'], onPress: () => navigation.navigate('Transfer') },
            { icon: 'qr-code', label: 'QR Pay', gradient: ['#fa709a', '#fee140'], onPress: () => navigation.navigate('Payment') }
          ].map((action, index) => (
            <TouchableOpacity key={index} style={styles.actionButton} onPress={action.onPress}>
              <LinearGradient
                colors={action.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionIcon}
              >
                <MaterialIcons name={action.icon} size={24} color="white" />
              </LinearGradient>
              <Text style={styles.actionText}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </LinearGradient>
    </View>
  );

  const renderPaymentMethods = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Cổng nạp tiền ví hỗ trợ</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TopUp')}>
          <View style={styles.addButton}>
            <MaterialIcons name="add-circle-outline" size={18} color="#1565C0" />
            <Text style={styles.addButtonText}>Nạp tiền ngay</Text>
          </View>
        </TouchableOpacity>
      </View>
      <FlatList
        horizontal
        data={depositChannels}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.paymentMethodsContainer}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.paymentMethodCard}
            onPress={() => navigation.navigate('TopUp')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={item.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.paymentMethodGradient}
            >
              <View style={styles.paymentMethodHeader}>
                <MaterialIcons name={item.icon} size={26} color="white" />
                <MaterialIcons name="arrow-forward-ios" size={14} color="rgba(255,255,255,0.8)" />
              </View>
              <View style={styles.paymentMethodBody}>
                <Text style={styles.paymentMethodName}>{item.name}</Text>
                <Text style={styles.paymentMethodNumber}>{item.subtext}</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}
        keyExtractor={item => item.id}
      />
    </View>
  );

  const renderQuickServices = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Dịch vụ tiện ích</Text>
      </View>
      <View style={styles.quickServicesGrid}>
        {[
          { icon: 'receipt-long', screen: 'TransactionHistory', label: 'Hóa đơn', gradient: ['#667eea', '#764ba2'] },
          { icon: 'local-offer', screen: 'Home', params: { screen: 'Membership' }, label: 'Gói đỗ xe', gradient: ['#56ab2f', '#a8e063'] },
          { icon: 'card-giftcard', screen: 'Home', params: { screen: 'Promotions' }, label: 'Ưu đãi', gradient: ['#f093fb', '#f5576c'] },
          { icon: 'history', screen: 'TransactionHistory', label: 'Lịch sử', gradient: ['#4facfe', '#00f2fe'] }
        ].map((service, index) => (
          <TouchableOpacity
            key={index}
            style={styles.quickServiceItem}
            onPress={() => {
              if (service.screen) {
                if (service.params) {
                  navigation.navigate(service.screen, service.params);
                } else {
                  navigation.navigate(service.screen);
                }
              }
            }}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={service.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.quickServiceIcon}
            >
              <MaterialIcons name={service.icon} size={26} color="white" />
            </LinearGradient>
            <Text style={styles.quickServiceLabel}>{service.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderTransactions = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Giao dịch gần đây</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TransactionHistory')}>
          <Text style={styles.viewAllText}>Xem tất cả →</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.transactionsContainer}>
        {transactions.length === 0 ? (
          <View style={styles.emptyTransactionBox}>
            <Text style={styles.emptyTransactionText}>Chưa có giao dịch nào</Text>
          </View>
        ) : (
          transactions.slice(0, 5).map((item) => (
            <TouchableOpacity
              key={String(item.id)}
              style={styles.transactionItem}
              onPress={() => navigation.navigate('TransactionDetail', { transaction: item })}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={getCategoryGradient(item.category)}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.transactionIconContainer}
              >
                {getCategoryIcon(item.category)}
              </LinearGradient>
              <View style={styles.transactionInfo}>
                <Text style={styles.transactionTitle}>{item.title}</Text>
                <Text style={styles.transactionDate}>{item.date} {item.time ? `• ${item.time}` : ''}</Text>
              </View>
              <View style={styles.transactionAmount}>
                <Text style={[styles.transactionAmountText, { color: item.type === 'income' ? '#56ab2f' : '#f5576c' }]}>
                  {item.type === 'income' ? '+' : '-'} {formatCurrency(item.amount)}
                </Text>
                <View style={[styles.transactionStatus, {
                  backgroundColor: item.status === 'completed' ? 'rgba(86, 171, 47, 0.1)' :
                    item.status === 'pending' ? 'rgba(255, 152, 0, 0.1)' : 'rgba(245, 87, 108, 0.1)'
                }]}>
                  <Text style={[styles.transactionStatusText, {
                    color: item.status === 'completed' ? '#56ab2f' :
                      item.status === 'pending' ? '#FF9800' : '#f5576c'
                  }]}>
                    {item.status === 'completed' ? 'Thành công' :
                      item.status === 'pending' ? 'Đang xử lý' : 'Thất bại'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      {renderHeader()}
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadData} colors={['#2563eb']} />
        }
      >
        {renderBalanceCard()}
        {renderPaymentMethods()}
        {renderQuickServices()}
        {renderTransactions()}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#93c5fd',
    fontWeight: '500',
    marginTop: 2,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  balanceCardContainer: {
    paddingHorizontal: 20,
    paddingTop: 15,
  },
  balanceCard: {
    borderRadius: 20,
    padding: 20,
    elevation: 8,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  balanceLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  eyeButton: {
    padding: 5,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  actionButton: {
    alignItems: 'center',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  actionText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '500',
  },
  section: {
    marginTop: 25,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2D3748',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
    marginLeft: 4,
  },
  viewAllText: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
  },
  paymentMethodsContainer: {
    paddingRight: 20,
  },
  paymentMethodCard: {
    width: width * 0.42,
    height: 100,
    marginRight: 15,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  paymentMethodGradient: {
    flex: 1,
    padding: 15,
    justifyContent: 'space-between',
  },
  paymentMethodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentMethodBody: {
    marginTop: 5,
  },
  paymentMethodNumber: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 2,
  },
  paymentMethodName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  quickServicesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickServiceItem: {
    alignItems: 'center',
    width: (width - 40 - 45) / 4,
  },
  quickServiceIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  quickServiceLabel: {
    fontSize: 12,
    color: '#4A5568',
    fontWeight: '500',
    textAlign: 'center',
  },
  transactionsContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  emptyTransactionBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyTransactionText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
  },
  transactionIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 3,
  },
  transactionDate: {
    fontSize: 12,
    color: '#A0AEC0',
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  transactionAmountText: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 3,
  },
  transactionStatus: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  transactionStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

export default WalletScreen;