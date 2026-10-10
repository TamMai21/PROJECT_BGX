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
  ActivityIndicator,
  Alert,
  Modal,
  TextInput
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
import { getTransactionHistory, toggleSelfEwalletStatus } from '../services/userServices';
import { createSupportTicket } from '../services/chatServices';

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

  // Quick Support Ticket state
  const [showQuickSupportModal, setShowQuickSupportModal] = useState(false);
  const [supportDesc, setSupportDesc] = useState('');
  const [submittingSupport, setSubmittingSupport] = useState(false);

  const handleOpenQuickSupport = () => {
    const uCode = userInfo.userCode || 'thành viên';
    setSupportDesc(`Tài khoản ví của tôi (Mã người dùng: ${uCode}) hiện đang bị Quản trị viên tạm khóa. Kính mong Ban quản trị kiểm tra và hỗ trợ mở khóa ví cho tôi.`);
    setShowQuickSupportModal(true);
  };

  const handleSubmitQuickSupport = async () => {
    if (!supportDesc || supportDesc.trim().length < 5) {
      Alert.alert('Thông báo', 'Vui lòng nhập nội dung phiếu hỗ trợ (ít nhất 5 ký tự).');
      return;
    }
    setSubmittingSupport(true);
    try {
      const res = await createSupportTicket('EWALLET', supportDesc.trim());
      if (res && res.ok) {
        Alert.alert('Thành công', 'Đã gửi phiếu hỗ trợ mở khóa ví cho Ban quản trị!');
        setShowQuickSupportModal(false);
      } else {
        Alert.alert('Lỗi', res?.message || 'Không thể gửi phiếu hỗ trợ.');
      }
    } catch (err) {
      Alert.alert('Lỗi', 'Lỗi hệ thống khi gửi phiếu hỗ trợ.');
    } finally {
      setSubmittingSupport(false);
    }
  };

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
        const rawList = res?.data?.detailTransaction || res?.data?.[0]?.detailTransaction || (Array.isArray(res?.data) ? res.data : []);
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
              amount: Math.abs(Number(tx.amount) || 0),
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
        return ['#1e40af', '#2563eb'];
      case 'deposit':
        return ['#15803d', '#16a34a'];
      case 'refund':
        return ['#0284c7', '#38bdf8'];
      case 'package':
        return ['#7e22ce', '#a855f7'];
      case 'transfer':
        return ['#0f766e', '#14b8a6'];
      default:
        return ['#1e40af', '#2563eb'];
    }
  };

  const formatCurrency = (amount) => {
    if (amount === undefined || amount === null) return '0 đ';
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
  };

  const renderHeader = () => (
    <LinearGradient
      colors={['#0B3C7B', '#1565C0', '#1D4ED8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.header}
    >
      <View style={styles.headerContent}>
        <View style={styles.headerLeftGroup}>
          <View style={styles.headerBadge}>
            <MaterialIcons name="account-balance-wallet" size={24} color="#E3F2FD" />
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

  const walletStatus = (userInfo.status || 'Active').toLowerCase();
  const isAdminLocked = walletStatus === 'adminlocked';
  const isWalletLocked = walletStatus !== 'active';

  const handleToggleSelfLock = async () => {
    const userCode = userInfo.userCode;
    if (!userCode) {
      Alert.alert('Thông báo', 'Không tìm thấy thông tin người dùng');
      return;
    }

    if (isAdminLocked) {
      Alert.alert(
        'Ví bị khóa bởi Admin',
        'Ví điện tử của bạn đã bị Quản trị viên tạm khóa. Bạn có muốn gửi nhanh phiếu hỗ trợ yêu cầu mở khóa ví không?',
        [
          { text: 'Bỏ qua', style: 'cancel' },
          { text: 'Gửi yêu cầu mở khóa', onPress: handleOpenQuickSupport },
        ]
      );
      return;
    }

    const isCurrentlyActive = walletStatus === 'active';
    const targetStatus = isCurrentlyActive ? 'Locked' : 'Active';
    const confirmMsg = isCurrentlyActive
      ? 'Bạn có chắc chắn muốn TẠM KHÓA VÍ KHẨN CẤP không? Sau khi khóa, bạn sẽ tạm ngưng nạp/rút/chuyển tiền cho tới khi mở lại.'
      : 'Xác nhận mở lại ví điện tử khẩn cấp?';

    Alert.alert(
      isCurrentlyActive ? 'Tạm khóa ví khẩn cấp' : 'Mở khóa ví',
      confirmMsg,
      [
        { text: 'Bỏ qua', style: 'cancel' },
        {
          text: isCurrentlyActive ? 'Tạm khóa' : 'Mở khóa',
          style: isCurrentlyActive ? 'destructive' : 'default',
          onPress: async () => {
            try {
              const res = await toggleSelfEwalletStatus(userCode, targetStatus);
              if (res && (res.ok || res.EC === 1)) {
                Alert.alert('Thành công', res.message || res.EM || 'Đã thay đổi trạng thái ví thành công!');
                dispatch(fetchUserAccount());
              } else {
                Alert.alert('Lỗi', res?.message || res?.EM || 'Không thể thay đổi trạng thái ví.');
              }
            } catch (err) {
              Alert.alert('Lỗi', 'Lỗi kết nối khi thay đổi trạng thái ví.');
            }
          },
        },
      ]
    );
  };

  const handleProtectedAction = (screenName) => {
    if (isWalletLocked) {
      if (isAdminLocked) {
        Alert.alert(
          'Ví đang bị khóa',
          'Ví của bạn bị tạm khóa bởi Quản trị viên. Gửi nhanh phiếu hỗ trợ để được Admin xử lý mở khóa ví.',
          [
            { text: 'Đóng', style: 'cancel' },
            { text: 'Gửi yêu cầu mở khóa', onPress: handleOpenQuickSupport }
          ]
        );
      } else {
        Alert.alert(
          'Ví đang tạm khóa',
          'Ví của bạn đang ở trạng thái Khóa khẩn cấp. Mở khóa ví để tiếp tục giao dịch.',
          [
            { text: 'Hủy', style: 'cancel' },
            { text: 'Mở khóa ngay', onPress: handleToggleSelfLock }
          ]
        );
      }
      return;
    }
    navigation.navigate(screenName);
  };

  const renderBalanceCard = () => (
    <View style={styles.balanceCardContainer}>
      <LinearGradient
        colors={isWalletLocked ? ['#1e293b', '#334155', '#475569'] : ['#0B3C7B', '#1E3A8A', '#2563EB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.balanceHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.statusBadgeRow}>
              <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
              <View style={[
                styles.cardStatusBadge,
                { backgroundColor: !isWalletLocked ? '#dcfce7' : isAdminLocked ? '#fee2e2' : '#fef3c7' }
              ]}>
                <Text style={[
                  styles.cardStatusBadgeText,
                  { color: !isWalletLocked ? '#15803d' : isAdminLocked ? '#b91c1c' : '#b45309' }
                ]}>
                  {!isWalletLocked ? 'HOẠT ĐỘNG' : isAdminLocked ? 'KHÓA BỞI ADMIN' : 'ĐÃ KHÓA KHẨN CẤP'}
                </Text>
              </View>
            </View>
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
            { icon: 'add-circle', label: 'Nạp tiền', iconColor: '#1565C0', bgColor: '#FFFFFF', screen: 'TopUp' },
            { icon: 'remove-circle', label: 'Rút tiền', iconColor: '#2E7D32', bgColor: '#FFFFFF', screen: 'Withdraw' },
            { icon: 'swap-horiz', label: 'Chuyển', iconColor: '#7B1FA2', bgColor: '#FFFFFF', screen: 'Transfer' },
            { icon: 'qr-code', label: 'QR Pay', iconColor: '#D97706', bgColor: '#FFFFFF', screen: 'Payment' }
          ].map((action, index) => (
            <TouchableOpacity key={index} style={styles.actionButton} onPress={() => handleProtectedAction(action.screen)}>
              <View style={[styles.actionIcon, { backgroundColor: action.bgColor, opacity: isWalletLocked ? 0.6 : 1 }]}>
                <MaterialIcons name={action.icon} size={24} color={action.iconColor} />
              </View>
              <Text style={styles.actionText}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </LinearGradient>

      {/* Lock/Unlock Toggle Control Button */}
      <TouchableOpacity
        style={[
          styles.lockControlBtn,
          isAdminLocked ? styles.lockControlBtnAdmin : isWalletLocked ? styles.lockControlBtnUnlock : styles.lockControlBtnLock
        ]}
        onPress={handleToggleSelfLock}
        activeOpacity={0.85}
      >
        <MaterialIcons
          name={isAdminLocked ? "lock" : isWalletLocked ? "lock-open" : "shield"}
          size={18}
          color="#ffffff"
        />
        <Text style={styles.lockControlBtnText}>
          {isAdminLocked
            ? "Khóa bởi Admin (Gửi phiếu hỗ trợ)"
            : isWalletLocked
            ? "Mở khóa ví khẩn cấp"
            : "Tạm khóa ví khẩn cấp"}
        </Text>
      </TouchableOpacity>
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
          { icon: 'receipt-long', screen: 'TransactionHistory', label: 'Hóa đơn', color: '#1565C0', bg: '#E3F2FD' },
          { icon: 'local-offer', screen: 'Home', params: { screen: 'Membership' }, label: 'Gói đỗ xe', color: '#7B1FA2', bg: '#F3E5F5' },
          { icon: 'card-giftcard', screen: 'Home', params: { screen: 'Promotions' }, label: 'Ưu đãi', color: '#D97706', bg: '#FEF3C7' },
          { icon: 'history', screen: 'TransactionHistory', label: 'Lịch sử', color: '#00838F', bg: '#E0F7FA' }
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
            <View style={[styles.quickServiceIcon, { backgroundColor: service.bg }]}>
              <MaterialIcons name={service.icon} size={26} color={service.color} />
            </View>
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
                <Text style={[styles.transactionAmountText, { color: item.type === 'income' ? '#2E7D32' : '#D32F2F' }]}>
                  {item.type === 'income' ? '+' : '-'} {formatCurrency(Math.abs(Number(item.amount) || 0))}
                </Text>
                <View style={[styles.transactionStatus, {
                  backgroundColor: item.status === 'completed' ? 'rgba(46, 125, 50, 0.1)' :
                    item.status === 'pending' ? 'rgba(255, 152, 0, 0.1)' : 'rgba(211, 47, 47, 0.1)'
                }]}>
                  <Text style={[styles.transactionStatusText, {
                    color: item.status === 'completed' ? '#2E7D32' :
                      item.status === 'pending' ? '#FF9800' : '#D32F2F'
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

  const renderLockedBanner = () => {
    if (!isWalletLocked) return null;
    return (
      <View style={styles.lockedBannerContainer}>
        <View style={styles.lockedBannerHeader}>
          <MaterialIcons name="lock" size={24} color="#dc2626" />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.lockedBannerTitle}>Ví đang bị tạm khóa</Text>
            <Text style={styles.lockedBannerSubtitle}>
              Tài khoản ví của bạn đang bị khóa bởi Quản trị viên. Bạn có thể gửi nhanh phiếu hỗ trợ để yêu cầu mở khóa ví.
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.lockedSupportBtn}
          onPress={handleOpenQuickSupport}
          activeOpacity={0.85}
        >
          <MaterialIcons name="headset" size={18} color="#ffffff" />
          <Text style={styles.lockedSupportBtnText}>Gửi nhanh phiếu hỗ trợ mở khóa ví</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderQuickSupportModal = () => (
    <Modal
      visible={showQuickSupportModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowQuickSupportModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MaterialIcons name="headset-mic" size={24} color="#1e40af" />
              <Text style={styles.modalTitle}>Yêu cầu mở khóa ví khẩn cấp</Text>
            </View>
            <TouchableOpacity onPress={() => setShowQuickSupportModal(false)}>
              <Ionicons name="close" size={24} color="#64748b" />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalSubtitle}>
            Nội dung dưới đây đã được tạo tự động với mã người dùng của bạn. Bạn có thể chỉnh sửa trước khi gửi cho Admin.
          </Text>

          <TextInput
            style={styles.modalInput}
            multiline
            numberOfLines={4}
            value={supportDesc}
            onChangeText={setSupportDesc}
            placeholder="Nội dung yêu cầu mở khóa ví..."
            placeholderTextColor="#94a3b8"
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setShowQuickSupportModal(false)}
              disabled={submittingSupport}
            >
              <Text style={styles.modalCancelText}>Hủy bỏ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalSubmitBtn}
              onPress={handleSubmitQuickSupport}
              disabled={submittingSupport}
            >
              {submittingSupport ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <>
                  <MaterialIcons name="send" size={18} color="white" />
                  <Text style={styles.modalSubmitText}>Gửi yêu cầu ngay</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0B3C7B" />
      <View style={styles.container}>
        {renderHeader()}
        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadData} colors={['#2563eb']} />
          }
        >
          {renderLockedBanner()}
          {renderBalanceCard()}
          {renderPaymentMethods()}
          {renderQuickServices()}
          {renderTransactions()}
          <View style={{ height: 30 }} />
        </ScrollView>

        {renderQuickSupportModal()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B3C7B',
  },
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
    shadowColor: '#1565C0',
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
  statusBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  cardStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  cardStatusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  lockControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  lockControlBtnLock: {
    backgroundColor: '#dc2626',
  },
  lockControlBtnUnlock: {
    backgroundColor: '#16a34a',
  },
  lockControlBtnAdmin: {
    backgroundColor: '#475569',
  },
  lockControlBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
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
    color: '#1565C0',
    fontWeight: '600',
    marginLeft: 4,
  },
  viewAllText: {
    fontSize: 14,
    color: '#1565C0',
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
  lockedBannerContainer: {
    marginHorizontal: 20,
    marginTop: 15,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 16,
    padding: 14,
  },
  lockedBannerHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  lockedBannerTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#991b1b',
  },
  lockedBannerSubtitle: {
    fontSize: 12,
    color: '#7f1d1d',
    marginTop: 2,
    lineHeight: 17,
  },
  lockedSupportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#dc2626',
    borderRadius: 10,
    paddingVertical: 10,
  },
  lockedSupportBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
    lineHeight: 18,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    textAlignVertical: 'top',
    minHeight: 90,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f1f5f9',
  },
  modalCancelText: {
    color: '#475569',
    fontWeight: '600',
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#2563eb',
  },
  modalSubmitText: {
    color: 'white',
    fontWeight: 'bold',
  },
});


export default WalletScreen;
