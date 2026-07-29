import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Share
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const PromotionDetailScreen = ({ navigation, route }) => {
  const { promotion } = route.params;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Kiểm tra ưu đãi này: ${promotion.title} - ${promotion.description}`,
      });
    } catch (error) {
      console.log(error.message);
    }
  };

  const handleUsePromotion = () => {
    navigation.navigate('Payment', { 
      promoCode: `PROMO${promotion.id}`,
      discount: promotion.id * 5
    });
  };

  const ConditionItem = ({ text }) => (
    <View style={styles.conditionItem}>
      <View style={styles.conditionIconContainer}>
        <MaterialIcons name="check" size={16} color="#4CAF50" />
      </View>
      <Text style={styles.conditionText}>{text}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết khuyến mãi</Text>
        <TouchableOpacity onPress={handleShare}>
          <Ionicons name="share-social-outline" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Promotion Banner */}
        <View style={styles.bannerCard}>
          <View style={[styles.bannerBackground, { backgroundColor: promotion.color }]}>
            <View style={styles.bannerIconWrapper}>
              <View style={styles.bannerIcon}>
                <MaterialIcons name={promotion.icon} size={48} color={promotion.iconColor} />
              </View>
            </View>
          </View>
          <View style={styles.bannerContent}>
            <View style={styles.promotionBadge}>
              <MaterialIcons name="local-offer" size={14} color="#E91E63" />
              <Text style={styles.promotionBadgeText}>Khuyến mãi</Text>
            </View>
            <Text style={styles.promotionTitle}>{promotion.title}</Text>
            <View style={styles.validityContainer}>
              <MaterialIcons name="schedule" size={16} color="#78909C" />
              <Text style={styles.validityText}>Hết hạn: {promotion.validUntil}</Text>
            </View>
          </View>
        </View>

        {/* Description Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="description" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Mô tả ưu đãi</Text>
          </View>
          <Text style={styles.description}>{promotion.description}</Text>
        </View>

        {/* Benefits Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="card-giftcard" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Quyền lợi</Text>
          </View>
          <View style={styles.benefitsGrid}>
            <View style={styles.benefitBox}>
              <MaterialIcons name="money-off" size={28} color="#4CAF50" />
              <Text style={styles.benefitLabel}>Giảm giá</Text>
              <Text style={styles.benefitValue}>Lên đến 50%</Text>
            </View>
            <View style={styles.benefitBox}>
              <MaterialIcons name="access-time" size={28} color="#FF9800" />
              <Text style={styles.benefitLabel}>Thời hạn</Text>
              <Text style={styles.benefitValue}>30 ngày</Text>
            </View>
          </View>
        </View>

        {/* Conditions Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="rule" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Điều kiện áp dụng</Text>
          </View>
          <ConditionItem text="Áp dụng cho tất cả sinh viên" />
          <ConditionItem text="Chỉ áp dụng một lần cho mỗi tài khoản" />
          <ConditionItem text="Không áp dụng cùng các khuyến mãi khác" />
          <ConditionItem text="Có thể bị hủy nếu vi phạm điều khoản" />
        </View>

        {/* How to Use Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="help-outline" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Cách sử dụng</Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>Nhấn nút "Sử dụng ngay" bên dưới</Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>Chọn dịch vụ muốn sử dụng</Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>Mã giảm giá sẽ tự động áp dụng</Text>
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <MaterialIcons name="info-outline" size={24} color="#1565C0" />
          <Text style={styles.infoText}>
            Khuyến mãi này có thể kết thúc sớm hơn dự kiến nếu đạt giới hạn sử dụng
          </Text>
        </View>
      </ScrollView>

      {/* Footer with Use Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.useButton} 
          onPress={handleUsePromotion}
          activeOpacity={0.8}
        >
          <MaterialIcons name="local-offer" size={22} color="white" />
          <Text style={styles.useButtonText}>Sử Dụng Ngay</Text>
        </TouchableOpacity>
      </View>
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
  bannerCard: {
    backgroundColor: 'white',
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  bannerBackground: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  bannerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerContent: {
    padding: 20,
  },
  promotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FCE4EC',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
    gap: 4,
  },
  promotionBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E91E63',
  },
  promotionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 12,
    lineHeight: 32,
  },
  validityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  validityText: {
    fontSize: 14,
    color: '#78909C',
    fontWeight: '500',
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
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
  },
  description: {
    fontSize: 15,
    color: '#546E7A',
    lineHeight: 24,
  },
  benefitsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  benefitBox: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  benefitLabel: {
    fontSize: 12,
    color: '#78909C',
    marginTop: 8,
  },
  benefitValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
    marginTop: 4,
  },
  conditionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  conditionIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  conditionText: {
    flex: 1,
    fontSize: 14,
    color: '#546E7A',
    lineHeight: 20,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1565C0',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#546E7A',
    lineHeight: 20,
    paddingTop: 4,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#0D47A1',
    lineHeight: 18,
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
  useButton: {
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
  useButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default PromotionDetailScreen;