import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, Pressable, Modal, ScrollView, StyleSheet,
  FlatList, Image, ActivityIndicator, Alert, RefreshControl, StatusBar,
  TouchableOpacity, TextInput
} from 'react-native';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { getAllVehicles, updateVehicle, deleteVehicle } from '../services/userServices';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL } from '@env';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';

function formatDate(dateString) {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function UserVehicleInfoScreen() {
  const navigation = useNavigation();
  const user = useSelector((state) => state.user);
  const [data, setData] = useState({ vehicles: [] });
  const [loading, setLoading] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  
  // States for inline editing & deleting
  const [isEditing, setIsEditing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [editForm, setEditForm] = useState({
    ownerName: '',
    brand: '',
    modelCode: '',
    color: '',
    capacity: '',
    engineNumber: '',
    chassisNumber: '',
    issuingAuthority: '',
    address: ''
  });

  const load = useCallback(async () => {
    const userCode =
      user?.userData?.userData?.userCode ||
      user?.userData?.userCode ||
      user?.account?.userCode ||
      user?.userCode;

    if (!userCode) {
      console.log('User code not found:', userCode);
      Alert.alert('Lỗi', 'Không tìm thấy mã người dùng (userCode).');
      return;
    }
    try {
      setLoading(true);
      const response = await getAllVehicles(userCode);
      if (response?.ok) {
        const vehicles = Array.isArray(response?.data)
          ? response.data
          : (response?.data?.vehicles ?? []);
        setData({ vehicles: vehicles });
      } else if (Array.isArray(response)) {
        setData({ vehicles: response });
      } else {
        Alert.alert('Lỗi', response?.message || 'Không lấy được danh sách phương tiện');
      }
    } catch (e) {
      console.error('getAllVehicles error', e);
      Alert.alert('Lỗi', 'Lỗi khi lấy danh sách phương tiện');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const handleOpenModal = (vehicle) => {
    setSelectedVehicle(vehicle);
    setIsEditing(false);
  };

  const handleStartEdit = () => {
    if (!selectedVehicle) return;
    setEditForm({
      ownerName: selectedVehicle.ownerName || '',
      brand: selectedVehicle.brand || '',
      modelCode: selectedVehicle.modelCode || '',
      color: selectedVehicle.color || '',
      capacity: selectedVehicle.capacity ? String(selectedVehicle.capacity) : '',
      engineNumber: selectedVehicle.engineNumber || '',
      chassisNumber: selectedVehicle.chassisNumber || '',
      issuingAuthority: selectedVehicle.issuingAuthority || '',
      address: selectedVehicle.address || ''
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    const userCode = user?.userData?.userData?.userCode;
    const vehicleId = selectedVehicle?._id || selectedVehicle?.id;
    if (!userCode || !vehicleId) {
      Alert.alert('Lỗi', 'Không xác định được thông tin phương tiện.');
      return;
    }

    try {
      setActionLoading(true);
      const res = await updateVehicle(userCode, vehicleId, editForm);
      if (res?.ok) {
        Alert.alert('Thành công', 'Đã cập nhật thông tin phương tiện.');
        setIsEditing(false);
        setSelectedVehicle((prev) => ({ ...prev, ...editForm }));
        load();
      } else {
        Alert.alert('Lỗi', res?.message || 'Không thể cập nhật phương tiện.');
      }
    } catch (err) {
      console.error('Update vehicle err', err);
      Alert.alert('Lỗi', 'Cập nhật phương tiện thất bại.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteVehicle = async () => {
    const userCode = user?.userData?.userData?.userCode;
    const vehicleId = selectedVehicle?._id || selectedVehicle?.id;
    if (!userCode || !vehicleId) return;

    Alert.alert(
      'Xác nhận xóa',
      `Bạn có chắc chắn muốn xóa phương tiện biển số "${selectedVehicle?.licensePlate}" không?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa ngay',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(true);
              const res = await deleteVehicle(userCode, vehicleId);
              if (res?.ok) {
                Alert.alert('Thành công', 'Đã xóa phương tiện.');
                setSelectedVehicle(null);
                setIsEditing(false);
                load();
              } else {
                Alert.alert('Lỗi', res?.message || 'Không thể xóa phương tiện.');
              }
            } catch (err) {
              console.error('Delete vehicle err', err);
              Alert.alert('Lỗi', 'Xóa phương tiện thất bại.');
            } finally {
              setActionLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }) => (
    <Pressable
      onPress={() => handleOpenModal(item)}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBadge}>
          <FontAwesome5 name="motorcycle" size={22} color="#1565C0" />
        </View>
        <View style={styles.cardHeaderText}>
          <Text style={styles.cardBrand} numberOfLines={1}>
            {item.brand || 'Không rõ nhãn hiệu'}
          </Text>
          <Text style={styles.cardSubtext}>{item.modelCode || 'Mã loại'}</Text>
        </View>
      </View>
      
      <View style={styles.divider} />
      
      <View style={styles.cardContent}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Biển số</Text>
          <Text style={styles.infoValue}>{item.licensePlate || '-'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Chủ xe</Text>
          <Text style={styles.infoValue} numberOfLines={1}>{item.ownerName || '-'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Màu sơn</Text>
          <Text style={styles.infoValue}>{item.color || '-'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Thẻ RFID</Text>
          <Text style={[styles.infoValue, { color: '#1565C0', fontWeight: '700' }]}>{user?.userData?.userData?.rfidCard || 'F464DE00'}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={[styles.statusBadge, item.status === 'active' ? styles.statusActive : styles.statusInactive]}>
          <Text style={styles.statusText}>
            {item.status === 'active' ? 'Hoạt động' : 'Không hoạt động'}
          </Text>
        </View>
        <Text style={styles.viewDetails}>Xem chi tiết →</Text>
      </View>
    </Pressable>
  );

  const makeAbsoluteUrl = (u) => {
    if (!u) return '';
    if (/^http?:\/\//i.test(u)) return u;
    const BASE = (API_URL && API_URL !== 'undefined') ? API_URL : 'https://smartpark.cellvany.id.vn';
    return `${BASE}${u.startsWith('/') ? '' : '/'}${u}`;
  };

  const vehicles = data?.vehicles || [];
  const isEmpty = !loading && vehicles.length === 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Phương tiện của tôi</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>

      <Pressable
        style={({ pressed }) => [
          styles.addButton,
          pressed && styles.addButtonPressed
        ]}
        onPress={() => navigation.navigate('UserRegisterVehicle')}
      >
        <Ionicons name="add-circle-outline" size={20} color="white" style={{ marginRight: 6 }} />
        <Text style={styles.addButtonText}>Đăng ký phương tiện mới</Text>
      </Pressable>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1565C0" />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      ) : isEmpty ? (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="directions-car" size={60} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Chưa có phương tiện</Text>
          <Text style={styles.emptyText}>Bạn chưa đăng ký phương tiện nào</Text>
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => String(item._id ?? item.id ?? Math.random())}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={load} colors={['#1565C0']} />
          }
        />
      )}

      {/* Vehicle Detail & Inline Edit Modal */}
      <Modal 
        visible={!!selectedVehicle} 
        transparent 
        animationType="slide" 
        onRequestClose={() => {
          setSelectedVehicle(null);
          setIsEditing(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />
            
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {isEditing ? 'Chỉnh sửa phương tiện' : 'Chi tiết phương tiện'}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {selectedVehicle?.licensePlate || 'N/A'}
                </Text>
              </View>
              <Pressable 
                onPress={() => {
                  setSelectedVehicle(null);
                  setIsEditing(false);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={20} color="#64748b" />
              </Pressable>
            </View>

            <ScrollView 
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.section}>
                <View style={styles.sectionHeaderTitle}>
                  <MaterialIcons name="article" size={18} color="#1565C0" />
                  <Text style={styles.sectionTitle}>Thông tin chung</Text>
                </View>
                <View style={styles.sectionContent}>
                  {isEditing ? (
                    <>
                      <EditInputRow 
                        label="Chủ sở hữu" 
                        value={editForm.ownerName} 
                        onChangeText={(t) => setEditForm({ ...editForm, ownerName: t })} 
                      />
                      <EditInputRow 
                        label="Địa chỉ" 
                        value={editForm.address} 
                        onChangeText={(t) => setEditForm({ ...editForm, address: t })} 
                      />
                      <DetailRow label="Biển số (Không đổi)" value={selectedVehicle?.licensePlate} />
                    </>
                  ) : (
                    <>
                      <DetailRow label="Chủ sở hữu" value={selectedVehicle?.ownerName} />
                      <DetailRow label="Địa chỉ" value={selectedVehicle?.address} />
                      <DetailRow label="Biển số" value={selectedVehicle?.licensePlate} />
                      <DetailRow label="Thẻ RFID liên kết" value={user?.userData?.userData?.rfidCard || 'F464DE00'} />
                      <DetailRow 
                        label="Trạng thái" 
                        value={selectedVehicle?.status === 'active' ? 'Hoạt động' : 'Không hoạt động'} 
                      />
                    </>
                  )}
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeaderTitle}>
                  <MaterialIcons name="build" size={18} color="#1565C0" />
                  <Text style={styles.sectionTitle}>Thông số kỹ thuật</Text>
                </View>
                <View style={styles.sectionContent}>
                  {isEditing ? (
                    <>
                      <EditInputRow 
                        label="Nhãn hiệu" 
                        value={editForm.brand} 
                        onChangeText={(t) => setEditForm({ ...editForm, brand: t })} 
                      />
                      <EditInputRow 
                        label="Số loại" 
                        value={editForm.modelCode} 
                        onChangeText={(t) => setEditForm({ ...editForm, modelCode: t })} 
                      />
                      <EditInputRow 
                        label="Màu sơn" 
                        value={editForm.color} 
                        onChangeText={(t) => setEditForm({ ...editForm, color: t })} 
                      />
                      <EditInputRow 
                        label="Dung tích (cc)" 
                        value={editForm.capacity} 
                        keyboardType="numeric"
                        onChangeText={(t) => setEditForm({ ...editForm, capacity: t })} 
                      />
                      <EditInputRow 
                        label="Số máy" 
                        value={editForm.engineNumber} 
                        onChangeText={(t) => setEditForm({ ...editForm, engineNumber: t })} 
                      />
                      <EditInputRow 
                        label="Số khung" 
                        value={editForm.chassisNumber} 
                        onChangeText={(t) => setEditForm({ ...editForm, chassisNumber: t })} 
                      />
                    </>
                  ) : (
                    <>
                      <DetailRow label="Nhãn hiệu" value={selectedVehicle?.brand} />
                      <DetailRow label="Số loại" value={selectedVehicle?.modelCode} />
                      <DetailRow label="Màu sơn" value={selectedVehicle?.color} />
                      <DetailRow 
                        label="Dung tích" 
                        value={selectedVehicle?.capacity ? `${selectedVehicle.capacity} cc` : '—'} 
                      />
                      <DetailRow label="Số máy" value={selectedVehicle?.engineNumber} />
                      <DetailRow label="Số khung" value={selectedVehicle?.chassisNumber} />
                    </>
                  )}
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeaderTitle}>
                  <MaterialIcons name="assignment" size={18} color="#1565C0" />
                  <Text style={styles.sectionTitle}>Thông tin đăng ký</Text>
                </View>
                <View style={styles.sectionContent}>
                  {isEditing ? (
                    <EditInputRow 
                      label="Cơ quan cấp" 
                      value={editForm.issuingAuthority} 
                      onChangeText={(t) => setEditForm({ ...editForm, issuingAuthority: t })} 
                    />
                  ) : (
                    <>
                      <DetailRow 
                        label="Ngày ĐK lần đầu" 
                        value={formatDate(selectedVehicle?.firstRegistrationDate)} 
                      />
                      <DetailRow label="Cơ quan cấp" value={selectedVehicle?.issuingAuthority} />
                      <DetailRow label="Ngày cấp" value={formatDate(selectedVehicle?.issuedDate)} />
                      <DetailRow label="Ngày đăng ký" value={formatDate(selectedVehicle?.registrationDate)} />
                    </>
                  )}
                </View>
              </View>

              {selectedVehicle?.url && selectedVehicle.url.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderTitle}>
                    <MaterialIcons name="photo-camera" size={18} color="#1565C0" />
                    <Text style={styles.sectionTitle}>Ảnh đăng ký</Text>
                  </View>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.imageGallery}
                  >
                    {selectedVehicle.url.map((u, idx) => {
                      const uri = makeAbsoluteUrl(u);
                      return (
                        <View key={`${idx}-${uri}`} style={styles.imageWrapper}>
                          <Image
                            source={{ uri }}
                            style={styles.galleryImage}
                            onError={(e) => console.log('Image error:', uri, e?.nativeEvent)}
                          />
                        </View>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              {isEditing ? (
                <View style={styles.actionButtonGroup}>
                  <Pressable 
                    style={[styles.btnCancel]}
                    onPress={() => setIsEditing(false)}
                    disabled={actionLoading}
                  >
                    <Text style={styles.btnCancelText}>Hủy</Text>
                  </Pressable>

                  <Pressable 
                    style={[styles.btnSave]}
                    onPress={handleSaveEdit}
                    disabled={actionLoading}
                  >
                    {actionLoading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle-outline" size={16} color="white" style={{ marginRight: 4 }} />
                        <Text style={styles.btnSaveText}>Lưu thay đổi</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              ) : (
                <View style={styles.actionButtonGroup}>
                  <Pressable 
                    style={[styles.btnDelete]}
                    onPress={handleDeleteVehicle}
                    disabled={actionLoading}
                  >
                    <Ionicons name="trash-outline" size={16} color="#ef4444" style={{ marginRight: 4 }} />
                    <Text style={styles.btnDeleteText}>Xóa xe</Text>
                  </Pressable>

                  <Pressable 
                    style={[styles.btnEdit]}
                    onPress={handleStartEdit}
                    disabled={actionLoading}
                  >
                    <Ionicons name="create-outline" size={16} color="white" style={{ marginRight: 4 }} />
                    <Text style={styles.btnEditText}>Chỉnh sửa</Text>
                  </Pressable>

                  <Pressable 
                    style={[styles.btnClose]}
                    onPress={() => setSelectedVehicle(null)}
                  >
                    <Text style={styles.btnCloseText}>Đóng</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>
      </View>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || '—'}</Text>
    </View>
  );
}

function EditInputRow({ label, value, onChangeText, keyboardType = 'default' }) {
  return (
    <View style={styles.editInputRow}>
      <Text style={styles.editInputLabel}>{label}</Text>
      <TextInput
        style={styles.editTextInput}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholderTextColor="#94a3b8"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1565C0',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1565C0',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 2,
  },
  addButtonPressed: {
    backgroundColor: '#0d47a1',
    transform: [{ scale: 0.98 }],
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 12,
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardPressed: {
    transform: [{ scale: 0.99 }],
    borderColor: '#1565C0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardBrand: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  cardSubtext: {
    fontSize: 13,
    color: '#64748b',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  cardContent: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusActive: {
    backgroundColor: '#ecfdf5',
  },
  statusInactive: {
    backgroundColor: '#f1f5f9',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10b981',
  },
  viewDetails: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1565C0',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#1565C0',
    fontWeight: '600',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    maxHeight: '70%',
  },
  section: {
    marginTop: 16,
    marginHorizontal: 20,
  },
  sectionHeaderTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  sectionContent: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '600',
    flex: 1.2,
    textAlign: 'right',
  },
  editInputRow: {
    flexDirection: 'column',
    gap: 4,
  },
  editInputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  editTextInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0f172a',
  },
  imageGallery: {
    paddingVertical: 8,
    gap: 12,
  },
  imageWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  galleryImage: {
    width: 240,
    height: 160,
    backgroundColor: '#f1f5f9',
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  btnDelete: {
    flexDirection: 'row',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDeleteText: {
    color: '#ef4444',
    fontWeight: '700',
    fontSize: 14,
  },
  btnEdit: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#1565C0',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnEditText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  btnClose: {
    backgroundColor: '#e2e8f0',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCloseText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 14,
  },
  btnCancel: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancelText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 14,
  },
  btnSave: {
    flex: 2,
    flexDirection: 'row',
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSaveText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
});
