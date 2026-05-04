import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Image, ScrollView, Alert, Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Quest Pool ──────────────────────────────────────────────────────────────
const QUESTS = [
  "Try a food you've never eaten before",
  "Write a handwritten note to someone you appreciate",
  "Take a 10-minute walk somewhere new",
  "Learn 5 words in a language you don't speak",
  "Do something kind for a stranger anonymously",
  "Watch the sunset or sunrise today",
  "Call a friend or family member you haven't spoken to in a while",
  "Draw something — anything — for 5 minutes",
  "Find a new song and listen to the whole album",
  "Cook a meal without following a recipe",
  "Read the first chapter of a book you've been putting off",
  "Take a photo of something beautiful in your everyday environment",
  "Do 20 minutes of a physical activity you don't normally do",
  "Visit a local park, cafe, or shop you've never been to",
  "Write down 3 things you're grateful for — get specific",
  "Reorganize one small corner of your space",
  "Try meditating for 5 minutes",
  "Watch a documentary on a topic you know nothing about",
  "Start a conversation with someone you wouldn't usually talk to",
  "Plan a future adventure, even if it's just a daydream",
];

// ── Helpers ─────────────────────────────────────────────────────────────────
function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function getDailyQuest(dateKey) {
  // Deterministic quest from date so everyone gets the same one each day
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % QUESTS.length;
  }
  return QUESTS[hash];
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function App() {
  const todayKey = getTodayKey();
  const quest = getDailyQuest(todayKey);

  const [completed, setCompleted] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [history, setHistory] = useState([]);

  // Load saved state on mount
  useEffect(() => {
    (async () => {
      try {
        const savedDay = await AsyncStorage.getItem('today_key');
        if (savedDay === todayKey) {
          const savedCompleted = await AsyncStorage.getItem('completed');
          const savedPhoto = await AsyncStorage.getItem('photo');
          setCompleted(savedCompleted === 'true');
          setPhoto(savedPhoto || null);
        }
        const savedHistory = await AsyncStorage.getItem('history');
        if (savedHistory) setHistory(JSON.parse(savedHistory));
      } catch (_) {}
    })();
  }, []);

  // Request camera/gallery permissions
  async function requestPermissions() {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const { status: camStatus } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted' || camStatus !== 'granted') {
        Alert.alert('Permission needed', 'Camera and photo library access are required to snap your quest proof!');
        return false;
      }
    }
    return true;
  }

  // Take photo with camera
  async function takePhoto() {
    const ok = await requestPermissions();
    if (!ok) return;
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setPhoto(uri);
      await AsyncStorage.setItem('photo', uri);
    }
  }

  // Mark quest complete
  async function markComplete() {
    setCompleted(true);
    await AsyncStorage.setItem('today_key', todayKey);
    await AsyncStorage.setItem('completed', 'true');

    // Add to history
    const entry = { date: todayKey, quest, photo };
    const updated = [entry, ...history].slice(0, 30); // keep last 30
    setHistory(updated);
    await AsyncStorage.setItem('history', JSON.stringify(updated));
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <Text style={styles.header}>⚔️ Side Quest</Text>
      <Text style={styles.dateText}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>

      {/* Quest Card */}
      <View style={[styles.card, completed && styles.cardComplete]}>
        <Text style={styles.questLabel}>TODAY'S QUEST</Text>
        <Text style={styles.questText}>{quest}</Text>

        {completed && (
          <Text style={styles.completedBadge}>✅ Quest Complete!</Text>
        )}
      </View>

      {/* Photo Section */}
      {photo ? (
        <View style={styles.photoContainer}>
          <Image source={{ uri: photo }} style={styles.photo} />
          <TouchableOpacity style={styles.retakeBtn} onPress={takePhoto}>
            <Text style={styles.retakeBtnText}>📷 Retake Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.photoBtn} onPress={takePhoto}>
          <Text style={styles.photoBtnText}>📷 Snap Your Proof</Text>
        </TouchableOpacity>
      )}

      {/* Complete Button */}
      {!completed && (
        <TouchableOpacity style={styles.completeBtn} onPress={markComplete}>
          <Text style={styles.completeBtnText}>Mark Quest Complete</Text>
        </TouchableOpacity>
      )}

      {/* History */}
      {history.length > 0 && (
        <View style={styles.historySection}>
          <Text style={styles.historyHeader}>📜 Past Quests</Text>
          {history.map((item, i) => (
            <View key={i} style={styles.historyItem}>
              <Text style={styles.historyDate}>{item.date}</Text>
              <Text style={styles.historyQuest}>{item.quest}</Text>
              {item.photo && (
                <Image source={{ uri: item.photo }} style={styles.historyPhoto} />
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  content: { padding: 24, paddingTop: 60 },

  header: { fontSize: 32, fontWeight: '800', color: '#e2c97e', textAlign: 'center' },
  dateText: { color: '#888', textAlign: 'center', marginBottom: 24, fontSize: 14 },

  card: {
    backgroundColor: '#1c1c2e',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 20,
  },
  cardComplete: { borderColor: '#4caf50' },
  questLabel: { color: '#e2c97e', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 10 },
  questText: { color: '#f0f0f0', fontSize: 20, fontWeight: '600', lineHeight: 28 },
  completedBadge: { color: '#4caf50', marginTop: 14, fontWeight: '700', fontSize: 15 },

  photoBtn: {
    backgroundColor: '#2a2a3e',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#444',
    marginBottom: 16,
  },
  photoBtnText: { color: '#ccc', fontSize: 16 },

  photoContainer: { marginBottom: 16 },
  photo: { width: '100%', height: 220, borderRadius: 12, marginBottom: 10 },
  retakeBtn: { alignItems: 'center' },
  retakeBtnText: { color: '#888', fontSize: 14 },

  completeBtn: {
    backgroundColor: '#e2c97e',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 32,
  },
  completeBtnText: { color: '#0f0f1a', fontWeight: '800', fontSize: 17 },

  historySection: { marginTop: 8 },
  historyHeader: { color: '#e2c97e', fontSize: 18, fontWeight: '700', marginBottom: 16 },
  historyItem: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  historyDate: { color: '#666', fontSize: 12, marginBottom: 4 },
  historyQuest: { color: '#ccc', fontSize: 15, marginBottom: 8 },
  historyPhoto: { width: '100%', height: 140, borderRadius: 8 },
});
