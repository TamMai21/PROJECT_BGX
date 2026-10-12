import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  FlatList
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const PaymentMethodsScreen = ({ navigation }) => {
  const [paymentMethods, setPaymentMethods] = useState([
    {
      id: 1,
      type: 'bank',
      name: 'VietinBank',
      number: '•••• 5678',
      icon: 'credit-card',
      color: '#F44336',
      isDefault: true
    },
    {
      id: 2,
      type: 'bank',
      name: 'BIDV',
      number: '•••• 9012',
      icon: 'credit-card',
      color: '#1565C0',
      isDefault: false
    },
    {
      id: 3,
      type: 'ewallet',
      name: 'MoMo',
      number: '•••• 3456',
      icon: 'account-balance-wallet',
      color: '#E91E63',
      isDefault: false
    }
  ]);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.methodItem}
      onPress={() => navigation.navigate('PaymentMethodDetail', { method: item })}
      activeOpacity={0.7}
    >
      <View style={styles.methodLeft}>
        <View style={[styles.methodIconContainer, { backgroundColor: `${item.color}15` }]}>
          <View style={[styles.methodIcon, { backgroundColor: item.color }]}>
            <MaterialIcons name={item.icon} size={24} color="white" />
          </View>
        </View>
        <View style={styles.methodInfo}>
          <View style={styles.methodHeader}>
            <Text style={styles.methodName}>{item.name}</Text>
            {item.isDefault && (
              <View style={styles.starBadge}>
                <MaterialIcons name="star" size={12} color="#FF9800" />
              </View>
            )}
          </View>
          <Text style={styles.methodNumber}>{item.number}</Text>
          <View style={styles.methodType}>
            <Text style={styles.methodTypeText}>
              {item.type === 'bank' ? 'Ngân hàng' : 'Ví điện tử'}
            </Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <>
      {/* Stats Card */}
      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <View style={styles.statIconContainer}>
            <MaterialIcons name="credit-card" size={24} color="#1565C0" />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{paymentMethods.length}</Text>
            <Text style={styles.statLabel}>Phương thức</Text>
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <View style={styles.statIconContainer}>
            <MaterialIcons name="verified" size={24} color="#4CAF50" />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>
              {paymentMethods.filter(m => m.isDefault).length}
            </Text>
            <Text style={styles.statLabel}>Mặc định</Text>
          </View>
        </View>
      </View>

      {/* Section Title */}
      <View style={styles.sectionHeader}>
        <MaterialIcons name="payment" size={20} color="#1565C0" />
        <Text style={styles.sectionTitle}>Danh sách phương thức</Text>
      </View>
    </>
  );

  const renderFooter = () => (
    <>
      {/* Add Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddPaymentMethod')}
        activeOpacity={0.8}
      >
        <View style={styles.addIconContainer}>
          <MaterialIcons name="add" size={28} color="#1565C0" />
        </View>
        <View style={styles.addContent}>
          <Text style={styles.addTitle}>Thêm phương thức mới</Text>
          <Text style={styles.addSubtitle}>Ngân hàng hoặc ví điện tử</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#1565C0" />
      </TouchableOpacity>

      {/* Info Card */}
      <View style={styles.infoCard}>
        <MaterialIcons name="info-outline" size={20} color="#1565C0" />
        <Text style={styles.infoText}>
          Thông tin thanh toán được mã hóa và bảo mật
        </Text>
      </View>
    </>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <MaterialIcons name="credit-card-off" size={64} color="#BDBDBD" />
      </View>
      <Text style={styles.emptyTitle}>Chưa có phương thức</Text>
      <Text style={styles.emptyText}>
        Thêm phương thức thanh toán để sử dụng các dịch vụ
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
        <Text style={styles.headerTitle}>Phương thức thanh toán</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <FlatList
          data={paymentMethods}
          renderItem={renderItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={[
            styles.listContent,
            paymentMethods.length === 0 && { flex: 1 }
          ]}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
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
  listContent: {
    padding: 16,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#546E7A',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  methodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  methodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  methodIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  methodIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  methodInfo: {
    flex: 1,
  },
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  methodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
  },
  starBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  methodNumber: {
    fontSize: 14,
    color: '#78909C',
    marginBottom: 6,
  },
  methodType: {
    alignSelf: 'flex-start',
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  methodTypeText: {
    fontSize: 11,
    color: '#78909C',
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E3F2FD',
    borderStyle: 'dashed',
  },
  addIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  addContent: {
    flex: 1,
  },
  addTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1565C0',
    marginBottom: 2,
  },
  addSubtitle: {
    fontSize: 13,
    color: '#78909C',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#0D47A1',
    fontWeight: '500',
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

export default PaymentMethodsScreen;