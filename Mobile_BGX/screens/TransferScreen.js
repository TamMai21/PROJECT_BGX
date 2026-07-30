import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import {
  transferMoney,
  checkAccountExist,
  checkPassword,
  getDataUser,
} from "../services/userServices";
import { fetchUserAccount } from '../redux/slice/userSlice';
import { NOTIFICATION_URL } from '@env';
import { SafeAreaView } from 'react-native-safe-area-context';
import FullScreenLoader from '../components/FullScreenLoader';

const TransferScreen = ({ navigation }) => {
  const user = useSelector(state => state.user);
  const dispatch = useDispatch();
  
  const [showModal, setShowModal] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [recipientId, setRecipientId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const [recipientInfo, setRecipientInfo] = useState(null);
  const [checkingRecipient, setCheckingRecipient] = useState(false);
  const [recipientError, setRecipientError] = useState("");

  const userInfo = user.userData.userData || { userCode: '', name: '', balance: 0 };
  const walletBalance = userInfo.balance;

  useEffect(() => {
    const code = recipientId.trim();
    if (!code) {
      setRecipientInfo(null);
      setRecipientError("");
      return;
    }

    if (code === userInfo?.userCode?.trim()) {
      setRecipientInfo(null);
      setRecipientError("Không thể tự chuyển tiền cho chính mình.");
      return;
    }

    const timer = setTimeout(() => {
      setCheckingRecipient(true);
      setRecipientError("");
      getDataUser(code)
        .then((res) => {
          const uData = res?.DT?.userData || res?.data?.DT?.userData || res?.DT || res?.data?.DT;
          if (res && (res.EC === 1 || res.data?.EC === 1) && uData && (uData.name || uData.userCode)) {
            setRecipientInfo({
              name: uData.name || uData.fullName || "Người dùng IUH",
              userCode: uData.userCode || code,
              email: uData.email ? uData.email.replace(/^(.{2}).*(@.*)$/, "$1***$2") : "",
              phoneNumber: uData.phoneNumber ? uData.phoneNumber.replace(/^(.{3}).*(.{3})$/, "$1****$2") : "",
            });
            setRecipientError("");
          } else {
            setRecipientInfo(null);
            setRecipientError("Không tìm thấy tài khoản người nhận trong hệ thống.");
          }
        })
        .catch(() => {
          setRecipientInfo(null);
          setRecipientError("Tài khoản người nhận không tồn tại.");
        })
        .finally(() => {
          setCheckingRecipient(false);
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [recipientId, userInfo?.userCode]);

  const formatCurrency = (value) => {
    if (!value) return '0đ';
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
  };

  const handleTransfer = async () => {
    if (!recipientId || recipientId.trim() === "") {
      Toast.show({ type: 'error', text1: 'Vui lòng nhập mã tài khoản người nhận.' });
      return;
    }
    if (recipientId.trim() === userInfo.userCode.trim()) {
      Toast.show({ type: 'error', text1: 'Không thể chuyển tiền cho chính mình.' });
      return;
    }

    const parsedAmount = parseInt(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Toast.show({ type: 'error', text1: 'Số tiền phải là số hợp lệ và lớn hơn 0.' });
      return;
    }
    if (parsedAmount > walletBalance) {
      Toast.show({ type: 'error', text1: 'Số dư tài khoản không đủ.' });
      return;
    }

    try {
      setLoading(true);
      const response = await checkAccountExist(recipientId);
      const { EC, EM, DT } = response || {};
      if (EC !== 1 || DT !== true) {
        Toast.show({ type: 'error', text1: EM || "Tài khoản người nhận không tồn tại." });
        return;
      }
      setShowModal(true);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Lỗi khi kiểm tra tài khoản người nhận.' });
    } finally {
      setLoading(false);
    }
  };

  const processTransfer = async (parsedAmount, pwd) => {
    const senderId = userInfo.userCode;
    try {
      setLoading(true);
      const response = await checkPassword({ userCode: senderId, password: pwd });
      if (response?.EC !== 1) {
        Toast.show({ type: 'error', text1: response?.EM || "Mật khẩu không đúng." });
        return;
      }

      const data = {
        senderEwalletId: senderId,
        receiverEwalletId: recipientId,
        amount: parsedAmount,
        description: description || `${userInfo.name} chuyển tiền`,
        password: pwd,
      };

      const res = await transferMoney(data);
      if (res?.EC === 1) {
        Toast.show({ type: 'success', text1: "Chuyển tiền thành công!" });

        const notifications = [
          { userId: recipientId, title: "Bạn đã nhận được tiền!", message: `Nhận ${parsedAmount}đ từ ${senderId}`, type: "transfer" },
          { userId: senderId, title: "Chuyển tiền thành công", message: `Chuyển ${parsedAmount}đ đến ${recipientId}`, type: "transfer" },
        ];

        const NOTIFY_API = (NOTIFICATION_URL && NOTIFICATION_URL !== 'undefined' && !NOTIFICATION_URL.includes('192.168.0.105')) 
          ? `${NOTIFICATION_URL}/api/notifications` 
          : 'http://172.20.10.2:3001/api/notifications';
        await Promise.all(notifications.map(noti =>
          fetch(NOTIFY_API, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(noti)
          }).catch(e => console.log('Lỗi gửi thông báo chuyển tiền:', e?.message))
        ));

        setShowModal(false);
        navigation.navigate('TransferSuccess', {
          amount: parsedAmount,
          recipientId,
          description: description || `${userInfo.name} chuyển tiền`,
          date: new Date().toISOString()
        });
        dispatch(fetchUserAccount());
      } else {
        Toast.show({ type: 'error', text1: "Chuyển tiền thất bại: " + res?.EM });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Không thể thực hiện giao dịch. Vui lòng thử lại.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FullScreenLoader visible={loading} message="Đang xử lý giao dịch..." />
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chuyển tiền</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceIconContainer}>
            <MaterialIcons name="account-balance-wallet" size={28} color="#1565C0" />
          </View>
          <View style={styles.balanceContent}>
            <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
            <Text style={styles.balanceAmount}>{formatCurrency(walletBalance)}</Text>
          </View>
        </View>

        {/* Recipient Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="person-outline" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Người nhận</Text>
          </View>
          <View style={styles.inputWrapper}>
            <MaterialIcons name="badge" size={20} color="#78909C" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={recipientId}
              onChangeText={setRecipientId}
              placeholder="Nhập mã tài khoản (VD: 22222231 / SV001)"
              placeholderTextColor="#B0BEC5"
            />
          </View>

          {/* Recipient Verification Feedback */}
          {checkingRecipient && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 }}>
              <ActivityIndicator size="small" color="#1565C0" />
              <Text style={{ fontSize: 13, color: '#1565C0', fontWeight: '500' }}>Đang kiểm tra tài khoản...</Text>
            </View>
          )}

          {!!recipientError && (
            <View style={{ marginTop: 8, backgroundColor: '#FFEBEE', borderRadius: 8, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#FFCDD2' }}>
              <MaterialIcons name="error" size={18} color="#D32F2F" />
              <Text style={{ color: '#D32F2F', fontSize: 12, fontWeight: '600', flex: 1 }}>{recipientError}</Text>
            </View>
          )}

          {!!recipientInfo && (
            <View style={{ marginTop: 12, backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: '#86EFAC' }}>
                  <MaterialIcons name="verified" size={15} color="#166534" />
                  <Text style={{ color: '#166534', fontSize: 12, fontWeight: '700' }}>Tài khoản hợp lệ</Text>
                </View>
                <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600' }}>Mã: {recipientInfo.userCode}</Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#1E40AF', justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '700' }}>{(recipientInfo.name || "U").charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A' }}>{recipientInfo.name}</Text>
                  {!!recipientInfo.phoneNumber && (
                    <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>📱 {recipientInfo.phoneNumber}</Text>
                  )}
                  {!!recipientInfo.email && (
                    <Text style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>✉️ {recipientInfo.email}</Text>
                  )}
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Amount Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="payments" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Số tiền</Text>
          </View>
          <View style={styles.amountInputContainer}>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={(text) => setAmount(text.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              placeholder="Nhập số tiền"
              placeholderTextColor="#B0BEC5"
            />
            <Text style={styles.amountCurrency}>đ</Text>
          </View>
          {amount && (
            <Text style={styles.amountDisplay}>{formatCurrency(amount)}</Text>
          )}
        </View>

        {/* Description Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="note-alt" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Nội dung</Text>
          </View>
          <TextInput
            style={styles.noteInput}
            value={description}
            onChangeText={setDescription}
            placeholder="Nhập nội dung chuyển tiền (không bắt buộc)"
            placeholderTextColor="#B0BEC5"
            multiline
          />
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Tổng chuyển</Text>
          <Text style={styles.summaryAmount}>{formatCurrency(amount)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.transferButton, (!amount || !recipientId) && styles.transferButtonDisabled]}
          onPress={handleTransfer}
          disabled={!amount || !recipientId}
          activeOpacity={0.8}
        >
          <MaterialIcons name="send" size={22} color="white" />
          <Text style={styles.transferButtonText}>Chuyển Tiền</Text>
        </TouchableOpacity>
      </View>

      {/* Password Modal */}
      <Modal visible={showModal} transparent animationType="fade">
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <MaterialIcons name="lock-outline" size={32} color="#1565C0" />
              <Text style={styles.modalTitle}>Xác nhận mật khẩu</Text>
              <Text style={styles.modalSubtitle}>Nhập mật khẩu để xác nhận giao dịch</Text>
            </View>
            
            <View style={styles.modalContent}>
              <View style={styles.modalInputWrapper}>
                <MaterialIcons name="lock" size={20} color="#78909C" />
                <TextInput
                  style={styles.modalInput}
                  placeholder="Nhập mật khẩu"
                  placeholderTextColor="#B0BEC5"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#78909C" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                onPress={() => {
                  setShowModal(false);
                  setPassword('');
                }}
                style={[styles.modalButton, styles.modalButtonCancel]}
              >
                <Text style={styles.modalButtonTextCancel}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowModal(false);
                  processTransfer(parseInt(amount), password);
                  setPassword('');
                }}
                style={[styles.modalButton, styles.modalButtonConfirm]}
              >
                <Text style={styles.modalButtonText}>Xác nhận</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    gap: 16,
  },
  balanceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceContent: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 13,
    color: '#78909C',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1565C0',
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
    fontSize: 14,
    fontWeight: '700',
    color: '#546E7A',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FAFAFA',
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#212121',
    paddingVertical: 12,
    fontWeight: '500',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 16,
    backgroundColor: '#FAFAFA',
    marginBottom: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
    paddingVertical: 12,
  },
  amountCurrency: {
    fontSize: 24,
    fontWeight: '700',
    color: '#78909C',
  },
  amountDisplay: {
    fontSize: 14,
    color: '#1565C0',
    fontWeight: '600',
  },
  noteInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#212121',
    height: 80,
    textAlignVertical: 'top',
    backgroundColor: '#FAFAFA',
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
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 15,
    color: '#78909C',
    fontWeight: '600',
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1565C0',
  },
  transferButton: {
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
  transferButtonDisabled: {
    backgroundColor: '#BDBDBD',
    elevation: 0,
  },
  transferButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    marginTop: 12,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#78909C',
    textAlign: 'center',
  },
  modalContent: {
    marginBottom: 24,
  },
  modalInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FAFAFA',
    gap: 8,
  },
  modalInput: {
    flex: 1,
    fontSize: 15,
    color: '#212121',
    paddingVertical: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#F5F5F5',
  },
  modalButtonConfirm: {
    backgroundColor: '#1565C0',
  },
  modalButtonTextCancel: {
    color: '#78909C',
    fontWeight: '600',
    fontSize: 15,
  },
  modalButtonText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 15,
  },
});

export default TransferScreen;