import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { createSupportTicket, sendChatMessage } from '../services/chatServices';

const initialMessage = {
  id: 'welcome',
  role: 'assistant',
  content: 'Xin chào! Mình có thể giúp bạn tra cứu ví, thẻ RFID, phương tiện, lịch sử gửi xe, gói thành viên và chỗ trống tại các bãi.',
};

const quickQuestions = [
  'Tôi còn bao nhiêu tiền?',
  'Xe tôi ở đâu?',
  'Thẻ RFID của tôi là gì?',
  'Tôi có dùng gói nào không?',
];

const formatMoney = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`;
const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const ChatCard = ({ card }) => {
  if (!card) return null;

  let iconName = 'info';
  let iconBg = '#E3F2FD';
  let iconColor = '#1565C0';
  let title = card.title || card.ticketCode || 'Thông tin';
  let highlightValue = '';
  let subText = '';

  if (card.type === 'wallet') {
    iconName = 'account-balance-wallet';
    iconBg = '#E8F5E9';
    iconColor = '#2E7D32';
    title = 'Ví điện tử IUH Parking Pay';
    highlightValue = formatMoney(card.balance);
    subText = `Trạng thái: ${card.status === 'ACTIVE' || card.status === 'hoạt động' ? 'Đang hoạt động' : (card.status || 'Hoạt động')}`;
  } else if (card.type === 'vehicle') {
    iconName = 'two-wheeler';
    iconBg = '#E3F2FD';
    iconColor = '#1565C0';
    title = card.title || `Biển số: ${card.licensePlate || 'Xe đã đăng ký'}`;
    highlightValue = card.subtitle || 'Xe máy sinh viên';
    subText = card.inStation ? `📍 Đang đỗ tại: ${card.inStation}` : '⚪ Hiện không ở trong bãi';
  } else if (card.type === 'parking_lot') {
    iconName = 'local-parking';
    iconBg = '#FFF3E0';
    iconColor = '#F57C00';
    title = card.title || 'Bãi đỗ xe';
    highlightValue = `${Number(card.capacity || 0).toLocaleString('vi-VN')} chỗ trống`;
    subText = `Khu vực: ${card.status || 'Đang mở cửa'}`;
  } else if (card.type === 'membership') {
    iconName = 'card-membership';
    iconBg = '#F3E5F5';
    iconColor = '#7B1FA2';
    title = card.title || 'Gói vé tháng thành viên';
    highlightValue = card.status || 'Đang áp dụng';
    subText = card.expiresAt ? `Hết hạn: ${new Date(card.expiresAt).toLocaleDateString('vi-VN')}` : '';
  } else if (card.type === 'rfid') {
    iconName = 'nfc';
    iconBg = '#E8F5E9';
    iconColor = '#2E7D32';
    title = 'Thẻ giữ xe RFID thông minh';
    highlightValue = `Mã thẻ: ${card.rfidCard || 'F464DE00'}`;
    subText = `Chủ thẻ: ${card.owner || ''} • Trạng thái: ${card.status || 'Hoạt động'}`;
  } else if (card.type === 'support_ticket') {
    const formatSupportCategory = (cat) => {
      switch (cat) {
        case 'RFID': return 'Lỗi quét thẻ RFID / Barrier';
        case 'PLATE_RECOGNITION': return 'Lỗi Camera nhận diện biển số';
        case 'EWALLET': return 'Khiếu nại cước phí / Ví điện tử';
        case 'PARKING_HISTORY': return 'Lỗi phiên gửi xe';
        case 'VEHICLE': return 'Sự cố đăng ký phương tiện';
        default: return cat || 'Sự cố kỹ thuật';
      }
    };
    iconName = 'confirmation-number';
    iconBg = '#E8F5E9';
    iconColor = '#2E7D32';
    title = `Phiếu hỗ trợ kỹ thuật #${card.ticketCode || 'Mới'}`;
    highlightValue = formatSupportCategory(card.category);
    subText = `Trạng thái: ${card.status || 'Đã tiếp nhận'} · Đã gửi tới Ban Quản trị`;
  } else if (card.type === 'transactions' || card.type === 'parking_history') {
    iconName = 'history';
    iconBg = '#E0F7FA';
    iconColor = '#00838F';
    title = card.title || 'Lịch sử lượt gửi xe';
    highlightValue = `${card.items?.length || 0} bản ghi gần nhất`;
    subText = 'Dữ liệu đồng bộ trực tiếp từ trạm kiểm soát';
  } else if (card.type === 'incident') {
    const formatSupportCategory = (cat) => {
      switch (cat) {
        case 'RFID': return 'Lỗi quét thẻ RFID / Barrier';
        case 'PLATE_RECOGNITION': return 'Lỗi Camera nhận diện biển số';
        case 'EWALLET': return 'Khiếu nại cước phí / Ví điện tử';
        case 'PARKING_HISTORY': return 'Lỗi phiên gửi xe';
        case 'VEHICLE': return 'Sự cố đăng ký phương tiện';
        default: return cat || 'Sự cố kỹ thuật';
      }
    };
    iconName = 'report-problem';
    iconBg = '#FFEBEE';
    iconColor = '#C62828';
    title = card.title || 'Sự cố ghi nhận';
    highlightValue = formatSupportCategory(card.category);
    subText = 'Bấm xác nhận bên dưới để gửi phiếu đến Quản trị viên';
  } else {
    return null;
  }

  return (
    <View style={styles.richCard}>
      <View style={[styles.richCardIconBox, { backgroundColor: iconBg }]}>
        <MaterialIcons name={iconName} size={22} color={iconColor} />
      </View>
      <View style={styles.richCardContent}>
        <Text style={styles.richCardTitle} numberOfLines={1}>{title}</Text>
        {!!highlightValue && <Text style={styles.richCardHighlight}>{highlightValue}</Text>}
        {!!subText && <Text style={styles.richCardSubText} numberOfLines={2}>{subText}</Text>}
      </View>
    </View>
  );
};

const AIChatScreen = ({ navigation }) => {
  const userState = useSelector((state) => state.user);
  const userCode = userState?.userData?.userCode || userState?.userData?.userData?.userCode || '';
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [executingAction, setExecutingAction] = useState('');
  const [completedActions, setCompletedActions] = useState([]);
  const listRef = useRef(null);
  const storageKey = userCode ? `iuh-parking-mobile-chat:${userCode}` : '';

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setHistoryLoaded(false);
      if (!storageKey) {
        setMessages([initialMessage]);
        setHistoryLoaded(true);
        return;
      }
      try {
        const stored = JSON.parse(await AsyncStorage.getItem(storageKey));
        if (active) setMessages(Array.isArray(stored) && stored.length ? stored : [initialMessage]);
      } catch (_error) {
        if (active) setMessages([initialMessage]);
      } finally {
        if (active) setHistoryLoaded(true);
      }
    };
    loadHistory();
    return () => { active = false; };
  }, [storageKey]);

  useEffect(() => {
    if (historyLoaded && storageKey) {
      AsyncStorage.setItem(storageKey, JSON.stringify(messages.slice(-30))).catch(() => {});
    }
  }, [historyLoaded, messages, storageKey]);

  useEffect(() => {
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(timer);
  }, [messages, isSending]);

  const sendMessage = async (rawValue) => {
    const content = rawValue.trim();
    if (!content || isSending) return;

    const userMessage = { id: makeId('user'), role: 'user', content };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const history = nextMessages.slice(-8).map(({ role, content: text }) => ({ role, content: text }));
      const response = await sendChatMessage(content, history);
      setMessages((current) => [...current, {
        id: makeId('assistant'),
        role: 'assistant',
        content: response?.data?.answer || response?.message || 'Mình chưa thể trả lời câu hỏi này.',
        cards: response?.data?.cards || [],
        actions: response?.data?.actions || [],
      }]);
    } catch (error) {
      const message = error?.response?.data?.message || (error?.code === 'ECONNABORTED'
        ? 'Trợ lý phản hồi quá lâu. Bạn vui lòng thử lại.'
        : 'Không thể kết nối với trợ lý lúc này. Hãy kiểm tra mạng và thử lại.');
      setMessages((current) => [...current, { id: makeId('error'), role: 'assistant', content: message }]);
    } finally {
      setIsSending(false);
    }
  };

  const navigateFromAction = (route) => {
    if (route === '/user/ewalletInfo') navigation.navigate('Main', { screen: 'Wallet' });
    else if (route === '/user/historyInOut') navigation.navigate('Main', { screen: 'ParkingLocation' });
    else if (route === '/user/vehicles') navigation.navigate('UserVehicles');
    else if (route === '/user/register-vehicle') navigation.navigate('UserRegisterVehicle');
    else if (route === '/user/parking-packages') navigation.navigate('Membership');
  };

  const createTicket = async (action, actionKey) => {
    setExecutingAction(actionKey);
    try {
      const response = await createSupportTicket(action.payload?.category, action.payload?.description);
      if (!response?.ok) throw new Error(response?.message || 'Không thể tạo phiếu');
      setCompletedActions((current) => [...current, actionKey]);
      setMessages((current) => [...current, {
        id: makeId('ticket'),
        role: 'assistant',
        content: `Đã tạo phiếu hỗ trợ ${response.data.ticketCode}. Nhân viên sẽ kiểm tra yêu cầu của bạn.`,
        cards: [{ type: 'support_ticket', ...response.data }],
      }]);
    } catch (error) {
      Alert.alert('Không thể tạo phiếu', error?.response?.data?.message || error?.message || 'Vui lòng thử lại sau.');
    } finally {
      setExecutingAction('');
    }
  };

  const handleAction = (action, messageIndex, actionIndex) => {
    const actionKey = `${messageIndex}-${actionIndex}`;
    if (completedActions.includes(actionKey) || executingAction) return;
    if (action.type === 'navigate' && action.route) {
      navigateFromAction(action.route);
      return;
    }
    if (action.type === 'create_support_ticket') {
      const confirmDesc = action.payload?.description || 'Bạn muốn gửi yêu cầu hỗ trợ này?';
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.confirm && !window.confirm(confirmDesc)) {
          return;
        }
        createTicket(action, actionKey);
        return;
      }
      Alert.alert(
        'Xác nhận tạo phiếu',
        confirmDesc,
        [
          { text: 'Hủy', style: 'cancel' },
          { text: 'Tạo phiếu', onPress: () => createTicket(action, actionKey) },
        ]
      );
    }
  };

  const doClearConversation = async () => {
    setMessages([initialMessage]);
    setCompletedActions([]);
    if (storageKey) {
      try {
        await AsyncStorage.removeItem(storageKey);
      } catch (err) {
        console.error('Lỗi xóa lịch sử chat:', err);
      }
    }
  };

  const clearConversation = () => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm) {
        if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử trò chuyện này không?')) {
          doClearConversation();
        }
      } else {
        doClearConversation();
      }
      return;
    }

    Alert.alert('Xóa lịch sử chat?', 'Cuộc trò chuyện trên thiết bị này sẽ bị xóa.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: doClearConversation,
      },
    ]);
  };

  const renderMessage = ({ item, index }) => (
    <View style={[styles.messageRow, item.role === 'user' && styles.userRow]}>
      <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.assistantBubble]}>
        <Text style={[styles.messageText, item.role === 'user' && styles.userText]}>{item.content}</Text>
      </View>
      {!!item.cards?.length && (
        <View style={styles.cards}>
          {item.cards.slice(0, 6).map((card, cardIndex) => <ChatCard key={`${card.type}-${cardIndex}`} card={card} />)}
        </View>
      )}
      {!!item.actions?.length && (
        <View style={styles.actions}>
          {item.actions.map((action, actionIndex) => {
            const actionKey = `${index}-${actionIndex}`;
            const completed = completedActions.includes(actionKey);
            const loading = executingAction === actionKey;
            return (
              <TouchableOpacity
                key={actionKey}
                style={[styles.actionButton, (completed || loading) && styles.disabledButton]}
                disabled={completed || !!executingAction}
                onPress={() => handleAction(action, index, actionIndex)}
              >
                <Text style={styles.actionText}>{completed ? 'Đã thực hiện' : loading ? 'Đang xử lý...' : action.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()} accessibilityLabel="Đóng trợ lý">
          <MaterialIcons name="arrow-back-ios-new" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerIdentity}>
          <View style={styles.botIcon}><MaterialIcons name="smart-toy" size={22} color="#1565C0" /></View>
          <View>
            <Text style={styles.headerTitle}>Trợ lý IUH Parking</Text>
            <Text style={styles.onlineText}>● Đang hoạt động</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.headerButton} onPress={clearConversation} accessibilityLabel="Xóa lịch sử chat">
          <MaterialIcons name="delete-outline" size={26} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <FlatList
          ref={listRef}
          style={styles.list}
          data={messages}
          keyExtractor={(item, index) => item.id || `${item.role}-${index}`}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={isSending ? (
            <View style={[styles.messageRow, styles.typingRow]}>
              <View style={[styles.bubble, styles.assistantBubble, styles.typingBubble]}>
                <ActivityIndicator size="small" color="#1565C0" />
                <Text style={styles.typingText}>Đang kiểm tra...</Text>
              </View>
            </View>
          ) : null}
        />

        {messages.length <= 2 && (
          <View style={styles.suggestions}>
            {quickQuestions.map((question) => (
              <Pressable key={question} style={styles.suggestion} onPress={() => sendMessage(question)} disabled={isSending}>
                <Text style={styles.suggestionText}>{question}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.bottomBar}>
          <View style={styles.inputArea}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Nhập câu hỏi..."
              placeholderTextColor="#90A4AE"
              multiline
              numberOfLines={1}
              maxLength={2000}
              editable={!isSending}
            />
            <TouchableOpacity
              style={[styles.sendButton, (!input.trim() || isSending) && styles.disabledButton]}
              disabled={!input.trim() || isSending}
              onPress={() => sendMessage(input)}
              accessibilityLabel="Gửi câu hỏi"
            >
              <MaterialIcons name="send" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.disclaimer}>Trợ lý chỉ tra cứu và hướng dẫn, không tự thực hiện giao dịch.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1565C0',
    ...(Platform.OS === 'web' ? { height: '100vh', maxHeight: '100vh', overflow: 'hidden' } : {}),
  },
  container: { flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: '#F4F7FB' },
  list: { flex: 1, minHeight: 0 },
  header: { paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#1565C0' },
  headerIdentity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: 6 },
  headerButton: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
  botIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  onlineText: { color: '#C8E6C9', fontSize: 12, marginTop: 2 },
  messageList: { padding: 14, paddingBottom: 18 },
  messageRow: { width: '86%', marginBottom: 12, alignSelf: 'flex-start' },
  userRow: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 11 },
  assistantBubble: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE5EE', borderBottomLeftRadius: 4 },
  userBubble: { backgroundColor: '#078ACB', borderBottomRightRadius: 4 },
  messageText: { color: '#263238', fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFFFFF' },
  cards: { marginTop: 8, gap: 8, width: '100%' },
  richCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3F2FD',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  richCardIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  richCardContent: {
    flex: 1,
  },
  richCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#37474F',
    marginBottom: 2,
  },
  richCardHighlight: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1565C0',
    marginBottom: 2,
  },
  richCardSubText: {
    fontSize: 12,
    color: '#607D8B',
    lineHeight: 16,
  },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#BBDEFB', borderRadius: 12, padding: 12 },
  successCard: { borderColor: '#A5D6A7', backgroundColor: '#F1F8E9' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1565C0', marginBottom: 4 },
  cardDetail: { fontSize: 13, lineHeight: 19, color: '#546E7A' },
  actions: { marginTop: 7, flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  actionButton: { backgroundColor: '#E3F2FD', borderWidth: 1, borderColor: '#90CAF9', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  actionText: { color: '#0D47A1', fontSize: 13, fontWeight: '600' },
  typingRow: { marginBottom: 0 },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { color: '#607D8B', fontSize: 14 },
  suggestions: { paddingHorizontal: 12, paddingBottom: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  suggestion: { borderRadius: 18, borderWidth: 1, borderColor: '#90CAF9', backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 8 },
  suggestionText: { color: '#1565C0', fontSize: 12, fontWeight: '600' },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingBottom: Platform.OS === 'ios' ? 10 : 4,
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 4,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 96,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'web' ? 8 : 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CFD8DC',
    color: '#263238',
    backgroundColor: '#FAFAFA',
    fontSize: 14.5,
    lineHeight: 20,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#078ACB',
  },
  disabledButton: { opacity: 0.45 },
  disclaimer: {
    backgroundColor: '#FFFFFF',
    color: '#78909C',
    fontSize: 10.5,
    textAlign: 'center',
    paddingTop: 2,
    paddingBottom: 4,
  },
});

export default AIChatScreen;
