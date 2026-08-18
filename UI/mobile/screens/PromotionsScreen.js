import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const PromotionsScreen = ({ navigation }) => {
  const [promotions] = useState([
    {
      id: 1,
      title: 'Giảm 20% phí gửi xe',
      description: 'Áp dụng cho sinh viên năm nhất khi đăng ký gói tháng',
      validUntil: '31/05/2025',
      icon: 'local-offer',
      iconColor: '#1565C0',
      color: '#E3F2FD',
      discount: '20%'
    },
    {
      id: 2,
      title: 'Tặng 50 điểm thưởng',
      description: 'Khi nạp tiền từ 200.000đ trong tháng 4',
      validUntil: '30/04/2025',
      icon: 'card-giftcard',
      iconColor: '#4CAF50',
      color: '#E8F5E9',
      discount: '50pts'
    },
    {
      id: 3,
      title: 'Giảm 10% gói học kỳ',
      description: 'Áp dụng cho tất cả sinh viên khi đăng ký gói học kỳ',
      validUntil: '15/04/2025',
      icon: 'loyalty',
      iconColor: '#FF9800',
      color: '#FFF3E0',
      discount: '10%'
    },
    {
      id: 4,
      title: 'Miễn phí đăng ký thẻ',
      description: 'Dành cho 100 sinh viên đăng ký đầu tiên',
      validUntil: '10/04/2025',
      icon: 'credit-card',
      iconColor: '#E91E63',
      color: '#FCE4EC',
      discount: 'FREE'
    }
  ]);

  const renderPromotionItem = ({ item }) => (
    <TouchableOpacity
      style={styles.promotionCard}
      onPress={() => navigation.navigate('PromotionDetail', { promotion: item })}
      activeOpacity={0.7}
    >
      <View style={[styles.promotionHeader, { backgroundColor: item.color }]}>
        <View style={styles.promotionLeft}>
          <View style={styles.promotionIconContainer}>
            <MaterialIcons name={item.icon} size={28} color={item.iconColor} />
          </View>
          <View style={styles.promotionTitleContainer}>
            <View style={styles.promotionBadge}>
              <MaterialIcons name="local-offer" size={12} color={item.iconColor} />
              <Text style={[styles.promotionBadgeText, { color: item.iconColor }]}>
                Khuyến mãi
              </Text>
            </View>
            <Text style={styles.promotionTitle} numberOfLines={2}>{item.title}</Text>
          </View>
        </View>
        <View style={[styles.discountBadge, { backgroundColor: item.iconColor }]}>
          <Text style={styles.discountText}>{item.discount}</Text>
        </View>
      </View>
      
      <View style={styles.promotionContent}>
        <Text style={styles.promotionDesc} numberOfLines={2}>{item.description}</Text>
        
        <View style={styles.promotionFooter}>
          <View style={styles.validityContainer}>
            <MaterialIcons name="schedule" size={16} color="#78909C" />
            <Text style={styles.validUntil}>{item.validUntil}</Text>
          </View>
          <View style={styles.useButtonContainer}>
            <Text style={styles.useButtonText}>Xem chi tiết</Text>
            <Ionicons name="arrow-forward" size={16} color="#1565C0" />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <View style={styles.statIconContainer}>
            <MaterialIcons name="local-offer" size={24} color="#E91E63" />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{promotions.length}</Text>
            <Text style={styles.statLabel}>Khuyến mãi</Text>
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <View style={styles.statIconContainer}>
            <MaterialIcons name="trending-up" size={24} color="#4CAF50" />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>Hot</Text>
            <Text style={styles.statLabel}>Đang HOT</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Ưu đãi đang có</Text>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <MaterialIcons name="local-offer" size={64} color="#BDBDBD" />
      </View>
      <Text style={styles.emptyTitle}>Chưa có khuyến mãi</Text>
      <Text style={styles.emptyText}>
        Các chương trình khuyến mãi sẽ được cập nhật sớm
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Khuyến mãi</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <FlatList
          data={promotions}
          renderItem={renderPromotionItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={[
            styles.listContainer,
            promotions.length === 0 && { flex: 1 }
          ]}
          ListHeaderComponent={promotions.length > 0 ? renderHeader : null}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />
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
  listContainer: {
    padding: 16,
  },
  headerSection: {
    marginBottom: 16,
  },
  statsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
  },
  statLabel: {
    fontSize: 13,
    color: '#78909C',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#546E7A',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  promotionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  promotionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  promotionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  promotionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  promotionTitleContainer: {
    flex: 1,
  },
  promotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 6,
    gap: 4,
  },
  promotionBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  promotionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
    lineHeight: 22,
  },
  discountBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  discountText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  promotionContent: {
    padding: 16,
    paddingTop: 0,
  },
  promotionDesc: {
    fontSize: 14,
    color: '#546E7A',
    lineHeight: 20,
    marginBottom: 16,
  },
  promotionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  validityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  validUntil: {
    fontSize: 12,
    color: '#78909C',
    fontWeight: '500',
  },
  useButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  useButtonText: {
    color: '#1565C0',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#78909C',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default PromotionsScreen;