import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    StatusBar,
    ScrollView,
    Linking,
    Alert
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const HelpScreen = ({ navigation }) => {
    const [expandedSection, setExpandedSection] = useState(null);

    const toggleSection = (sectionId) => {
        if (expandedSection === sectionId) {
            setExpandedSection(null);
        } else {
            setExpandedSection(sectionId);
        }
    };

    const faqData = [
        {
            id: 'faq1',
            question: 'Làm thế nào để đăng ký đỗ xe?',
            answer: 'Để đăng ký đỗ xe, bạn cần đăng nhập vào ứng dụng, chọn "Đăng ký đỗ xe" từ màn hình chính, sau đó làm theo các hướng dẫn để hoàn tất quá trình đăng ký.'
        },
        {
            id: 'faq2',
            question: 'Làm thế nào để nạp tiền vào ví?',
            answer: 'Để nạp tiền vào ví, bạn cần vào mục "Ví" từ thanh điều hướng phía dưới, sau đó chọn "Nạp tiền" và làm theo hướng dẫn để hoàn tất giao dịch.'
        },
        {
            id: 'faq3',
            question: 'Làm thế nào để đăng ký gói thành viên?',
            answer: 'Để đăng ký gói thành viên, bạn cần vào mục "Gói thành viên" từ màn hình chính, chọn gói phù hợp và làm theo hướng dẫn để hoàn tất thanh toán.'
        },
        {
            id: 'faq4',
            question: 'Làm thế nào để xem lịch sử giao dịch?',
            answer: 'Để xem lịch sử giao dịch, bạn cần vào mục "Ví" từ thanh điều hướng phía dưới, sau đó chọn "Lịch sử giao dịch" để xem chi tiết các giao dịch đã thực hiện.'
        },
        {
            id: 'faq5',
            question: 'Làm thế nào để thay đổi thông tin cá nhân?',
            answer: 'Để thay đổi thông tin cá nhân, bạn cần vào mục "Tài khoản" từ thanh điều hướng phía dưới, sau đó chọn "Thông tin cá nhân" và nhấn vào biểu tượng chỉnh sửa để cập nhật thông tin.'
        }
    ];

    const supportChannels = [
        {
            id: 'phone',
            title: 'Hotline',
            value: '1900 1234',
            icon: 'phone',
            color: '#4CAF50',
            action: () => {
                Linking.openURL('tel:19001234').catch(err => {
                    Alert.alert('Không thể thực hiện cuộc gọi', 'Vui lòng thử lại sau.');
                });
            }
        },
        {
            id: 'email',
            title: 'Email',
            value: 'support@quanlybaidoxe.com',
            icon: 'email',
            color: '#2196F3',
            action: () => {
                Linking.openURL('mailto:support@quanlybaidoxe.com').catch(err => {
                    Alert.alert('Không thể mở ứng dụng email', 'Vui lòng thử lại sau.');
                });
            }
        },
        {
            id: 'chat',
            title: 'Chat trực tuyến',
            value: 'Hỗ trợ 24/7',
            icon: 'chat',
            color: '#FF9800',
            action: () => {
                Alert.alert('Thông báo', 'Tính năng chat trực tuyến đang được phát triển.');
            }
        },
        {
            id: 'facebook',
            title: 'Facebook',
            value: 'Quản lý bãi đỗ xe',
            icon: 'facebook',
            color: '#1565C0',
            action: () => {
                Linking.openURL('https://www.facebook.com/quanlybaidoxe').catch(err => {
                    Alert.alert('Không thể mở trình duyệt', 'Vui lòng thử lại sau.');
                });
            }
        }
    ];

    const helpTopics = [
        {
            id: 'account',
            title: 'Tài khoản & Đăng nhập',
            icon: 'person',
            color: '#1565C0'
        },
        {
            id: 'payment',
            title: 'Thanh toán & Giao dịch',
            icon: 'payment',
            color: '#F44336'
        },
        {
            id: 'parking',
            title: 'Đăng ký đỗ xe',
            icon: 'directions-car',
            color: '#4CAF50'
        },
        {
            id: 'membership',
            title: 'Gói thành viên',
            icon: 'card-membership',
            color: '#FF9800'
        },
        {
            id: 'technical',
            title: 'Vấn đề kỹ thuật',
            icon: 'build',
            color: '#9C27B0'
        },
        {
            id: 'other',
            title: 'Vấn đề khác',
            icon: 'help',
            color: '#607D8B'
        }
    ];

    const handleHelpTopicPress = (topicId) => {
        Alert.alert('Thông báo', `Bạn đã chọn chủ đề: ${helpTopics.find(topic => topic.id === topicId).title}`);
    };

    const TopicCard = ({ topic }) => (
        <TouchableOpacity
            style={styles.topicItem}
            onPress={() => handleHelpTopicPress(topic.id)}
            activeOpacity={0.7}
        >
            <View style={[styles.topicIcon, { backgroundColor: topic.color + '15' }]}>
                <MaterialIcons name={topic.icon} size={28} color={topic.color} />
            </View>
            <Text style={styles.topicTitle}>{topic.title}</Text>
        </TouchableOpacity>
    );

    const FAQItem = ({ faq }) => {
        const isExpanded = expandedSection === faq.id;
        return (
            <TouchableOpacity
                style={styles.faqItem}
                onPress={() => toggleSection(faq.id)}
                activeOpacity={0.7}
            >
                <View style={styles.faqHeader}>
                    <View style={styles.faqIconContainer}>
                        <MaterialIcons 
                            name="help-outline" 
                            size={20} 
                            color="#1565C0" 
                        />
                    </View>
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                    <View style={[styles.expandIcon, isExpanded && styles.expandIconActive]}>
                        <MaterialIcons
                            name={isExpanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                            size={24}
                            color={isExpanded ? '#1565C0' : '#78909C'}
                        />
                    </View>
                </View>
                {isExpanded && (
                    <View style={styles.faqAnswerContainer}>
                        <View style={styles.answerLine} />
                        <Text style={styles.faqAnswer}>{faq.answer}</Text>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    const ContactCard = ({ channel }) => (
        <TouchableOpacity
            style={styles.contactItem}
            onPress={channel.action}
            activeOpacity={0.7}
        >
            <View style={[styles.contactIconWrapper, { backgroundColor: channel.color + '15' }]}>
                <View style={[styles.contactIcon, { backgroundColor: channel.color }]}>
                    <MaterialIcons name={channel.icon} size={20} color="white" />
                </View>
            </View>
            <View style={styles.contactInfo}>
                <Text style={styles.contactTitle}>{channel.title}</Text>
                <Text style={styles.contactValue}>{channel.value}</Text>
            </View>
            <View style={styles.contactArrow}>
                <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
            
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Trợ giúp & Hỗ trợ</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.container}>
                <ScrollView 
                style={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Hero Section */}
                <View style={styles.heroSection}>
                    <View style={styles.heroIconContainer}>
                        <MaterialIcons name="support-agent" size={48} color="#1565C0" />
                    </View>
                    <Text style={styles.heroTitle}>Chúng tôi có thể giúp gì cho bạn?</Text>
                    <Text style={styles.heroSubtitle}>
                        Tìm câu trả lời nhanh chóng hoặc liên hệ với đội ngũ hỗ trợ
                    </Text>
                </View>

                {/* Help Topics */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <MaterialIcons name="category" size={24} color="#1565C0" />
                        <Text style={styles.sectionTitle}>Chọn chủ đề trợ giúp</Text>
                    </View>
                    <View style={styles.topicsGrid}>
                        {helpTopics.map((topic) => (
                            <TopicCard key={topic.id} topic={topic} />
                        ))}
                    </View>
                </View>

                {/* FAQ Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <MaterialIcons name="question-answer" size={24} color="#1565C0" />
                        <Text style={styles.sectionTitle}>Câu hỏi thường gặp</Text>
                    </View>
                    <View style={styles.faqContainer}>
                        {faqData.map((faq) => (
                            <FAQItem key={faq.id} faq={faq} />
                        ))}
                    </View>
                </View>

                {/* Contact Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <MaterialIcons name="contact-support" size={24} color="#1565C0" />
                        <Text style={styles.sectionTitle}>Liên hệ hỗ trợ</Text>
                    </View>
                    <Text style={styles.sectionDescription}>
                        Chọn kênh liên hệ phù hợp để được hỗ trợ nhanh nhất
                    </Text>
                    <View style={styles.contactContainer}>
                        {supportChannels.map((channel) => (
                            <ContactCard key={channel.id} channel={channel} />
                        ))}
                    </View>
                </View>

                {/* Feedback Section */}
                <View style={styles.feedbackSection}>
                    <View style={styles.feedbackIcon}>
                        <MaterialIcons name="feedback" size={32} color="#1565C0" />
                    </View>
                    <Text style={styles.feedbackTitle}>
                        Góp ý của bạn rất quan trọng
                    </Text>
                    <Text style={styles.feedbackDescription}>
                        Chia sẻ trải nghiệm để giúp chúng tôi cải thiện dịch vụ tốt hơn
                    </Text>
                    <TouchableOpacity
                        style={styles.feedbackButton}
                        onPress={() => Alert.alert('Thông báo', 'Tính năng gửi phản hồi đang được phát triển.')}
                        activeOpacity={0.8}
                    >
                        <MaterialIcons name="rate-review" size={20} color="white" />
                        <Text style={styles.feedbackButtonText}>Gửi Phản Hồi</Text>
                    </TouchableOpacity>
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
    heroSection: {
        backgroundColor: 'white',
        alignItems: 'center',
        paddingVertical: 32,
        paddingHorizontal: 24,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    heroIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#E3F2FD',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    heroTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#212121',
        marginBottom: 8,
        textAlign: 'center',
    },
    heroSubtitle: {
        fontSize: 14,
        color: '#78909C',
        textAlign: 'center',
        lineHeight: 20,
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
    sectionDescription: {
        fontSize: 13,
        color: '#78909C',
        marginBottom: 16,
        lineHeight: 18,
    },
    topicsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    topicItem: {
        width: '48%',
        backgroundColor: '#FAFAFA',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    topicIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    topicTitle: {
        fontSize: 13,
        color: '#212121',
        textAlign: 'center',
        fontWeight: '600',
        lineHeight: 18,
    },
    faqContainer: {
        gap: 4,
    },
    faqItem: {
        backgroundColor: '#FAFAFA',
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    faqHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    faqIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: '#E3F2FD',
        justifyContent: 'center',
        alignItems: 'center',
    },
    faqQuestion: {
        flex: 1,
        fontSize: 14,
        color: '#212121',
        fontWeight: '600',
        lineHeight: 20,
    },
    expandIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
    },
    expandIconActive: {
        backgroundColor: '#E3F2FD',
    },
    faqAnswerContainer: {
        marginTop: 12,
        paddingLeft: 44,
    },
    answerLine: {
        position: 'absolute',
        left: 15,
        top: 0,
        bottom: 0,
        width: 2,
        backgroundColor: '#E3F2FD',
    },
    faqAnswer: {
        fontSize: 14,
        color: '#546E7A',
        lineHeight: 22,
    },
    contactContainer: {
        gap: 12,
    },
    contactItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FAFAFA',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    contactIconWrapper: {
        width: 56,
        height: 56,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    contactIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    contactInfo: {
        flex: 1,
    },
    contactTitle: {
        fontSize: 15,
        color: '#212121',
        fontWeight: '600',
        marginBottom: 2,
    },
    contactValue: {
        fontSize: 13,
        color: '#78909C',
    },
    contactArrow: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F5F5F5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    feedbackSection: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 24,
        marginHorizontal: 16,
        marginBottom: 24,
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#1565C0',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
    },
    feedbackIcon: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#E3F2FD',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    feedbackTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#212121',
        marginBottom: 8,
        textAlign: 'center',
    },
    feedbackDescription: {
        fontSize: 14,
        color: '#78909C',
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 20,
    },
    feedbackButton: {
        backgroundColor: '#1565C0',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 32,
        borderRadius: 12,
        gap: 8,
        elevation: 4,
        shadowColor: '#1565C0',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    feedbackButtonText: {
        color: 'white',
        fontSize: 15,
        fontWeight: '700',
    },
});

export default HelpScreen;