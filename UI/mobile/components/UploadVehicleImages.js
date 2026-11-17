import React, { useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { OCR_URL } from '@env';

const OCR_BASE_URL = OCR_URL || 'https://smartpark.cellvany.id.vn';

export default function UploadVehicleImages({ data, setData }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  const pick = async (field) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Quyền truy cập ảnh bị từ chối');
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
        base64: true,
      });

      if (res.canceled) return;
      const a = res.assets?.[0];
      if (!a?.uri || !a?.base64) {
        setUploadStatus({ message: 'Không thể đọc ảnh đã chọn.', type: 'error' });
        return;
      }

      const dataUrl = `data:image/jpeg;base64,${a.base64}`;

      setData(prev => {
        const next = {
          ...prev,
          [field]: a.uri,
          [`${field}File`]: { uri: a.uri, name: `${field}.jpg`, type: 'image/jpeg' },
          [`${field}Base64`]: dataUrl,
        };

        const hasAll =
          !!next.frontImageBase64 &&
          !!next.backImageBase64 &&
          !!next.plateImageBase64;

        if (hasAll && !isProcessing) {
          callOCRAPI({
            frontImage: next.frontImageBase64,
            backImage: next.backImageBase64,
            plateImage: next.plateImageBase64,
          });
        }
        return next;
      });
    } catch (err) {
      console.error('pick error:', err);
      setUploadStatus({ message: `Lỗi chọn ảnh: ${err?.message || 'unknown'}`, type: 'error' });
    }
  };

  const callOCRAPI = async (images) => {
    try {
      setIsProcessing(true);
      setUploadStatus({ message: 'Đang xử lý OCR...', type: 'info' });

      const response = await fetch(`${OCR_BASE_URL}/api/extract-vehicle-info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(images),
      });

      if (!response.ok) {
        const txt = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status}${txt ? ` - ${txt.slice(0,140)}...` : ''}`);
      }

      let result = null;
      try {
        result = await response.json();
      } catch {
        throw new Error('Phản hồi không phải JSON hợp lệ');
      }

      if (result?.success) {
        setData(prev => ({ ...prev, ...result.data }));
        const matched = !!result.data?.plateMatched;
        setUploadStatus({
          message: matched
            ? 'Xử lý thành công! Biển số khớp.'
            : 'Xử lý thành công! Biển số không khớp, vui lòng kiểm tra lại.',
          type: matched ? 'success' : 'warning',
        });
      } else {
        throw new Error(result?.error || 'OCR trả về lỗi không xác định');
      }
    } catch (e) {
      console.error('OCR API error:', e);
      setUploadStatus({
        message: `Lỗi OCR: ${e?.message || 'unknown'}`,
        type: 'error',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const manualProcess = async () => {
    const { frontImageBase64, backImageBase64, plateImageBase64 } = data || {};
    if (!frontImageBase64 || !backImageBase64 || !plateImageBase64) {
      setUploadStatus({ message: 'Vui lòng tải đủ 3 ảnh trước khi xử lý.', type: 'warning' });
      return;
    }
    await callOCRAPI({
      frontImage: frontImageBase64,
      backImage: backImageBase64,
      plateImage: plateImageBase64,
    });
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <MaterialIcons name="photo-camera" size={22} color="#667eea" />
        </View>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>Tải ảnh cà vẹt & biển số</Text>
          <Text style={styles.subtitle}>Hệ thống sẽ tự động trích xuất thông tin</Text>
        </View>
      </View>

      {uploadStatus?.message ? (
        <View style={[
          styles.alert,
          uploadStatus.type === 'success' ? styles.success :
          uploadStatus.type === 'warning' ? styles.warning :
          uploadStatus.type === 'info' ? styles.info : styles.error
        ]}>
          <View style={styles.alertIconContainer}>
            <MaterialIcons 
              name={
                uploadStatus.type === 'success' ? 'check-circle' :
                uploadStatus.type === 'warning' ? 'warning' :
                uploadStatus.type === 'info' ? 'info' : 'error'
              }
              size={20}
              color={
                uploadStatus.type === 'success' ? '#16a34a' :
                uploadStatus.type === 'warning' ? '#ca8a04' :
                uploadStatus.type === 'info' ? '#0284c7' : '#dc2626'
              }
            />
          </View>
          <Text style={styles.alertText}>{uploadStatus.message}</Text>
          <Pressable onPress={() => setUploadStatus(null)} hitSlop={10}>
            <MaterialIcons name="close" size={20} color="#6B7280" />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.uploadSection}>
        <ImageUploadCard 
          title="Mặt trước cà vẹt"
          description="Chụp rõ mặt trước giấy đăng ký xe"
          uri={data?.frontImage}
          onPick={() => pick('frontImage')}
          icon="credit-card"
        />
        
        <ImageUploadCard 
          title="Mặt sau cà vẹt"
          description="Chụp rõ mặt sau giấy đăng ký xe"
          uri={data?.backImage}
          onPick={() => pick('backImage')}
          icon="flip-to-back"
        />
        
        <ImageUploadCard 
          title="Biển số xe"
          description="Chụp rõ biển số của xe máy"
          uri={data?.plateImage}
          onPick={() => pick('plateImage')}
          icon="pin"
        />
      </View>

      {/* OCR Processing Button */}
      <View style={styles.actionSection}>
        <View style={styles.infoBox}>
          <MaterialIcons name="auto-awesome" size={18} color="#667eea" />
          <Text style={styles.infoText}>
            Hệ thống sẽ tự động xử lý khi đủ 3 ảnh
          </Text>
        </View>

        <Pressable 
          style={[styles.ocrButton, isProcessing && styles.ocrButtonDisabled]} 
          onPress={manualProcess} 
          disabled={isProcessing}
        >
          {isProcessing ? (
            <>
              <ActivityIndicator color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.ocrButtonText}>Đang xử lý OCR...</Text>
            </>
          ) : (
            <>
              <MaterialIcons name="refresh" size={22} color="white" />
              <Text style={styles.ocrButtonText}>Xử lý lại OCR</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function ImageUploadCard({ title, description, uri, onPick, icon }) {
  return (
    <View style={styles.imageCard}>
      <View style={styles.imageCardHeader}>
        <View style={styles.imageCardIconContainer}>
          <MaterialIcons name={icon} size={20} color="#667eea" />
        </View>
        <View style={styles.imageCardHeaderText}>
          <Text style={styles.imageCardTitle}>{title}</Text>
          <Text style={styles.imageCardDescription}>{description}</Text>
        </View>
      </View>
      
      {uri ? (
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri }} style={styles.imagePreview} />
          <View style={styles.imageOverlay}>
            <Pressable style={styles.changeImageButton} onPress={onPick}>
              <MaterialIcons name="edit" size={18} color="white" />
              <Text style={styles.changeImageText}>Đổi ảnh</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={styles.uploadButton} onPress={onPick}>
          <View style={styles.uploadIconContainer}>
            <MaterialIcons name="add-photo-alternate" size={32} color="#667eea" />
          </View>
          <Text style={styles.uploadButtonText}>Chọn ảnh từ thư viện</Text>
          <Text style={styles.uploadButtonSubtext}>Định dạng: JPG, PNG • Tối đa 10MB</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    padding: 20, 
    backgroundColor: '#fff', 
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#1A1A2E',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#8F92A1',
    lineHeight: 18,
  },
  alert: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 14, 
    borderRadius: 12, 
    marginBottom: 20,
  },
  alertIconContainer: {
    marginRight: 12,
  },
  alertText: { 
    color: '#1A1A2E', 
    flex: 1, 
    fontSize: 13,
    lineHeight: 18,
  },
  success: { backgroundColor: '#DCFCE7' },
  warning: { backgroundColor: '#FEF9C3' },
  info: { backgroundColor: '#E0F2FE' },
  error: { backgroundColor: '#FEE2E2' },
  uploadSection: {
    gap: 16,
  },
  imageCard: {
    backgroundColor: '#F8F9FD',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  imageCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  imageCardIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  imageCardHeaderText: {
    flex: 1,
  },
  imageCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 2,
  },
  imageCardDescription: {
    fontSize: 12,
    color: '#8F92A1',
  },
  imagePreviewContainer: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 180,
    backgroundColor: '#E5E7EB',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 12,
    alignItems: 'center',
  },
  changeImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(102, 126, 234, 0.9)',
    borderRadius: 8,
  },
  changeImageText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '600',
    color: 'white',
  },
  uploadButton: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  uploadIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
    marginBottom: 4,
  },
  uploadButtonSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  actionSection: {
    marginTop: 20,
    gap: 12,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    padding: 12,
    borderRadius: 10,
  },
  infoText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#667eea',
    fontWeight: '600',
    flex: 1,
  },
  ocrButton: {
    backgroundColor: '#667eea',
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  ocrButtonDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
    elevation: 0,
  },
  ocrButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
    letterSpacing: 0.3,
  },
});
