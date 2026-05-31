import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import api from '../services/apiClient';
import { endpoints } from '../constants/api';
import { getApiError } from '../utils/apiError';

export default function VisitExecutionScreen({ route, navigation }) {
  const { visitaId, pdv, orden } = route.params ?? {};
  const [submitting, setSubmitting] = useState(false);

  const codigo = useMemo(() => pdv?.codigo_gv ?? '—', [pdv]);
  const nombre = useMemo(() => pdv?.nombre_pdv ?? 'PDV', [pdv]);
  const direccion = useMemo(() => pdv?.direccion ?? '—', [pdv]);

  async function finalizeVisit() {
    if (!visitaId || submitting) return;
    setSubmitting(true);
    try {
      await api.post(endpoints.registrarTiempo(visitaId), { tiempo_real_min: 20 });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'No se pudo finalizar la visita'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {orden != null ? (
          <>
            <Text style={styles.label}>Parada</Text>
            <Text style={styles.value}>#{orden}</Text>
          </>
        ) : null}

        <Text style={styles.label}>Código</Text>
        <Text style={styles.value}>{String(codigo)}</Text>

        <Text style={styles.label}>Nombre</Text>
        <Text style={styles.value}>{String(nombre)}</Text>

        <Text style={styles.label}>Dirección</Text>
        <Text style={styles.value}>{String(direccion)}</Text>
      </View>

      <Pressable
        style={[styles.button, submitting ? styles.buttonDisabled : null]}
        onPress={finalizeVisit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Finalizar visita</Text>
        )}
      </Pressable>

      <Text style={styles.hint}>
        Registra el tiempo real y vuelve a tu ruta principal.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16, justifyContent: 'space-between' },
  card: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#FAFAFA',
    gap: 10,
  },
  label: { color: '#6B7280', fontWeight: '800', fontSize: 12 },
  value: { fontSize: 16, fontWeight: '900', color: '#111827' },
  button: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  buttonDisabled: { backgroundColor: '#FCA5A5' },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  hint: { color: '#6B7280', fontSize: 12, marginTop: 10 },
});
