import { useEffect, useState, useMemo } from 'react';
import { View, Text, Image, ActivityIndicator, StyleSheet, Platform, AccessibilityInfo } from 'react-native';
import { Colors, Mono } from '../theme/colors';

interface LoadingScreenProps {
  onComplete?: () => void;
}

// Check reduced motion preference using async initialization
let reducedMotion: boolean = false;

if (Platform.OS === 'ios') {
  const checkReducedMotion = AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
    reducedMotion = enabled;
  });
  // Reduced motion will be set asynchronously on iOS
}

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [isComplete, setIsComplete] = useState(false);
  const loadDelay = reducedMotion ? 400 : 1200;

  useEffect(() => {
    if (isComplete) return;

    let cancelled = false;
    const timerId = setTimeout(() => {
      if (!cancelled) {
        setIsComplete(true);
        onComplete?.();
      }
    }, loadDelay);

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [isComplete, loadDelay]);

  return (
    <View style={styles.container}>
      <Image source={require('../../assets/logo.png')} style={styles.logo} accessibilityLabel="Disha logo" />

      <Text style={styles.title}>DISHA</Text>

      {/* Dynamic status text based on loading progress */}
      <Text style={styles.subtitle}>
        {isComplete ? 'Welcome aboard!' : 'Preparing your navigation...'}
      </Text>

      <ActivityIndicator
        size="large"
        color={Colors.accent}
        style={styles.spinner}
        testID="loading-spinner"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.bg,
  },
  logo: { width: 160, height: 160, marginBottom: 16 },
  title: {
    color: Colors.accent,
    fontFamily: Mono,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    color: Colors.subtext,
    fontSize: 15,
    letterSpacing: 0.25,
    textAlign: 'center',
    marginBottom: 28,
  },
  spinner: {
    position: 'absolute',
    bottom: '15%',
  },
});

