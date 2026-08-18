import React, { useState } from 'react';
import { View, Text, Pressable, Modal, ScrollView, StyleSheet, StatusBar, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import ManualVehicleForm from '../components/ManualVehicleForm';
import UploadVehicleImages from '../components/UploadVehicleImages';
import { Ionicons } from '@expo/vector-icons';

export default function UserRegisterVehicleScreen() {
  const navigation = useNavigation();
  const [mode, setMode] = useState(null);
  const [formData, setFormData] = useState({});
  const [showModal, setShowModal] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header với nút back */}
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Đăng ký phương tiện</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Card chọn chế độ */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Chọn phương thức</Text>
          <Text style={styles.cardDescription}>
            Bạn có thể tải lên ảnh đăng ký hoặc nhập thông tin thủ công
          </Text>

          <View style={styles.modeContainer}>
            <Pressable
              onPress={() => setMode('upload')}
              style={({ pressed }) => [
                styles.modeCard,
                mode === 'upload' && styles.modeCardActive,
                pressed && styles.modeCardPressed
              ]}
            >
              <View style={[
                styles.modeIcon,
                mode === 'upload' && styles.modeIconActive
              ]}>
                <Ionicons name="camera-outline" size={24} color={mode === 'upload' ? '#1565C0' : '#64748b'} />
              </View>
              <Text style={[
                styles.modeTitle,
                mode === 'upload' && styles.modeTitleActive
              ]}>
                Tải ảnh cà-vẹt
              </Text>
              <Text style={[
                styles.modeDescription,
                mode === 'upload' && styles.modeDescriptionActive
              ]}>
                Tải ảnh giấy đăng ký xe
              </Text>
              {mode === 'upload' && (
                <View style={styles.checkBadge}>
                  <Ionicons name="checkmark" size={14} color="white" />
                </View>
              )}
            </Pressable>

            <Pressable
              onPress={() => setMode('manual')}
              style={({ pressed }) => [
                styles.modeCard,
                mode === 'manual' && styles.modeCardActive,
                pressed && styles.modeCardPressed
              ]}
            >
              <View style={[
                styles.modeIcon,
                mode === 'manual' && styles.modeIconActive
              ]}>
                <Ionicons name="create-outline" size={24} color={mode === 'manual' ? '#1565C0' : '#64748b'} />
              </View>
              <Text style={[
                styles.modeTitle,
                mode === 'manual' && styles.modeTitleActive
              ]}>
                Nhập thủ công
              </Text>
              <Text style={[
                styles.modeDescription,
                mode === 'manual' && styles.modeDescriptionActive
              ]}>
                Điền thông tin trực tiếp
              </Text>
              {mode === 'manual' && (
                <View style={styles.checkBadge}>
                  <Ionicons name="checkmark" size={14} color="white" />
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {/* Component con */}
        {mode === 'upload' && (
          <View style={styles.formCard}>
            <UploadVehicleImages data={formData} setData={setFormData} />
          </View>
        )}
        
        {mode === 'manual' && (
          <View style={styles.formCard}>
            <ManualVehicleForm data={formData} setData={setFormData} />
          </View>
        )}
      </ScrollView>

      {/* Modal xác nhận */}
      <Modal 
        visible={showModal} 
        animationType="slide" 
        transparent 
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />
            
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Xác nhận thông tin</Text>
                <Text style={styles.modalSubtitle}>Kiểm tra lại trước khi hoàn tất</Text>
              </View>
              <Pressable 
                onPress={() => setShowModal(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView 
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.jsonContainer}>
                <Text style={styles.jsonLabel}>📋 Dữ liệu đăng ký</Text>
                <View style={styles.jsonBox}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <Text selectable style={styles.jsonText}>
                      {JSON.stringify(formData, null, 2)}
                    </Text>
                  </ScrollView>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable 
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.cancelButtonPressed
                ]}
                onPress={() => setShowModal(false)}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.confirmButton,
                  pressed && styles.confirmButtonPressed
                ]}
                onPress={() => {
                  setShowModal(false);
                  // TODO: gọi API hoàn tất đăng ký ở đây
                  alert('✅ Đăng ký thành công!');
                }}
              >
                <Text style={styles.confirmButtonText}>✓ Xác nhận</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      </View>
    </SafeAreaView>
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
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  backButtonText: {
    fontSize: 24,
    color: '#0f172a',
    fontWeight: '600',
  },
  headerContent: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 20,
    lineHeight: 20,
  },
  modeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  modeCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  modeCardActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#3b82f6',
  },
  modeCardPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  modeIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modeIconActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#93c5fd',
  },
  modeEmoji: {
    fontSize: 32,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
    textAlign: 'center',
  },
  modeTitleActive: {
    color: '#1e40af',
  },
  modeDescription: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 16,
  },
  modeDescriptionActive: {
    color: '#3b82f6',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: 34,
  },
  modalHandle: {
    width: 40,
    height: 5,
    backgroundColor: '#cbd5e1',
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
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
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#64748b',
    fontWeight: '600',
  },
  modalBody: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  jsonContainer: {
    marginBottom: 16,
  },
  jsonLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  jsonBox: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  jsonText: {
    fontFamily: 'Courier',
    fontSize: 12,
    color: '#22c55e',
    lineHeight: 18,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  cancelButtonPressed: {
    backgroundColor: '#e2e8f0',
    transform: [{ scale: 0.98 }],
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  confirmButton: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmButtonPressed: {
    backgroundColor: '#2563eb',
    transform: [{ scale: 0.98 }],
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});