import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Modal,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/apiClient';
import { useAuthStore, getReponedorId } from '../services/authStore';
import { endpoints } from '../constants/api';
import { getApiError } from '../utils/apiError';
import { useTrackingLocation } from '../hooks/useTrackingLocation';
import { registrarPosicionGpsSafe } from '../services/gpsService';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function StatusPill({ estado }) {
  const color = useMemo(() => {
    const s = String(estado ?? '').toLowerCase();
    if (s.includes('pend')) return '#F59E0B';
    if (s.includes('progreso') || s.includes('ejec')) return '#2563EB';
    if (s.includes('complet')) return '#10B981';
    return '#6B7280';
  }, [estado]);

  return (
    <View style={[styles.pill, { backgroundColor: `${color}22`, borderColor: `${color}55` }]}>
      <Text style={[styles.pillText, { color }]}>{String(estado ?? '—')}</Text>
    </View>
  );
}

function pickReponedorRoute(rutas, idReponedor) {
  const mine = (rutas ?? []).filter((r) => r.id_reponedor === idReponedor);
  if (!mine.length) return null;
  const hoy = todayIso();
  return mine.find((r) => r.fecha === hoy) ?? mine[0];
}

export default function HomeRouteScreen({ navigation }) {
  const usuario = useAuthStore((s) => s.usuario);
  const idReponedor = getReponedorId(usuario);

  useTrackingLocation({ intervalMs: 10000 });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [ruta, setRuta] = useState(null);
  const [visitasByPdv, setVisitasByPdv] = useState({});
  const [error, setError] = useState(null);
  const [sendingGps, setSendingGps] = useState(false);
  const [gpsOk, setGpsOk] = useState(null);
  const [gpsIntervalActive, setGpsIntervalActive] = useState(false);
  const [gpsIntervalId, setGpsIntervalId] = useState(null);


  const loadRoute = useCallback(async () => {
    if (!idReponedor) {
      setError('No se encontró el ID del reponedor');
      setLoading(false);
      return;
    }

    setError(null);
    try {
      const rutasRes = await api.get(endpoints.rutas);
      const rutaResumen = pickReponedorRoute(rutasRes?.data ?? [], idReponedor);

      if (!rutaResumen?.id_ruta) {
        setRuta(null);
        setVisitasByPdv({});
        setError('No tienes ruta asignada para hoy');
        return;
      }

      const [detalleRes, visitasRes] = await Promise.all([
        api.get(endpoints.rutaById(rutaResumen.id_ruta)),
        api.get(endpoints.visitasByRuta(rutaResumen.id_ruta)),
      ]);

      const detalle = detalleRes?.data ?? null;
      setRuta(detalle);

      const map = {};
      for (const v of visitasRes?.data ?? []) {
        if (v.id_pdv != null) map[v.id_pdv] = v;
      }
      setVisitasByPdv(map);
    } catch (e) {
      setError(getApiError(e, 'Error al cargar la ruta'));
    }
  }, [idReponedor]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      await loadRoute();
      if (mounted) setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [loadRoute]);

  async function onRefresh() {
    setRefreshing(true);
    await loadRoute();
    setRefreshing(false);
  }

  async function optimizeRoute() {
    if (!ruta?.id_ruta || optimizing) return;
    setOptimizing(true);
    setError(null);
    try {
      const res = await api.post(endpoints.optimizarRuta(ruta.id_ruta));
      const payload = res?.data;
      if (payload?.ruta_puntos) {
        setRuta((prev) => ({ ...(prev ?? {}), ...payload }));
      } else {
        await loadRoute();
      }
    } catch (e) {
      setError(getApiError(e, 'Error al optimizar'));
    } finally {
      setOptimizing(false);
    }
  }

  async function enviarGps() {
    if (!idReponedor) return;

    // Toggle: 1er toque inicia el envío cada 1 minuto, 2do toque detiene.
    if (gpsIntervalActive) {
      if (gpsIntervalId) clearInterval(gpsIntervalId);
      setGpsIntervalId(null);
      setGpsIntervalActive(false);
      return;
    }

    if (sendingGps) return;

    setSendingGps(true);
    setGpsOk(null);
    setError(null);

    const result = await registrarPosicionGpsSafe(idReponedor);
    setSendingGps(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    const { body } = result;
    setGpsOk(body);
    Alert.alert(
      'GPS enviado',
      `Lat: ${body.latitud.toFixed(5)}\nLon: ${body.longitud.toFixed(5)}\nPrecisión: ${body.precision_m} m\nVelocidad: ${body.velocidad_kmh} km/h`
    );
  }

  const points = ruta?.ruta_puntos ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Hola, {usuario?.nombre ?? 'Reponedor'}</Text>
        <Text style={styles.headerSub}>
          {ruta
            ? `Ruta #${ruta.id_ruta} · ${ruta.fecha ?? todayIso()} · ${ruta.estado ?? '—'}`
            : 'Sin ruta activa'}
        </Text>
      </View>

      <Pressable
        style={[styles.gpsButton, sendingGps && styles.gpsButtonDisabled]}
        onPress={enviarGps}
        disabled={sendingGps || !idReponedor}
      >
        {sendingGps ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <View style={styles.gpsButtonInner}>
            <Ionicons name="navigate" size={20} color="#fff" />
            <Text style={styles.gpsButtonText}>Enviar posición GPS</Text>
          </View>
        )}
      </Pressable>

      {gpsOk ? (
        <Text style={styles.gpsSuccess}>
          Último envío: {gpsOk.latitud.toFixed(5)}, {gpsOk.longitud.toFixed(5)} · {gpsOk.precision_m} m
        </Text>
      ) : null}

      {ruta?.id_ruta ? (
        <Pressable style={styles.optimizeButton} onPress={optimizeRoute} disabled={optimizing}>
          <Text style={styles.optimizeButtonText}>
            {optimizing ? 'Optimizando...' : 'Optimizar ruta'}
          </Text>
        </Pressable>
      ) : null}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>Cargando paradas...</Text>
        </View>
      ) : (
        <FlatList
          data={points}
          keyExtractor={(item, idx) =>
            String(item?.id_ruta_punto ?? item?.id_pdv ?? idx)
          }
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={points.length ? { paddingBottom: 24 } : styles.emptyList}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {ruta ? 'La ruta no tiene paradas asignadas.' : 'Pide a tu supervisor que te asigne una ruta.'}
            </Text>
          }
          renderItem={({ item, index }) => {
            const pdv = item?.pdv ?? {};
            const nombre = pdv.nombre_pdv ?? 'PDV';
            const direccion = pdv.direccion ?? '—';
            const codigo = pdv.codigo_gv ?? '';
            const estado = item?.estado ?? visitasByPdv[item?.id_pdv]?.estado;
            const visita = visitasByPdv[item?.id_pdv];
            const visitaId = visita?.id_visita;

            return (
              <Pressable
                style={styles.card}
                onPress={() => {
                  if (!visitaId) {
                    setError('No hay visita registrada para esta parada. Contacta a tu supervisor.');
                    return;
                  }
                  navigation.navigate('VisitExecution', {
                    visitaId,
                    pdv,
                    orden: item?.orden ?? index + 1,
                  });
                }}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.cardOrder}>{item?.orden ?? index + 1}</Text>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {codigo ? `${codigo} · ` : ''}
                    {nombre}
                  </Text>
                  <StatusPill estado={estado} />
                </View>
                <Text style={styles.cardAddress}>{direccion}</Text>
              </Pressable>
            );
          }}
        />
      )}

      <Modal transparent visible={optimizing} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ActivityIndicator size="large" />
            <Text style={styles.modalText}>Optimizando ruta...</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { gap: 4, marginBottom: 12 },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#6B7280', fontSize: 13 },
  gpsButton: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  gpsButtonDisabled: { opacity: 0.7 },
  gpsButtonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gpsButtonText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  gpsSuccess: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
    marginBottom: 10,
  },
  optimizeButton: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  optimizeButtonText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { color: '#6B7280' },
  emptyList: { flexGrow: 1, justifyContent: 'center', paddingVertical: 40 },
  emptyText: { textAlign: 'center', color: '#6B7280', fontSize: 14 },
  card: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#FAFAFA',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardOrder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EEF2FF',
    color: '#3730A3',
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 28,
    fontSize: 13,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', flex: 1 },
  cardAddress: { marginTop: 8, color: '#374151' },
  pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  pillText: { fontWeight: '800', fontSize: 11 },
  errorText: { color: '#DC2626', fontWeight: '700', marginBottom: 10 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCard: {
    width: '80%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 12,
  },
  modalText: { fontWeight: '800', color: '#111827' },
});
