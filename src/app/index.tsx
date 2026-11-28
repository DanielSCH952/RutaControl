import { StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>RutaControl</Text>
      <Text style={styles.message}>Base técnica iniciada correctamente.</Text>
      <Text style={styles.detail}>Expo Router y SQLite están listos.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: '#FFFFFF',
  },
  title: {
    color: '#17202A',
    fontSize: 32,
    fontWeight: '700',
  },
  message: {
    color: '#17202A',
    fontSize: 18,
    textAlign: 'center',
  },
  detail: {
    color: '#566573',
    fontSize: 16,
    textAlign: 'center',
  },
});
