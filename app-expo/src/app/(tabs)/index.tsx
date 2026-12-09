import { colors, fonts } from '@/constants/these';
import {
  ApiAuthError,
  getMyCredentialRequest,
  logoutRequest,
  StudentProfileData,
} from '@/services/api';
import { getToken, removeToken } from '@/services/storage';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/*
|==============================================================================
| Pantalla Principal: Credencial Digital Estudiantil ITSS
|==============================================================================
|
| CONEXIONES IMPLEMENTADAS AQUÍ:
| 1. Lee el token Sanctum guardado (`getToken()` en `src/services/storage.ts`).
| 2. Consulta `GET /api/credential` (`getMyCredentialRequest`) en Laravel.
|    Laravel devuelve exclusivamente la credencial del alumno dueño del token.
| 3. Si el servidor responde 401/403 (token vencido o cuenta desactivada desde
|    Filament), elimina el token local y regresa automáticamente al login (`/`).
| 4. Renderiza el código QR verificable usando `expo-image` a partir de
|    `credential.qr_svg_data_uri` (generado por `StudentCredentialResource.php`).
|
*/

export default function CredentialScreen() {
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  const loadCredential = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const token = await getToken();
      if (!token) {
        router.replace('/');
        return;
      }

      // CONEXIÓN CON LARAVEL: GET /api/credential
      const data = await getMyCredentialRequest(token);
      setProfile(data);
    } catch (err) {
      if (err instanceof ApiAuthError) {
        await removeToken();
        router.replace('/');
        return;
      }

      setError(err instanceof Error ? err.message : 'No se pudo cargar tu credencial.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCredential(false);
  }, [loadCredential]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const token = await getToken();
      if (token) {
        // CONEXIÓN CON LARAVEL: POST /api/logout (revoca token en Sanctum)
        await logoutRequest(token);
      }
    } finally {
      await removeToken();
      setLoggingOut(false);
      router.replace('/');
    }
  };

  if (loading) {
    return (
      <LinearGradient colors={['#C8DFF0', '#E3F0F1', '#F1F4F7']} style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando tu credencial digital...</Text>
      </LinearGradient>
    );
  }

  const student = profile?.student;
  const career = profile?.career;
  const credential = profile?.credential;

  const badgeStyle =
    !credential
      ? styles.badgePending
      : credential.verification_status === 'valid'
        ? styles.badgeValid
        : credential.verification_status === 'expired'
          ? styles.badgeExpired
          : styles.badgeInactive;

  const badgeTextStyle =
    !credential
      ? styles.badgeTextPending
      : credential.verification_status === 'valid'
        ? styles.badgeTextValid
        : credential.verification_status === 'expired'
          ? styles.badgeTextExpired
          : styles.badgeTextInactive;

  return (
    <LinearGradient colors={['#C8DFF0', '#E3F0F1', '#F1F4F7']} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCredential(true)}
              tintColor={colors.primary}
            />
          }
        >
          {/* Barra superior */}
          <View style={styles.topRow}>
            <View>
              <Text style={styles.pageTitle}>Mi Credencial</Text>
              <Text style={styles.pageSubtitle}>Desliza hacia abajo para actualizar</Text>
            </View>
            <Pressable
              onPress={handleLogout}
              disabled={loggingOut}
              style={({ pressed }) => [styles.logoutChip, pressed && { opacity: 0.75 }]}
            >
              <Text style={styles.logoutChipText}>
                {loggingOut ? 'Saliendo...' : 'Cerrar sesión'}
              </Text>
            </Pressable>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={() => loadCredential(false)} style={styles.retryButton}>
                <Text style={styles.retryButtonText}>Reintentar</Text>
              </Pressable>
            </View>
          ) : null}

          {student ? (
            <View style={styles.card}>
              {/* Encabezado institucional ITSS */}
              <LinearGradient
                colors={['#17365d', '#22558d']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardHeader}
              >
                <View style={styles.institutionRow}>
                  <View style={styles.logoCircle}>
                    <Text style={styles.logoCircleText}>ITSS</Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.institutionName}>
                      Instituto Tecnológico Superior de la Región Sierra
                    </Text>
                    <Text style={styles.institutionSub}>CREDENCIAL DIGITAL ESTUDIANTIL</Text>
                  </View>
                </View>
              </LinearGradient>

              {/* Cuerpo: Fotografía + Datos del Estudiante */}
              <View style={styles.cardBody}>
                <View style={styles.identityRow}>
                  {student.photo_url ? (
                    <Image
                      source={{ uri: student.photo_url }}
                      style={styles.photo}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.initialsBox}>
                      <Text style={styles.initialsText}>{student.initials}</Text>
                    </View>
                  )}

                  <View style={styles.flex}>
                    <Text style={styles.studentName}>{student.full_name}</Text>
                    <Text style={styles.studentNumber}>Matrícula: {student.student_number}</Text>
                    <View style={[styles.statusBadge, badgeStyle]}>
                      <Text style={[styles.statusBadgeText, badgeTextStyle]}>
                        {credential ? credential.verification_label : 'Sin credencial asignada'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Rejilla de datos académicos */}
                <View style={styles.infoGrid}>
                  <View style={styles.infoBlockFull}>
                    <Text style={styles.infoLabel}>CARRERA</Text>
                    <Text style={styles.infoValue}>
                      {career ? `${career.name} (${career.code})` : 'Sin carrera asignada'}
                    </Text>
                  </View>

                  <View style={styles.infoBlockHalf}>
                    <Text style={styles.infoLabel}>SEMESTRE</Text>
                    <Text style={styles.infoValue}>{student.semester}.º semestre</Text>
                  </View>

                  <View style={styles.infoBlockHalf}>
                    <Text style={styles.infoLabel}>NO. CREDENCIAL</Text>
                    <Text style={styles.infoValue}>
                      {credential?.credential_number ?? 'Pendiente'}
                    </Text>
                  </View>

                  <View style={styles.infoBlockHalf}>
                    <Text style={styles.infoLabel}>EMISIÓN</Text>
                    <Text style={styles.infoValue}>{credential?.issued_at ?? 'Sin asignar'}</Text>
                  </View>

                  <View style={styles.infoBlockHalf}>
                    <Text style={styles.infoLabel}>VIGENCIA</Text>
                    <Text style={styles.infoValue}>
                      {credential?.expires_at ?? 'Sin vencimiento'}
                    </Text>
                  </View>
                </View>

                {/* Código QR institucional verificable */}
                <View style={styles.qrSection}>
                  <Text style={styles.qrTitle}>CÓDIGO QR DE VERIFICACIÓN</Text>
                  {credential?.qr_svg_data_uri ? (
                    <View style={styles.qrBox}>
                      <Image
                        source={{ uri: credential.qr_svg_data_uri }}
                        style={styles.qrImage}
                        contentFit="contain"
                      />
                    </View>
                  ) : (
                    <View style={styles.qrPlaceholder}>
                      <Text style={styles.qrPlaceholderText}>
                        Tu código QR aparecerá aquí cuando Servicios Escolares asigne tu credencial.
                      </Text>
                    </View>
                  )}
                  <Text style={styles.qrHint}>
                    Presenta este código al personal autorizado para validar tu vigencia y registrar
                    asistencia en eventos del ITSS.
                  </Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.cardFooterText}>
                  Documento digital oficial de identificación institucional — ITSS
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: fonts.medium,
    color: colors.ink,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 110,
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: fonts.extrabold,
    color: colors.ink,
  },
  pageSubtitle: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.muted,
    marginTop: 2,
  },
  logoutChip: {
    backgroundColor: 'rgba(12, 65, 91, 0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(12, 65, 91, 0.2)',
  },
  logoutChipText: {
    color: colors.primary,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  errorBox: {
    backgroundColor: '#FFF1F1',
    borderColor: '#EFA3A3',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    alignItems: 'center',
  },
  errorText: {
    color: '#A11A1A',
    fontSize: 13,
    fontFamily: fonts.medium,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D8DEE8',
    shadowColor: '#17365D',
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  cardHeader: {
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  institutionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#E8AD29',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  logoCircleText: {
    color: colors.white,
    fontSize: 12,
    fontFamily: fonts.extrabold,
  },
  institutionName: {
    color: colors.white,
    fontSize: 13,
    fontFamily: fonts.bold,
    lineHeight: 18,
  },
  institutionSub: {
    color: '#E8AD29',
    fontSize: 10,
    fontFamily: fonts.extrabold,
    letterSpacing: 1.2,
    marginTop: 4,
  },
  cardBody: {
    padding: 18,
    gap: 18,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  photo: {
    width: 82,
    height: 98,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E8AD29',
    backgroundColor: '#EDF2F7',
  },
  initialsBox: {
    width: 82,
    height: 98,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E8AD29',
    backgroundColor: '#EDF2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    color: '#17365D',
    fontSize: 26,
    fontFamily: fonts.extrabold,
  },
  studentName: {
    fontSize: 18,
    fontFamily: fonts.extrabold,
    color: '#172033',
    lineHeight: 22,
  },
  studentNumber: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: '#5F6B7A',
    marginTop: 4,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontFamily: fonts.bold,
  },
  badgeValid: { backgroundColor: '#ECFDF3', borderColor: '#86D5A6' },
  badgeTextValid: { color: '#08783F' },
  badgeExpired: { backgroundColor: '#FFF8E8', borderColor: '#F1C46D' },
  badgeTextExpired: { color: '#995F00' },
  badgeInactive: { backgroundColor: '#FFF1F1', borderColor: '#EFA3A3' },
  badgeTextInactive: { color: '#A11A1A' },
  badgePending: { backgroundColor: '#F3F4F6', borderColor: '#C5CCD6' },
  badgeTextPending: { color: '#596273' },

  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E9F0',
  },
  infoBlockFull: {
    width: '100%',
  },
  infoBlockHalf: {
    width: '47%',
  },
  infoLabel: {
    fontSize: 10,
    fontFamily: fonts.semibold,
    color: '#7A8495',
    letterSpacing: 0.8,
  },
  infoValue: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: '#172033',
    marginTop: 2,
  },

  qrSection: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
  },
  qrTitle: {
    fontSize: 11,
    fontFamily: fonts.bold,
    color: colors.label,
    letterSpacing: 1.4,
  },
  qrBox: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D8DEE8',
    backgroundColor: colors.white,
  },
  qrImage: {
    width: 196,
    height: 196,
  },
  qrPlaceholder: {
    width: 196,
    minHeight: 140,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#C5CCD6',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  qrPlaceholderText: {
    fontSize: 12,
    fontFamily: fonts.medium,
    color: '#7A8495',
    textAlign: 'center',
  },
  qrHint: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  cardFooter: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E5E9F0',
  },
  cardFooterText: {
    fontSize: 11,
    fontFamily: fonts.medium,
    color: '#667085',
    textAlign: 'center',
  },
});
