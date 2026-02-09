import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

type IconName = keyof typeof MaterialIcons.glyphMap;

const ConsultationCard = ({ icon, title, onPress }: { icon: IconName; title: string; onPress: () => void }) => (
  <TouchableOpacity style={styles.card} onPress={onPress}>
    <MaterialIcons name={icon} size={32} color="#4CAF50" />
    <Text style={styles.cardTitle}>{title}</Text>
    <MaterialIcons name="chevron-right" size={24} color="#999" />
  </TouchableOpacity>
);

const HealthTipCard = ({ title, description, imageUrl }: { title: string; description: string; imageUrl: string }) => (
  <TouchableOpacity style={styles.tipCard}>
    <View style={styles.tipContent}>
      <Text style={styles.tipTitle}>{title}</Text>
      <Text style={styles.tipDescription}>{description}</Text>
    </View>
    <Image source={{ uri: imageUrl }} style={styles.tipImage} />
  </TouchableOpacity>
);

export default function AIConsultation() {
  const router = useRouter();

  const handleConsultation = (type: 'image' | 'voice' | 'video') => {
    router.push(`/consultation/${type}`);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>欢迎询诊</Text>

      <View style={styles.cardContainer}>
        <ConsultationCard
          icon="image"
          title="图文问诊"
          onPress={() => handleConsultation('image')}
        />
        <ConsultationCard
          icon="mic"
          title="语音问诊"
          onPress={() => handleConsultation('voice')}
        />
        <ConsultationCard
          icon="videocam"
          title="视频问诊"
          onPress={() => handleConsultation('video')}
        />
      </View>

      <Text style={styles.sectionTitle}>健康小贴士</Text>
      <View style={styles.tipContainer}>
        <HealthTipCard
          title="秋季养生指南"
          description="秋季如何养生，预防感冒"
          imageUrl="https://example.com/health1.jpg"
        />
        <HealthTipCard
          title="合理使用保健品"
          description="科学正确使用保健品，提高免疫力"
          imageUrl="https://example.com/health2.jpg"
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#333',
  },
  cardContainer: {
    gap: 16,
    marginBottom: 32,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 16,
    color: '#333',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  tipContainer: {
    gap: 16,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tipContent: {
    flex: 1,
    padding: 16,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
    color: '#333',
  },
  tipDescription: {
    fontSize: 14,
    color: '#666',
  },
  tipImage: {
    width: 100,
    height: '100%',
  },
}); 