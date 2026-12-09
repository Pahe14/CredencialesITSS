import { colors, fonts } from '@/constants/these';
import {
  API_URL,
  ApiAuthError,
  getMyCredentialRequest,
  logoutRequest,
  StudentProfileData,
} from '@/services/api';
import { getToken, removeToken } from '@/services/storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/*
|==============================================================================
| Pestaña "Mi Cuenta" — Información Académica y Gestión de Sesión
|==============================================================================
|
| CONEXIONES IMPLEMENTADAS AQUÍ:
| - Consulta `GET /api/credential` para mostrar los datos de cuenta del alumno.
| - Permite cerrar sesión de forma segura revocando el token Sanctum en Laravel
|   (`POST /api/logout`) y borrando el token almacenado en el dispositivo.
|
*/

export default function AccountScreen() {
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      try {
        const token = await getToken();
        if (!token) {
          router.replace('/');
          return;
        }

        const data = await getMyCredentialRequest(token);
        if (mounted) {
          setProfile(data);
        }
      } catch (err) {
        if (err instanceof ApiAuthError) {
          await removeToken();
          router.replace('/');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const token = await getToken();
      if (token) {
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
      </LinearGradient>
    );
  }

  const student = profile?.student;
  const career = profile?.career;

  return (
    <LinearGradient colors={['#C8DFF0', '#E3F0F1', '#F1F4F7']} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Mi Cuenta Estudiantil</Text>
          <Text style={styles.subtitle}>
            Datos sincronizados directamente con el servidor del ITSS
          </Text>

          {student ? (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.label}>NOMBRE COMPLETO</Text>
                <Text style={styles.value}>{student.full_name}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.label}>MATRÍCULA</Text>
                <Text style={styles.value}>{student.student_number}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.label}>CORREO INSTITUCIONAL</Text>
                <Text style={styles.value}>{student.institutional_email}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.label}>CARRERA</Text>
                <Text style={styles.value}>{career?.name ?? 'Sin asignar'}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.label}>AÑO DE INGRESO / SEMESTRE</Text>
                <Text style={styles.value}>
                  {student.admission_year ?? 'N/D'} — {student.semester}.º semestre
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>Conexión API activa</Text>
            <Text style={styles.infoUrl}>{API_URL}</Text>
            <Text style={styles.infoHint}>
              Sesión protegida con Laravel Sanctum (token Bearer con expiración automática y
              revocación al cerrar sesión).
            </Text>
          </View>

          <Pressable
            onPress={handleLogout}
            disabled={loggingOut}
            style={({ pressed }) => [styles.logoutButton, (pressed || loggingOut) && { opacity: 0.8 }]}
          >
            <Text style={styles.logoutButtonText}>
              {loggingOut ? 'Cerrando sesión...' : 'Cerrar sesión en este dispositivo'}
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 110,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.extrabold,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: colors.muted,
    marginTop: -8,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#D8DEE8',
    gap: 12,
  },
  row: {
    gap: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#EDF2F7',
  },
  label: {
    fontSize: 10,
    fontFamily: fonts.semibold,
    color: colors.label,
    letterSpacing: 1.2,
  },
  value: {
    fontSize: 15,
    fontFamily: fonts.bold,
    color: colors.ink,
  },
  infoBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D3E1E8',
    gap: 6,
  },
  infoTitle: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: colors.primary,
  },
  infoUrl: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: colors.ink,
  },
  infoHint: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.muted,
    lineHeight: 17,
  },
  logoutButton: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#C53030',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButtonText: {
    color: colors.white,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
});
