import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { getTransactionHistory } from '../services/userServices';

const TransactionHistoryScreen = ({ navigation }) => {
  const user = useSelector((state) => state.user);
  const userInfo = user?.userData?.userData || {};
  const ewalletId = userInfo?.ewalletId || '';

  const [transactions, setTransactions] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // --- Helpers (dùng function declaration để hoist, tránh lỗi dùng trước khi định nghĩa) ---
  function detectCategory(type = '', desc = '') {
    const t = (type || '').toLowerCase();
    const s = (desc || '').toLowerCase();

    if (t === 'parking' || t === 'deduct' || t === 'fee' || s.includes('parking') || s.includes('gửi xe') || s.includes('giữ xe') || s.includes('deducted')) return 'parking';
    if (t === 'send' || (t === 'transfer' && !s.includes('nhận')) || (s.includes('chuyển tiền') && !s.includes('nhận'))) return 'transfer_out';
    if (t === 'receive' || s.includes('nhận tiền') || s.includes('nhận')) return 'transfer_in';
    if (t === 'deposit' || t === 'topup' || t === 'recharge' || s.includes('nạp') || s.includes('vnpay')) return 'topup';

    if (s.includes('refund') || s.includes('hoàn')) return 'refund';
    if (s.includes('package') || s.includes('gói')) return 'package';

    return 'other';
  }

  function getCategoryIcon(category) {
    switch (category) {
      case 'topup':
        return <MaterialIcons name="account-balance-wallet" size={16} color="white" />;
      case 'transfer_in':
        return <MaterialIcons name="call-received" size={16} color="white" />;
      case 'transfer_out':
        return <MaterialIcons name="call-made" size={16} color="white" />;
      case 'parking':
        return <FontAwesome5 name="motorcycle" size={16} color="white" />;
      case 'refund':
        return <MaterialIcons name="replay" size={16} color="white" />;
      case 'package':
        return <MaterialIcons name="local-offer" size={16} color="white" />;
      case 'payment':
        return <MaterialIcons name="payment" size={16} color="white" />;
      default:
        return <MaterialIcons name="receipt" size={16} color="white" />;
    }
  }

  function getCategoryColor(category) {
    switch (category) {
      case 'topup':
        return '#2E7D32'; // xanh nạp tiền
      case 'transfer_in':
        return '#00796B'; // teal vào
      case 'transfer_out':
        return '#C62828'; // đỏ ra
      case 'parking':
        return '#1565C0';
      case 'refund':
        return '#FF9800';
      case 'package':
        return '#9C27B0';
      case 'payment':
        return '#455A64';
      default:
        return '#607D8B';
    }
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
  }

  // --- Load data ---
  const loadTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const targetId = ewalletId || userInfo.userCode;
      if (targetId) {
        const res = await getTransactionHistory(targetId);
        const rawList = res?.data?.detailTransaction || res?.data?.[0]?.detailTransaction || (Array.isArray(res?.data) ? res.data : []);

        if (rawList && rawList.length > 0) {
          const mapped = rawList.map((tx, idx) => {
          const dateObj = new Date(tx.date);
          const apiType = (tx.type || '').toLowerCase();
          const descStr = (tx.description || '').toLowerCase();

          const category = detectCategory(apiType, descStr);

          let uiType = 'income';
          let title = tx.description || 'Giao dịch ví IUH Parking Pay';

          if (category === 'parking') {
            uiType = 'expense';
            if (descStr.includes('deducted for parking fee')) {
              title = 'Thanh toán phí gửi xe bãi xe IUH';
            }
          } else if (category === 'transfer_out') {
            uiType = 'expense';
            if (descStr === 'chuyển tiền') {
              title = 'Chuyển tiền nội bộ tài khoản';
            }
          } else if (category === 'transfer_in') {
            uiType = 'income';
            if (descStr === 'chuyển tiền') {
              title = 'Nhận tiền chuyển khoản nội bộ';
            }
          } else if (category === 'topup') {
            uiType = 'income';
            title = tx.description || 'Nạp tiền vào ví qua VNPAY Gateway';
          }

          return {
            id: `${dateObj.getTime()}-${idx}`,
            title,
            amount: Math.abs(Number(tx.amount) || 0),
            type: uiType, // 'income' | 'expense'
            date: dateObj.toLocaleDateString('vi-VN'),
            time: dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            category, // topup/transfer_in/transfer_out/parking/payment/...
            status: 'completed', // API chưa trả -> mặc định
          };
        });

        // Sắp xếp mới -> cũ (nếu cần)
        mapped.sort((a, b) => {
          const ta = a.id.split('-')[0];
          const tb = b.id.split('-')[0];
          return Number(tb) - Number(ta);
        });

        setTransactions(mapped);
        } else {
          setTransactions([]);
        }
      } else {
        setTransactions([]);
      }
    } catch (err) {
      console.error('❌ Lỗi load giao dịch:', err);
      setTransactions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ewalletId]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  // --- Lọc theo tab ---
  const filteredTransactions = transactions.filter((t) => {
    if (activeFilter === 'all') return true;
    return t.type === activeFilter;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lịch sử giao dịch</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        {/* Bộ lọc */}
      <View style={styles.filterContainer}>
        {['all', 'income', 'expense'].map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[styles.filterButton, activeFilter === filter && styles.filterButtonActive]}
            onPress={() => setActiveFilter(filter)}
          >
            <Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>
              {filter === 'all' ? 'Tất cả' : filter === 'income' ? 'Tiền vào' : 'Tiền ra'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Danh sách */}
      {loading ? (
        <ActivityIndicator size="large" color="#1565C0" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredTransactions}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadTransactions();
              }}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.transactionItem}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('TransactionDetail', { transaction: item })}
            >
              <View
                style={[
                  styles.transactionIconContainer,
                  { backgroundColor: getCategoryColor(item.category) },
                ]}
              >
                {getCategoryIcon(item.category)}
              </View>

              <View style={styles.transactionInfo}>
                <Text style={styles.transactionTitle}>{item.title}</Text>
                <Text style={styles.transactionDate}>
                  {item.date} • {item.time}
                </Text>
              </View>

              <View style={styles.transactionAmount}>
                <Text
                  style={[
                    styles.transactionAmountText,
                    { color: item.type === 'income' ? '#4CAF50' : '#F44336' },
                  ]}
                >
                  {item.type === 'income' ? '+' : '-'} {formatCurrency(Math.abs(Number(item.amount) || 0))}
                </Text>
                <View
                  style={[
                    styles.transactionStatus,
                    {
                      backgroundColor:
                        item.status === 'completed'
                          ? '#E8F5E9'
                          : item.status === 'pending'
                          ? '#FFF3E0'
                          : '#FFEBEE',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.transactionStatusText,
                      {
                        color:
                          item.status === 'completed'
                            ? '#4CAF50'
                            : item.status === 'pending'
                            ? '#FF9800'
                            : '#F44336',
                      },
                    ]}
                  >
                    {item.status === 'completed'
                      ? 'Hoàn tất'
                      : item.status === 'pending'
                      ? 'Đang xử lý'
                      : 'Thất bại'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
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
    backgroundColor: '#F5F5F5' 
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
    fontWeight: '600' 
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  filterButton: { 
    flex: 1, 
    paddingVertical: 8, 
    alignItems: 'center', 
    borderRadius: 20 
  },
  filterButtonActive: { 
    backgroundColor: '#E3F2FD' 
  },
  filterText: { 
    color: '#757575', 
    fontWeight: '500' 
  },
  filterTextActive: { 
    color: '#1565C0' 
  },
  transactionList: { 
    padding: 16 
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  transactionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: { 
    flex: 1 
  },
  transactionTitle: { 
    fontSize: 14, 
    fontWeight: '500', 
    color: '#212121', 
    marginBottom: 4 
  },
  transactionDate: { 
    fontSize: 12, 
    color: '#757575' 
  },
  transactionAmount: { 
    alignItems: 'flex-end' 
  },
  transactionAmountText: { 
    fontSize: 14, 
    fontWeight: '600', 
    marginBottom: 4 
  },
  transactionStatus: { 
    paddingHorizontal: 8, 
    paddingVertical: 2, 
    borderRadius: 10 
  },
  transactionStatusText: { fontSize: 10, fontWeight: '500' },
});

export default TransactionHistoryScreen;
