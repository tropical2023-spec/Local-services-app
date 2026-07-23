/**
 * T1 placeholder entry point.
 *
 * Deliberately NOT a production screen: no navigation stack, no OAuth
 * buttons, no API integration beyond what's needed to prove the scaffold
 * builds and renders. Real screens (Welcome, SignUp, ChatsHome, etc.) are
 * built starting T4 against the navigation architecture defined in
 * Phase 5, Section 1.1.
 */
import React from 'react';
import { SafeAreaView, StyleSheet, Text } from 'react-native';

export default function App(): React.JSX.Element {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.text}>T1 scaffold -- no production screens yet</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 16,
  },
});
