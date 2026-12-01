import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Share,
  Alert,
  Modal,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getParkingEvidence } from '../services/userServices';

const ParkingHistoryDetailScreen = ({ route, navigation }) => {
  const { parkingRecord = {} } = route.params || {};

  // Trạng thái modal Báo cáo sự cố
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReason, setSelectedReason] = useState('Cước phí bị trừ sai lệch');
  const [reportNote, setReportNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  // Trạng thái hình ảnh minh chứng đối soát (AWS S3)
  const [evidence, setEvidence] = useState(null);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);

  const ticketRef = parkingRecord.ref || parkingRecord.detail?.ref;

  useEffect(() => {
    if (ticketRef) {
      loadEvidence(ticketRef);
    }
  }, [ticketRef]);

  const loadEvidence = async (ref) => {
    setEvidenceLoading(true);
    setEvidenceError('');
    try {
      const res = await getParkingEvidence(ref);
      if (res?.EC === 1 && res?.DT) {
        setEvidence(res.DT);
      } else {
        setEvidenceError(res?.EM || 'Chưa có ảnh minh chứng cho lượt xe này.');
      }
    } catch (err) {
      setEvidenceError('Không thể tải ảnh minh chứng.');
    } finally {
      setEvidenceLoading(false);
    }
  };

  // Format số tiền VNĐ
  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) return '0 đ';
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
  };

  // Hiển thị biểu tượng cho loại phương tiện
  const getVehicleIcon = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('car') || t.includes('ô tô') || t.includes('oto')) {
      return <FontAwesome5 name="car" size={22} color="#1565C0" />;
    }
    if (t.includes('bicycle') || t.includes('xe đạp')) {
      return <FontAwesome5 name="bicycle" size={22} color="#1565C0" />;
    }
    return <FontAwesome5 name="motorcycle" size={22} color="#1565C0" />;
  };

  // Hiển thị màu cho trạng thái
  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#2E7D32';
      case 'ongoing':
      case 'parking':
        return '#F57C00';
      default:
        return '#2E7D32';
    }
  };

  // Hiển thị text cho trạng thái
  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Hoàn thành';
      case 'ongoing':
      case 'parking':
        return 'Đang gửi';
      default:
        return 'Hoàn thành';
    }
  };

  // Chia sẻ thông tin giao dịch
  const handleShare = async () => {
    try {
      const message = `
        Thông tin phiên gửi xe:
        - Biển số: ${parkingRecord.vehiclePlate || 'N/A'}
        - Bãi đỗ: ${parkingRecord.location || parkingRecord.parkingLot || 'SmartPark'}
        - Thời gian vào: ${parkingRecord.timeIn || parkingRecord.checkInTime || 'N/A'}
        - Thời gian ra: ${parkingRecord.timeOut || parkingRecord.checkOutTime || 'Đang gửi'}
        - Thời gian đỗ: ${parkingRecord.duration || 'N/A'}
        - Cước phí: ${formatCurrency(parkingRecord.fee !== undefined ? parkingRecord.fee : parkingRecord.cost)}
      `;
      
      await Share.share({
        message,
        title: 'Chi tiết phiên gửi xe SmartPark',
      });
    } catch (error) {
      Alert.alert('Thông báo', 'Không thể chia sẻ thông tin');
    }
  };

  const handleOpenReport = () => {
    setReportSuccess(false);
    setReportNote('');
    setSelectedReason('Cước phí bị trừ sai lệch');
    setReportModalVisible(true);
  };

  const handleSubmitReport = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setReportSuccess(true);
      setTimeout(() => {
        setReportModalVisible(false);
        setReportSuccess(false);
        Alert.alert(
          'Đã gửi khiếu nại',
          `Báo cáo về phiên gửi xe (${parkingRecord.vehiclePlate || 'Phương tiện'}) đã được ghi nhận. Ban Quản trị sẽ đối chiếu camera và hoàn tiền lại ví SmartPark nếu cước phí có sai lệch.`
        );
      }, 1200);
    }, 600);
  };

  const handleGoBack = () => {
    if (navigation && navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main');
    }
  };

  const isCompleted = parkingRecord.status !== 'parking' && parkingRecord.status !== 'ongoing';
  const feeAmount = parkingRecord.fee !== undefined ? parkingRecord.fee : (parkingRecord.cost !== undefined ? parkingRecord.cost : 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerIconBtn} onPress={handleGoBack}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết phiên gửi xe</Text>
        <TouchableOpacity style={styles.headerIconBtn} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.container}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* Status Badge */}
          <View style={styles.statusContainer}>
            <View style={[styles.statusBadge, { backgroundColor: isCompleted ? '#E8F5E9' : '#FFF3E0' }]}>
              <View style={[styles.statusDot, { backgroundColor: isCompleted ? '#2E7D32' : '#F57C00' }]} />
              <Text style={[styles.statusText, { color: isCompleted ? '#2E7D32' : '#F57C00' }]}>
                {getStatusText(parkingRecord.status)}
              </Text>
            </View>
          </View>

          {/* Card chính */}
          <View style={styles.card}>
            {/* Header thông tin xe */}
            <View style={styles.cardHeader}>
              <View style={styles.vehicleInfo}>
                <View style={styles.iconCircle}>
                  {getVehicleIcon(parkingRecord.vehicleType || parkingRecord.vehicleTypeEn)}
                </View>
                <View style={styles.vehicleTextGroup}>
                  <Text style={styles.vehiclePlate}>{parkingRecord.vehiclePlate || '86B3-999.99'}</Text>
                  <Text style={styles.vehicleType}>{parkingRecord.vehicleType || 'Xe máy'}</Text>
                </View>
              </View>
              {parkingRecord.ticketId && (
                <View style={styles.ticketBadge}>
                  <Text style={styles.ticketBadgeText} numberOfLines={1}>
                    #{String(parkingRecord.ticketId).slice(-6)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.divider} />

            {/* Thông tin bãi đỗ */}
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>BÃI ĐỖ XE</Text>
              <View style={styles.infoRow}>
                <MaterialIcons name="local-parking" size={20} color="#1565C0" style={styles.rowIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Khu vực bãi</Text>
                  <Text style={styles.infoValueHighlight}>
                    {parkingRecord.location || parkingRecord.parkingLot || 'Bãi đỗ xe thông minh'}
                  </Text>
                </View>
              </View>

              {parkingRecord.address && (
                <View style={styles.infoRow}>
                  <MaterialIcons name="place" size={20} color="#757575" style={styles.rowIcon} />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Địa chỉ</Text>
                    <Text style={styles.infoValue}>{parkingRecord.address}</Text>
                  </View>
                </View>
              )}
            </View>

            <View style={styles.divider} />

            {/* Thông tin thời gian */}
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>THỜI GIAN GỬI XE</Text>
              
              <View style={styles.infoRow}>
                <FontAwesome5 name="sign-in-alt" size={18} color="#2E7D32" style={styles.rowIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Thời gian vào:</Text>
                  <Text style={styles.infoValue}>
                    {parkingRecord.timeIn || parkingRecord.checkInTime || 'N/A'}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <FontAwesome5 
                  name="sign-out-alt" 
                  size={18} 
                  color={isCompleted ? '#C62828' : '#F57C00'} 
                  style={styles.rowIcon} 
                />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Thời gian ra:</Text>
                  <Text style={[
                    styles.infoValue, 
                    !isCompleted && { color: '#F57C00', fontWeight: '700' }
                  ]}>
                    {parkingRecord.timeOut || parkingRecord.checkOutTime || 'Đang gửi'}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <FontAwesome5 name="clock" size={18} color="#1565C0" style={styles.rowIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Tổng thời lượng:</Text>
                  <Text style={styles.infoValueBold}>{parkingRecord.duration || 'N/A'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Thông tin thanh toán */}
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>CƯỚC PHÍ & THANH TOÁN</Text>
              
              <View style={styles.infoRow}>
                <MaterialIcons name="account-balance-wallet" size={20} color="#757575" style={styles.rowIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Phương thức thanh toán:</Text>
                  <Text style={styles.infoValue}>
                    {parkingRecord.paymentMethod || 'Ví điện tử SmartPark'}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <MaterialIcons name="check-circle" size={20} color={isCompleted ? '#2E7D32' : '#F57C00'} style={styles.rowIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Trạng thái thanh toán:</Text>
                  <Text style={[
                    styles.infoValueBold, 
                    { color: isCompleted ? '#2E7D32' : '#F57C00' }
                  ]}>
                    {isCompleted ? 'Đã khấu trừ ví thành công' : 'Đang tính cước theo giờ'}
                  </Text>
                </View>
              </View>

              <View style={[styles.infoRow, styles.feeHighlightRow]}>
                <MaterialIcons name="payments" size={22} color="#1565C0" style={styles.rowIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.feeLabel}>Cước phí phiên gửi:</Text>
                  <Text style={styles.feeAmount}>{formatCurrency(feeAmount)}</Text>
                </View>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Thông tin Minh chứng hình ảnh (Camera AI & AWS S3) */}
            <View style={styles.infoSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>HÌNH ẢNH ĐỐI SOÁT (CAMERA AI)</Text>
                {Boolean(parkingRecord.isManual || parkingRecord.entryMethod === "MANUAL" || String(ticketRef || "").startsWith("MANUAL_")) && (
                  <View style={styles.manualBadge}>
                    <Ionicons name="pencil" size={11} color="#D97706" />
                    <Text style={styles.manualBadgeText}>Nhập thủ công</Text>
                  </View>
                )}
              </View>

              {ticketRef ? (
                <Text style={styles.evidenceRefText}>
                  Mã phiên: <Text style={{ fontFamily: 'monospace', color: '#1565C0' }}>{ticketRef}</Text>
                </Text>
              ) : null}

              {evidenceLoading ? (
                <View style={styles.evidenceLoadingBox}>
                  <ActivityIndicator size="small" color="#1565C0" />
                  <Text style={styles.evidenceLoadingText}>Đang nạp ảnh đối soát từ AWS S3...</Text>
                </View>
              ) : evidence ? (
                <View style={styles.evidenceContainer}>
                  {/* Lúc vào */}
                  <View style={styles.evidencePhaseBlock}>
                    <View style={styles.evidencePhaseHeader}>
                      <FontAwesome5 name="sign-in-alt" size={13} color="#2E7D32" />
                      <Text style={styles.evidencePhaseTitle}>Hình ảnh lúc xe vào cổng</Text>
                    </View>
                    <View style={styles.evidenceImageGrid}>
                      <View style={styles.evidenceImageItem}>
                        <Text style={styles.evidenceImageLabel}>Ảnh biển số xe vào:</Text>
                        {evidence.in?.plate ? (
                          <TouchableOpacity 
                            style={styles.evidenceThumbWrapper} 
                            activeOpacity={0.85} 
                            onPress={() => setSelectedImage(evidence.in.plate)}
                          >
                            <Image source={{ uri: evidence.in.plate }} style={styles.evidenceThumb} resizeMode="cover" />
                            <View style={styles.zoomIconOverlay}>
                              <Ionicons name="expand" size={12} color="#fff" />
                            </View>
                          </TouchableOpacity>
                        ) : (
                          <View style={styles.evidenceNoImageBox}>
                            <MaterialIcons name="image-not-supported" size={22} color="#9E9E9E" />
                            <Text style={styles.evidenceNoImageText}>Không có ảnh biển số</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.evidenceImageItem}>
                        <Text style={styles.evidenceImageLabel}>Ảnh tài xế vào:</Text>
                        {evidence.in?.face ? (
                          <TouchableOpacity 
                            style={styles.evidenceThumbWrapper} 
                            activeOpacity={0.85} 
                            onPress={() => setSelectedImage(evidence.in.face)}
                          >
                            <Image source={{ uri: evidence.in.face }} style={styles.evidenceThumb} resizeMode="cover" />
                            <View style={styles.zoomIconOverlay}>
                              <Ionicons name="expand" size={12} color="#fff" />
                            </View>
                          </TouchableOpacity>
                        ) : (
                          <View style={styles.evidenceNoImageBox}>
                            <MaterialIcons name="person-off" size={22} color="#9E9E9E" />
                            <Text style={styles.evidenceNoImageText}>Không có ảnh tài xế</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Lúc ra */}
                  <View style={[styles.evidencePhaseBlock, { marginTop: 12 }]}>
                    <View style={styles.evidencePhaseHeader}>
                      <FontAwesome5 name="sign-out-alt" size={13} color="#1565C0" />
                      <Text style={styles.evidencePhaseTitle}>Hình ảnh lúc xe ra cổng</Text>
                    </View>
                    {isCompleted ? (
                      <View style={styles.evidenceImageGrid}>
                        <View style={styles.evidenceImageItem}>
                          <Text style={styles.evidenceImageLabel}>Ảnh biển số xe ra:</Text>
                          {evidence.out?.plate ? (
                            <TouchableOpacity 
                              style={styles.evidenceThumbWrapper} 
                              activeOpacity={0.85} 
                              onPress={() => setSelectedImage(evidence.out.plate)}
                            >
                              <Image source={{ uri: evidence.out.plate }} style={styles.evidenceThumb} resizeMode="cover" />
                              <View style={styles.zoomIconOverlay}>
                                <Ionicons name="expand" size={12} color="#fff" />
                              </View>
                            </TouchableOpacity>
                          ) : (
                            <View style={styles.evidenceNoImageBox}>
                              <MaterialIcons name="image-not-supported" size={22} color="#9E9E9E" />
                              <Text style={styles.evidenceNoImageText}>Chưa có ảnh biển số ra</Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.evidenceImageItem}>
                          <Text style={styles.evidenceImageLabel}>Ảnh tài xế ra:</Text>
                          {evidence.out?.face ? (
                            <TouchableOpacity 
                              style={styles.evidenceThumbWrapper} 
                              activeOpacity={0.85} 
                              onPress={() => setSelectedImage(evidence.out.face)}
                            >
                              <Image source={{ uri: evidence.out.face }} style={styles.evidenceThumb} resizeMode="cover" />
                              <View style={styles.zoomIconOverlay}>
                                <Ionicons name="expand" size={12} color="#fff" />
                              </View>
                            </TouchableOpacity>
                          ) : (
                            <View style={styles.evidenceNoImageBox}>
                              <MaterialIcons name="person-off" size={22} color="#9E9E9E" />
                              <Text style={styles.evidenceNoImageText}>Chưa có ảnh tài xế ra</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    ) : (
                      <View style={styles.ongoingEvidenceBanner}>
                        <Ionicons name="time-outline" size={16} color="#F57C00" />
                        <Text style={styles.ongoingEvidenceText}>Xe đang gửi trong bãi - Chưa phát sinh hình ảnh lượt ra</Text>
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <View style={styles.evidenceEmptyBox}>
                  <Ionicons name="images-outline" size={26} color="#BDBDBD" />
                  <Text style={styles.evidenceEmptyText}>
                    {evidenceError || (ticketRef ? 'Chưa tải được hình ảnh đối soát.' : 'Lượt gửi này không có mã phiên đối soát.')}
                  </Text>
                </View>
              )}
            </View>

          </View>

          {/* Nút Báo cáo sự cố / Khiếu nại */}
          <TouchableOpacity 
            style={styles.reportButton} 
            activeOpacity={0.8}
            onPress={handleOpenReport}
          >
            <MaterialIcons name="report-problem" size={22} color="#D32F2F" />
            <View style={styles.reportTextGroup}>
              <Text style={styles.reportButtonText}>Báo cáo vấn đề / Khiếu nại cước phí</Text>
              <Text style={styles.reportSubText}>Báo cáo ngay nếu phát hiện thời gian hoặc cước phí sai lệch</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color="#D32F2F" />
          </TouchableOpacity>

        </ScrollView>
      </View>

      {/* Modal Báo cáo vấn đề & Khiếu nại cước phí */}
      <Modal
        visible={reportModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setReportModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleGroup}>
                <MaterialIcons name="report-problem" size={24} color="#D32F2F" />
                <Text style={styles.modalTitle}>Báo cáo sự cố phiên gửi</Text>
              </View>
              <TouchableOpacity onPress={() => setReportModalVisible(false)}>
                <Ionicons name="close" size={24} color="#757575" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Phiên đỗ xe: <Text style={{ fontWeight: '700', color: '#1565C0' }}>{parkingRecord.vehiclePlate || 'Phương tiện'}</Text>
            </Text>

            {reportSuccess ? (
              <View style={styles.successContainer}>
                <MaterialIcons name="check-circle" size={54} color="#2E7D32" />
                <Text style={styles.successTitle}>Đã gửi khiếu nại thành công!</Text>
                <Text style={styles.successDesc}>
                  Yêu cầu của bạn đã được chuyển tới Ban Quản lý. Chúng tôi sẽ kiểm tra camera và hoàn tiền nếu có sai sót.
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.inputLabel}>Chọn vấn đề bạn gặp phải:</Text>
                {[
                  'Cước phí bị trừ sai lệch',
                  'Thời gian vào/ra không chính xác',
                  'Camera nhận diện sai biển số',
                  'Sự cố khác'
                ].map((reason) => (
                  <TouchableOpacity
                    key={reason}
                    style={[
                      styles.reasonOption,
                      selectedReason === reason && styles.reasonOptionSelected
                    ]}
                    onPress={() => setSelectedReason(reason)}
                  >
                    <Ionicons
                      name={selectedReason === reason ? "radio-button-on" : "radio-button-off"}
                      size={18}
                      color={selectedReason === reason ? "#1565C0" : "#9E9E9E"}
                    />
                    <Text style={[
                      styles.reasonText,
                      selectedReason === reason && styles.reasonTextSelected
                    ]}>
                      {reason}
                    </Text>
                  </TouchableOpacity>
                ))}

                <Text style={styles.inputLabel}>Mô tả chi tiết (không bắt buộc):</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ví dụ: Tôi gửi từ 08:20 đến 12:10 nhưng bị trừ tiền sai..."
                  placeholderTextColor="#9E9E9E"
                  multiline={true}
                  numberOfLines={3}
                  value={reportNote}
                  onChangeText={setReportNote}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setReportModalVisible(false)}
                  >
                    <Text style={styles.cancelBtnText}>Hủy bỏ</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.submitBtn}
                    onPress={handleSubmitReport}
                    disabled={isSubmitting}
                  >
                    <Text style={styles.submitBtnText}>
                      {isSubmitting ? 'Đang gửi...' : 'Gửi khiếu nại'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

          </View>
        </View>
      </Modal>

      {/* Modal phóng to ảnh minh chứng */}
      <Modal
        visible={Boolean(selectedImage)}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedImage(null)}
      >
        <View style={styles.imageModalOverlay}>
          <TouchableOpacity style={styles.imageModalCloseBtn} onPress={() => setSelectedImage(null)}>
            <Ionicons name="close-circle" size={36} color="#fff" />
          </TouchableOpacity>
          {selectedImage && (
            <Image
              source={{ uri: selectedImage }}
              style={styles.imageModalFull}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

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
  headerIconBtn: {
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
  statusContainer: {
    alignItems: 'center',
    marginBottom: 14,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  vehicleTextGroup: {
    justifyContent: 'center',
  },
  vehiclePlate: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A237E',
  },
  vehicleType: {
    fontSize: 13,
    color: '#757575',
    marginTop: 2,
  },
  ticketBadge: {
    backgroundColor: '#ECEFF1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ticketBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#455A64',
  },
  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 14,
  },
  infoSection: {
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9E9E9E',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  rowIcon: {
    width: 24,
    marginRight: 10,
    marginTop: 1,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12.5,
    color: '#757575',
  },
  infoValue: {
    fontSize: 14,
    color: '#212121',
    fontWeight: '500',
    marginTop: 1,
  },
  infoValueBold: {
    fontSize: 14.5,
    color: '#212121',
    fontWeight: '700',
    marginTop: 1,
  },
  infoValueHighlight: {
    fontSize: 14.5,
    color: '#1565C0',
    fontWeight: '700',
    marginTop: 1,
  },
  feeHighlightRow: {
    backgroundColor: '#F0F7FF',
    padding: 12,
    borderRadius: 10,
    marginTop: 4,
    alignItems: 'center',
  },
  feeLabel: {
    fontSize: 13,
    color: '#1565C0',
    fontWeight: '600',
  },
  feeAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1565C0',
    marginTop: 2,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#FFCDD2',
    marginBottom: 30,
  },
  reportTextGroup: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  reportButtonText: {
    color: '#D32F2F',
    fontSize: 14.5,
    fontWeight: '700',
  },
  reportSubText: {
    color: '#B71C1C',
    fontSize: 11.5,
    marginTop: 2,
    opacity: 0.85,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A237E',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#616161',
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 8,
    marginTop: 6,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 8,
  },
  reasonOptionSelected: {
    borderColor: '#1565C0',
    backgroundColor: '#F0F7FF',
  },
  reasonText: {
    fontSize: 13.5,
    color: '#424242',
    marginLeft: 10,
  },
  reasonTextSelected: {
    color: '#1565C0',
    fontWeight: '600',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 12,
    fontSize: 13.5,
    color: '#212121',
    backgroundColor: '#FAFAFA',
    textAlignVertical: 'top',
    minHeight: 70,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
  },
  cancelBtnText: {
    color: '#616161',
    fontSize: 13.5,
    fontWeight: '600',
  },
  submitBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#D32F2F',
  },
  submitBtnText: {
    color: 'white',
    fontSize: 13.5,
    fontWeight: '700',
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  successTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2E7D32',
    marginTop: 12,
    marginBottom: 6,
  },
  successDesc: {
    fontSize: 13,
    color: '#616161',
    textAlign: 'center',
    lineHeight: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  manualBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
  },
  manualBadgeText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '700',
  },
  evidenceRefText: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 10,
  },
  evidenceLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  evidenceLoadingText: {
    color: '#1565C0',
    fontSize: 13,
    fontWeight: '500',
  },
  evidenceContainer: {
    marginTop: 2,
  },
  evidencePhaseBlock: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  evidencePhaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  evidencePhaseTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  evidenceImageGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  evidenceImageItem: {
    flex: 1,
  },
  evidenceImageLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  evidenceThumbWrapper: {
    position: 'relative',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#E2E8F0',
  },
  evidenceThumb: {
    width: '100%',
    height: 105,
    borderRadius: 8,
  },
  zoomIconOverlay: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    padding: 3,
  },
  evidenceNoImageBox: {
    height: 105,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  evidenceNoImageText: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
  },
  ongoingEvidenceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    gap: 8,
  },
  ongoingEvidenceText: {
    fontSize: 12,
    color: '#B45309',
    fontWeight: '500',
    flex: 1,
  },
  evidenceEmptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  evidenceEmptyText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalCloseBtn: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
    padding: 6,
  },
  imageModalFull: {
    width: '94%',
    height: '75%',
  },
});

export default ParkingHistoryDetailScreen;