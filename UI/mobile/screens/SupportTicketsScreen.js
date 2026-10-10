import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { getSupportTickets, createSupportTicket, cancelSupportTicket } from '../services/chatServices';

const CATEGORIES = [
  { id: 'EWALLET', label: 'Ví điện tử', icon: 'account-balance-wallet' },
  { id: 'PLATE_RECOGNITION', label: 'Biển số xe', icon: 'linked-camera' },
  { id: 'RFID', label: 'Thẻ RFID', icon: 'badge' },
  { id: 'PARKING_HISTORY', label: 'Lịch sử xe', icon: 'history' },
  { id: 'VEHICLE', label: 'Phương tiện', icon: 'two-wheeler' },
  { id: 'OTHER', label: 'Khác', icon: 'more-horiz' },
];

const SupportTicketsScreen = ({ navigation }) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Modal create
  const [showModal, setShowModal] = useState(false);
  const [selectedCat, setSelectedCat] = useState('EWALLET');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTickets = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await getSupportTickets();
      const rawList = res?.data?.DT || (Array.isArray(res?.data) ? res.data : []);
      if (Array.isArray(rawList)) {
        setTickets(rawList);
      } else {
        setTickets([]);
      }
    } catch (error) {
      console.log('Error loading support tickets on mobile:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách phiếu hỗ trợ.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleCreate = async () => {
    if (!description.trim() || description.length < 5) {
      Alert.alert('Thông báo', 'Nội dung mô tả sự cố phải có ít nhất 5 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createSupportTicket(selectedCat, description);
      if (res && res.ok) {
        Alert.alert('Thành công', 'Đã gửi phiếu hỗ trợ thành công. Ban quản trị sẽ phản hồi sớm!');
        setShowModal(false);
        setDescription('');
        setSelectedCat('EWALLET');
        fetchTickets();
      } else {
        Alert.alert('Thất bại', res?.message || 'Không thể tạo phiếu hỗ trợ lúc này.');
      }
    } catch (err) {
      console.log('Error creating ticket:', err);
      Alert.alert('Lỗi', 'Lỗi kết nối khi gửi phiếu hỗ trợ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = (ticketCode) => {
    Alert.alert(
      'Xác nhận hủy',
      `Bạn có chắc chắn muốn hủy phiếu hỗ trợ ${ticketCode}?`,
      [
        { text: 'Bỏ qua', style: 'cancel' },
        {
          text: 'Hủy phiếu',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await cancelSupportTicket(ticketCode);
              if (res && res.ok) {
                Alert.alert('Đã hủy', 'Đã hủy phiếu hỗ trợ thành công.');
                fetchTickets();
              } else {
                Alert.alert('Lỗi', res?.message || 'Không thể hủy phiếu hỗ trợ.');
              }
            } catch (err) {
              Alert.alert('Lỗi', 'Lỗi kết nối khi hủy phiếu.');
            }
          },
        },
      ]
    );
  };

  const filteredTickets = tickets.filter((t) => {
    if (filterStatus === 'ALL') return true;
    const isPending = !t.status || t.status === 'PENDING' || t.status === 'OPEN';
    if (filterStatus === 'PENDING') return isPending;
    return t.status === filterStatus;
  });

  const getStatusInfo = (st) => {
    if (st === 'RESOLVED' || st === 'CLOSED') {
      return { label: 'Đã xử lý', color: '#15803d', bg: '#dcfce7', dot: '#16a34a' };
    }
    if (st === 'REJECTED') {
      return { label: 'Từ chối', color: '#b91c1c', bg: '#fee2e2', dot: '#dc2626' };
    }
    if (st === 'CANCELLED') {
      return { label: 'Đã hủy', color: '#475569', bg: '#f1f5f9', dot: '#94a3b8' };
    }
    return { label: 'Chờ xử lý', color: '#b45309', bg: '#fef3c7', dot: '#d97706' };
  };

  const renderTicketItem = ({ item }) => {
    const isPending = !item.status || item.status === 'PENDING' || item.status === 'OPEN';
    const stInfo = getStatusInfo(item.status);
    const catObj = CATEGORIES.find((c) => c.id === item.category) || { label: item.category || 'Khác', icon: 'help-outline' };

    return (
      <View style={styles.ticketCard}>
        <View style={styles.cardHeader}>
          <View style={styles.codeBadge}>
            <Text style={styles.codeText}>{item.ticketCode}</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: stInfo.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: stInfo.dot }]} />
            <Text style={[styles.statusText, { color: stInfo.color }]}>{stInfo.label}</Text>
          </View>
        </View>

        <View style={styles.categoryRow}>
          <MaterialIcons name={catObj.icon} size={16} color="#2563eb" />
          <Text style={styles.categoryText}>{catObj.label}</Text>
        </View>

        <Text style={styles.descriptionText}>{item.description}</Text>

        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>
            {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : '-'}
          </Text>
          {isPending && (
            <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item.ticketCode)}>
              <Ionicons name="close-circle-outline" size={16} color="#dc2626" />
              <Text style={styles.cancelBtnText}>Hủy phiếu</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0B3C7B" />
      {/* Header */}
      <LinearGradient colors={['#0B3C7B', '#1565C0', '#1D4ED8']} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Phiếu Hỗ Trợ Dịch Vụ</Text>
        <TouchableOpacity style={styles.addHeaderBtn} onPress={() => setShowModal(true)}>
          <Ionicons name="add" size={26} color="white" />
        </TouchableOpacity>
      </LinearGradient>

      <View style={styles.container}>
        {/* Filter Tabs */}
        <View style={styles.filterBar}>
          {[
            { label: 'Tất cả', val: 'ALL' },
            { label: 'Chờ xử lý', val: 'PENDING' },
            { label: 'Đã xử lý', val: 'RESOLVED' },
            { label: 'Từ chối', val: 'REJECTED' },
            { label: 'Đã hủy', val: 'CANCELLED' },
          ].map((item) => (
            <TouchableOpacity
              key={item.val}
              style={[styles.filterChip, filterStatus === item.val && styles.filterChipActive]}
              onPress={() => setFilterStatus(item.val)}
            >
              <Text style={[styles.filterChipText, filterStatus === item.val && styles.filterChipTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.centerLoading}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Đang tải phiếu hỗ trợ...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredTickets}
            renderItem={renderTicketItem}
            keyExtractor={(item, index) => item.ticketCode || String(index)}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchTickets} colors={['#2563eb']} />}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialIcons name="inbox" size={50} color="#94a3b8" />
                <Text style={styles.emptyText}>Chưa có phiếu hỗ trợ nào</Text>
              </View>
            }
          />
        )}
      </View>

      {/* Modal Create Ticket */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tạo Phiếu Hỗ Trợ Mới</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Danh mục sự cố</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.catCard, selectedCat === c.id && styles.catCardActive]}
                  onPress={() => setSelectedCat(c.id)}
                >
                  <MaterialIcons name={c.icon} size={20} color={selectedCat === c.id ? '#ffffff' : '#2563eb'} />
                  <Text style={[styles.catText, selectedCat === c.id && styles.catTextActive]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Mô tả chi tiết sự cố</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Mô tả sự cố bạn đang gặp phải..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.modalCancelText}>Hủy bỏ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSubmitBtn} onPress={handleCreate} disabled={submitting}>
                {submitting ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.modalSubmitText}>Gửi Phiếu</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B3C7B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  backBtn: {
    padding: 4,
  },
  addHeaderBtn: {
    padding: 4,
  },
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  filterChipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 14,
  },
  ticketCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  codeBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  codeText: {
    fontFamily: 'monospace',
    fontWeight: 'bold',
    color: '#1d4ed8',
    fontSize: 13,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  descriptionText: {
    fontSize: 14,
    color: '#1e293b',
    lineHeight: 20,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  dateText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#fca5a5',
    backgroundColor: '#fef2f2',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#dc2626',
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#64748b',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    marginTop: 10,
    fontSize: 15,
    color: '#94a3b8',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  catCard: {
    width: '31%',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 4,
  },
  catCardActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  catText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  catTextActive: {
    color: '#ffffff',
  },
  textArea: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#0f172a',
    textAlignVertical: 'top',
    minHeight: 90,
    marginBottom: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  modalCancelText: {
    fontWeight: '600',
    color: '#475569',
  },
  modalSubmitBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  modalSubmitText: {
    fontWeight: 'bold',
    color: '#ffffff',
  },
});

export default SupportTicketsScreen;
