import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Linking
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const AboutScreen = ({ navigation }) => {
  const appVersion = '1.0.0';
  const buildNumber = '100';
  const releaseDate = '15/03/2025';
  
  const handleOpenWebsite = () => {
    Linking.openURL('https://quanlybaidoxe.com').catch(err => {
      console.error('Không thể mở trang web', err);
    });
  };

  const handleOpenPrivacyPolicy = () => {
    Linking.openURL('https://quanlybaidoxe.com/privacy-policy').catch(err => {
      console.error('Không thể mở trang web', err);
    });
  };

  const handleOpenTerms = () => {
    Linking.openURL('https://quanlybaidoxe.com/terms-of-service').catch(err => {
      console.error('Không thể mở trang web', err);
    });
  };

  const Feature = ({ icon, text }) => (
    <View style={styles.featureItem}>
      <View style={styles.featureIconContainer}>
        <MaterialIcons name={icon} size={20} color="#1565C0" />
      </View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );

  const LinkButton = ({ icon, text, onPress }) => (
    <TouchableOpacity 
      style={styles.linkButton} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.linkIconContainer}>
        <MaterialIcons name={icon} size={20} color="#1565C0" />
      </View>
      <Text style={styles.linkText}>{text}</Text>
      <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Về ứng dụng</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo & App Info */}
        <View style={styles.logoCard}>
          <View style={styles.logoBackground}>
            <View style={styles.logoInner}>
              <MaterialIcons name="directions-car" size={56} color="#1565C0" />
            </View>
          </View>
          <Text style={styles.appName}>IUH Parking</Text>
          <View style={styles.versionContainer}>
            <View style={styles.versionBadge}>
              <Text style={styles.versionText}>v{appVersion}</Text>
            </View>
            <Text style={styles.buildText}>Build {buildNumber}</Text>
          </View>
        </View>

        {/* Introduction */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="info-outline" size={24} color="#1565C0" />
            <Text style={styles.sectionTitle}>Giới thiệu</Text>
          </View>
          <Text style={styles.sectionContent}>
            Ứng dụng Bãi Đỗ Xe Thông Minh IUH Parking được phát triển dành riêng cho sinh viên và cán bộ Trường Đại học Công nghiệp TP.HCM, giúp dễ dàng quản lý việc đỗ xe, thanh toán phí gửi xe tự động và đăng ký các gói thành viên.
          </Text>
          <Text style={styles.sectionContent}>
            Với giao diện thân thiện và dễ sử dụng, ứng dụng cung cấp các tính năng như xem sơ đồ bãi đỗ xe, thanh toán trực tuyến qua ví điện tử IUH Parking Pay, nhận thông báo realtime và nhiều tiện ích khác.
          </Text>
        </View>

        {/* Development Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="code" size={24} color="#1565C0" />
            <Text style={styles.sectionTitle}>Thông tin phát triển</Text>
          </View>
          
          <View style={styles.infoCard}>
            <View style={styles.infoItem}>
              <View style={styles.infoIconBox}>
                <MaterialIcons name="groups" size={18} color="#1565C0" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Phát triển bởi</Text>
                <Text style={styles.infoValue}>Đội ngũ phát triển XYZ</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <View style={styles.infoIconBox}>
                <MaterialIcons name="event" size={18} color="#1565C0" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Ngày phát hành</Text>
                <Text style={styles.infoValue}>{releaseDate}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <View style={styles.infoIconBox}>
                <MaterialIcons name="email" size={18} color="#1565C0" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Liên hệ</Text>
                <Text style={styles.infoValue}>support@quanlybaidoxe.com</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Features */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="stars" size={24} color="#1565C0" />
            <Text style={styles.sectionTitle}>Tính năng chính</Text>
          </View>
          
          <View style={styles.featuresGrid}>
            <Feature icon="map" text="Bản đồ bãi đỗ xe trực quan" />
            <Feature icon="payment" text="Thanh toán trực tuyến an toàn" />
            <Feature icon="account-balance-wallet" text="Quản lý ví điện tử" />
            <Feature icon="history" text="Lịch sử đỗ xe và giao dịch" />
            <Feature icon="notifications" text="Thông báo thông minh" />
            <Feature icon="card-membership" text="Đăng ký gói thành viên" />
          </View>
        </View>

        {/* Links */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="link" size={24} color="#1565C0" />
            <Text style={styles.sectionTitle}>Liên kết hữu ích</Text>
          </View>
          
          <View style={styles.linksContainer}>
            <LinkButton 
              icon="language" 
              text="Trang web chính thức"
              onPress={handleOpenWebsite}
            />
            <LinkButton 
              icon="security" 
              text="Chính sách bảo mật"
              onPress={handleOpenPrivacyPolicy}
            />
            <LinkButton 
              icon="description" 
              text="Điều khoản sử dụng"
              onPress={handleOpenTerms}
            />
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerDivider} />
          <Text style={styles.creditsText}>
            © {new Date().getFullYear()} Bãi Đỗ Xe Thông Minh IUH Parking
          </Text>
          <Text style={styles.creditsSubtext}>
            Tất cả các quyền được bảo lưu
          </Text>
        </View>
      </ScrollView>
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
  logoCard: {
    backgroundColor: 'white',
    alignItems: 'center',
    paddingVertical: 32,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  logoBackground: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  logoInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  versionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  versionBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  versionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1565C0',
  },
  buildText: {
    fontSize: 13,
    color: '#78909C',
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
    fontSize: 18,
    fontWeight: '700',
    color: '#212121',
  },
  sectionContent: {
    fontSize: 14,
    color: '#546E7A',
    lineHeight: 22,
    marginBottom: 12,
    textAlign: 'justify',
  },
  infoCard: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#78909C',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    color: '#212121',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 12,
  },
  featuresGrid: {
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    padding: 14,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#1565C0',
  },
  featureIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#424242',
    fontWeight: '500',
    flex: 1,
  },
  linksContainer: {
    gap: 12,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  linkIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  linkText: {
    fontSize: 14,
    color: '#212121',
    fontWeight: '600',
    flex: 1,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  footerDivider: {
    width: 60,
    height: 3,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginBottom: 16,
  },
  creditsText: {
    fontSize: 13,
    color: '#78909C',
    fontWeight: '600',
    marginBottom: 4,
  },
  creditsSubtext: {
    fontSize: 12,
    color: '#B0BEC5',
  },
});

export default AboutScreen;