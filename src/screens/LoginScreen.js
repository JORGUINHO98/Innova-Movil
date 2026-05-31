import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../services/apiClient';
import { useAuthStore } from '../services/authStore';
import { endpoints } from '../constants/api';
import { getApiError } from '../utils/apiError';
import { colors } from '../constants/theme';

const REMEMBER_KEY = 'camporuta.rememberEmail';

function RadarPattern() {
  const rings = [100, 150, 200, 250];
  return (
    <View style={styles.radarWrap} pointerEvents="none">
      {rings.map((size) => (
        <View
          key={size}
          style={[
            styles.radarRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              marginLeft: -size / 2,
              marginTop: -size / 2,
            },
          ]}
        />
      ))}
      {[0, 45, 90, 135].map((deg) => (
        <View
          key={deg}
          style={[styles.radarLine, { transform: [{ rotate: `${deg}deg` }] }]}
        />
      ))}
      <View style={styles.radarDot} />
    </View>
  );
}

function InputRow({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  showToggle,
  onToggleSecure,
  valid,
  compact,
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={[styles.fieldLabel, compact && styles.fieldLabelCompact]}>{label}</Text>
      <View style={[styles.inputRow, valid && styles.inputRowValid]}>
        <Ionicons name={icon} size={compact ? 16 : 18} color={colors.goldDark} style={styles.inputIcon} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          style={[styles.input, compact && styles.inputCompact]}
        />
        <View style={styles.inputTrailing}>
          {valid ? <Ionicons name="checkmark-circle" size={18} color={colors.success} /> : null}
          {showToggle ? (
            <Pressable onPress={onToggleSecure} hitSlop={8}>
              <Ionicons
                name={secureTextEntry ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function BrandPanel({ insets, compact }) {
  return (
    <LinearGradient
      colors={[colors.charcoal, colors.charcoalMid, '#3A3A3F']}
      style={[styles.brandPanel, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}
    >
      <RadarPattern />
      <View style={styles.brandContent}>
        <View style={styles.logoBox}>
          <Text style={[styles.brandTitle, compact && styles.brandTitleCompact, { marginBottom: 0 }]}>
            Grupo Venado
          </Text>
        </View>
        <Text style={[styles.brandTitle, compact && styles.brandTitleCompact]}>
          Grupo Venado
        </Text>

        <Text style={[styles.brandSubtitle, compact && styles.brandSubtitleCompact]}>
          Monitoreo inteligente y seguimiento GPS en tiempo real para la gestión de reponedores en
          canales mayoristas, minoristas y detallistas.
        </Text>
      </View>
    </LinearGradient>
  );
}

function LoginForm({
  email,
  setEmail,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  remember,
  setRemember,
  loading,
  error,
  emailValid,
  passwordValid,
  canSubmit,
  onSubmit,
  compact,
}) {
  return (
    <View style={styles.formCard}>
      <View style={styles.goldTopBar} />

      <View style={styles.badge}>
        <Ionicons name="map-outline" size={13} color={colors.goldDark} />
        <Text style={styles.badgeText}>PORTAL DE MONITOREO GPS</Text>
      </View>

      <Text style={[styles.formTitle, compact && styles.formTitleCompact]}>Iniciar Sesión</Text>
      <Text style={[styles.formSubtitle, compact && styles.formSubtitleCompact]}>
        Bienvenido al panel logístico. Ingresa tus credenciales corporativas.
      </Text>

      <InputRow
        label="Correo Electrónico"
        icon="mail-outline"
        value={email}
        onChangeText={setEmail}
        placeholder="correo@empresa.com"
        keyboardType="email-address"
        autoCapitalize="none"
        valid={emailValid}
        compact={compact}
      />

      <InputRow
        label="Contraseña"
        icon="lock-closed-outline"
        value={password}
        onChangeText={setPassword}
        placeholder="••••••••"
        secureTextEntry={!showPassword}
        valid={passwordValid}
        showToggle
        onToggleSecure={() => setShowPassword((v) => !v)}
        compact={compact}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={styles.optionsRow}>
        <Pressable style={styles.rememberRow} onPress={() => setRemember((v) => !v)}>
          <View style={[styles.checkbox, remember && styles.checkboxChecked]}>
            {remember ? <Ionicons name="checkmark" size={12} color="#fff" /> : null}
          </View>
          <Text style={styles.rememberText}>Recordar sesión</Text>
        </Pressable>
        <Pressable>
          <Text style={styles.forgotText}>¿Recuperar contraseña?</Text>
        </Pressable>
      </View>

      <Pressable
        style={[styles.submitBtn, (!canSubmit || loading) && styles.submitBtnDisabled]}
        onPress={onSubmit}
        disabled={!canSubmit || loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <View style={styles.submitInner}>
            <Text style={styles.submitText}>Ingresar al Sistema</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </View>
        )}
      </Pressable>

      <Text style={styles.footer}>Soporte TI: soporte@grupovenado.com · Términos de Uso</Text>
    </View>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const loginSuccess = useAuthStore((s) => s.loginSuccess);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const compact = width < 500;
  const useSideBySide = width >= 300;

  useEffect(() => {
    AsyncStorage.getItem(REMEMBER_KEY).then((saved) => {
      if (saved) {
        setEmail(saved);
        setRemember(true);
      }
    });
  }, []);

  const emailValid = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), [email]);
  const passwordValid = useMemo(() => password.length >= 4, [password]);
  const canSubmit = useMemo(() => emailValid && passwordValid, [emailValid, passwordValid]);

  async function onSubmit() {
    if (!canSubmit || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await api.post(endpoints.login, {
        email: email.trim(),
        password,
      });

      const token = res?.data?.token;
      const usuario = res?.data?.usuario;
      const rol = res?.data?.rol;

      if (!token || !usuario) {
        throw new Error('Respuesta de login incompleta');
      }

      if (rol !== 'reponedor') {
        setError('Esta app es solo para reponedores.');
        return;
      }

      if (remember) {
        await AsyncStorage.setItem(REMEMBER_KEY, email.trim());
      } else {
        await AsyncStorage.removeItem(REMEMBER_KEY);
      }

      await loginSuccess({ token, usuario, rol });
    } catch (e) {
      setError(getApiError(e, 'Error al iniciar sesión'));
    } finally {
      setLoading(false);
    }
  }

  const formProps = {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    remember,
    setRemember,
    loading,
    error,
    emailValid,
    passwordValid,
    canSubmit,
    onSubmit,
    compact,
  };

  if (!useSideBySide) {
    return (
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <StatusBar style="light" />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stackedScroll}>
          <BrandPanel insets={insets} compact />
          <View style={[styles.formColumn, styles.formColumnStacked]}>
            <LoginForm {...formProps} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.splitRow}>
        <View style={styles.brandColumn}>
          <BrandPanel insets={insets} compact={compact} />
        </View>

        <KeyboardAvoidingView
          style={styles.formColumn}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.formScroll,
              { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <LoginForm {...formProps} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.offWhite,
  },
  splitRow: {
    flex: 1,
    flexDirection: 'row',
  },
  brandColumn: {
    flex: 0.46,
    minWidth: 140,
  },
  brandPanel: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandContent: {
    zIndex: 1,
    maxWidth: 320,
  },
  radarWrap: {
    position: 'absolute',
    right: -30,
    bottom: 20,
    width: 260,
    height: 260,
    opacity: 0.4,
  },
  radarRing: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  radarLine: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 130,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  radarDot: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 8,
    height: 8,
    marginLeft: -4,
    marginTop: -4,
    borderRadius: 4,
    backgroundColor: colors.gold,
  },
  logoBox: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 8,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  logoImage: { width: 110, height: 44 },
  logoImageCompact: { width: 80, height: 32 },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textLight,
    marginBottom: 10,
  },
  brandTitleCompact: { fontSize: 20 },
  brandSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.85)',
  },
  brandSubtitleCompact: { fontSize: 11, lineHeight: 16 },
  formColumn: {
    flex: 0.54,
    backgroundColor: colors.offWhite,
    minWidth: 160,
  },
  formColumnStacked: {
    flex: undefined,
    paddingHorizontal: 14,
    paddingBottom: 24,
    marginTop: -20,
  },
  formScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  stackedScroll: { flexGrow: 1 },
  formCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 6,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  goldTopBar: {
    height: 4,
    backgroundColor: colors.gold,
    marginHorizontal: -18,
    marginBottom: 14,
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.goldLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.goldDark,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textDark,
    marginBottom: 4,
  },
  formTitleCompact: { fontSize: 20 },
  formSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
    marginBottom: 16,
  },
  formSubtitleCompact: { fontSize: 11, marginBottom: 12 },
  fieldBlock: { marginBottom: 12 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.goldDark,
    marginBottom: 5,
  },
  fieldLabelCompact: { fontSize: 10 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    minHeight: 46,
  },
  inputRowValid: { borderColor: colors.gold },
  inputIcon: { marginRight: 6 },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.textDark,
    paddingVertical: 10,
  },
  inputCompact: { fontSize: 13, paddingVertical: 8 },
  inputTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 6,
  },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  rememberText: { fontSize: 11, color: colors.textMuted },
  forgotText: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  submitBtn: {
    backgroundColor: colors.gold,
    borderRadius: 8,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  submitBtnDisabled: { opacity: 0.55 },
  submitInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  errorText: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 12,
    marginBottom: 10,
  },
  footer: {
    textAlign: 'center',
    fontSize: 10,
    color: colors.textMuted,
    lineHeight: 14,
  },
});
