import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';

const FeatureGrid = ({ onFeaturePress }) => {
  const features = [
    {
      id: 'membership',
      icon: 'card-membership',
      label: 'Gói thành viên',
      iconType: 'MaterialIcons',
      iconColor: '#667EEA',     // Indigo
      bgColor: '#EEF2FF',       // Indigo-50
    },
    {
      id: 'parking-history',
      icon: 'history',
      label: 'Lịch sử',
      iconType: 'MaterialIcons',
      iconColor: '#C084FC',     // Purple
      bgColor: '#F5F3FF',       // Purple-50
    },
    {
      id: 'vehicle-location',
      icon: 'my-location',
      label: 'Vị trí xe',
      iconType: 'MaterialIcons',
      iconColor: '#F59E0B',     // Amber
      bgColor: '#FEF3C7',       // Amber-50
    },
    {
      id: 'wallet',
      icon: 'account-balance-wallet',
      label: 'Ví',
      iconType: 'MaterialIcons',
      iconColor: '#60A5FA',     // Blue
      bgColor: '#F0F9FF',       // Sky-50
    },
    {
      id: 'support',
      icon: 'headset-mic',
      label: 'Hỗ trợ',
      iconType: 'MaterialIcons',
      iconColor: '#22C55E',     // Green
      bgColor: '#F0FDF4',       // Green-50
    }
  ];

  const renderIcon = (feature) => {
    if (feature.iconType === 'MaterialIcons') {
      return <MaterialIcons name={feature.icon} size={26} color={feature.iconColor} />;
    } else if (feature.iconType === 'MaterialCommunityIcons') {
      return <MaterialCommunityIcons name={feature.icon} size={26} color={feature.iconColor} />;
    }
    return null;
  };

  const handleFeaturePress = (featureId) => {
    onFeaturePress?.(featureId);
  };

  return (
    <View style={styles.featuresContainer}>
      <Text style={styles.sectionTitle}>Dịch vụ tiện ích</Text>
      <View style={styles.featuresGrid}>
        {features.map((feature) => (
          <TouchableOpacity
            key={feature.id}
            style={styles.featureItem}
            onPress={() => handleFeaturePress(feature.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: feature.bgColor }]}>
              {/* miếng “tem giấy” nhỏ phía sau icon để giống mockup */}
              <View style={styles.sticker} />
              {renderIcon(feature)}
            </View>
            <Text style={styles.featureLabel}>{feature.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  featuresContainer: {
    marginTop: 24,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  featureItem: {
    width: '18%',
    alignItems: 'center',
    marginBottom: 4,
  },
  featureIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(26,26,46,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    position: 'relative',
  },
  sticker: {
    position: 'absolute',
    width: 34,
    height: 26,
    borderRadius: 6,
    top: 18,
  },
  featureLabel: {
    fontSize: 12,
    textAlign: 'center',
    color: '#1A1A2E',
    fontWeight: '600',
    lineHeight: 16,
  },
});

export default FeatureGrid;
