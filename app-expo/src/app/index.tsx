import { ApiAuthError, getMyCredentialRequest, loginRequest } from '@/services/api';
import { getToken, removeToken, saveToken } from '@/services/storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts } from '../constants/these';

/*
|==============================================================================
| Pantalla de Inicio de Sesión de Estudiantes (diseño original conservado)
|==============================================================================
|
| CONEXIONES AÑADIDAS SOBRE TU PANTALLA ORIGINAL:
| 1. `useEffect` al abrir la app: revisa si ya existe un token Sanctum guardado
|    en `storage.ts` y lo valida con `GET /api/credential` para entrar directo.
| 2. `handleLogin`: conecta tu botón "Iniciar sesión" con `POST /api/login`
|    (`loginRequest` en `src/services/api.ts`), guarda el token con `saveToken`
|    y redirige a `/(tabs)`.
|
*/

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focused, setFocused] = useState<'email' | 'password' | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState('');

  // Verifica si el estudiante ya tenía una sesión activa guardada en el dispositivo.
  useEffect(() => {
    let active = true;

    async function verifyExistingSession() {
      try {
        const storedToken = await getToken();
        if (!storedToken) {
          return;
        }

        // CONEXIÓN CON LARAVEL: valida el token contra GET /api/credential
        await getMyCredentialRequest(storedToken);

        if (active) {
          router.replace('/(tabs)');
        }
      } catch (err) {
        if (err instanceof ApiAuthError) {
          await removeToken();
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    verifyExistingSession();

    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async () => {
    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setError('Ingresa tu correo institucional y tu contraseña.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // CONEXIÓN CON LARAVEL: POST /api/login (StudentAuthController@login)
      const data = await loginRequest(cleanEmail, password);
      await saveToken(data.token);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado');
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <LinearGradient colors={['#C8DFF0', '#E3F0F1', '#F1F4F7']} style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#C8DFF0', '#E3F0F1', '#F1F4F7']} style={styles.flex}>
      {/* Destello menta arriba a la derecha */}
      <LinearGradient
        colors={['rgba(178,230,208,0.75)', 'rgba(178,230,208,0)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.3, y: 0.45 }}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>I</Text>
              </View>
              <View>
                <Text style={styles.brand}>Instituto Tecnologico de la</Text>
                <Text style={styles.brand}>region sierra</Text>
                <Text style={styles.brandSub}>PORTAL ESTUDIANTIL</Text>
              </View>
            </View>

            {/* Título */}
            <Text style={styles.title}>Bienvenido a tu portal</Text>
            <Text style={styles.subtitle}>Ingresa para consultar tu credencial</Text>

            {/* Tarjeta */}
            <View style={styles.card}>
              <Text style={styles.label}>CORREO INSTITUCIONAL</Text>
              <TextInput
                style={[styles.input, focused === 'email' && styles.inputFocused]}
                placeholder="tucorreo@universidad.edu"
                placeholderTextColor={colors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
                editable={!loading}
              />

              <Text style={[styles.label, { marginTop: 18 }]}>CONTRASEÑA</Text>
              <TextInput
                style={[styles.input, focused === 'password' && styles.inputFocused]}
                placeholder="••••••••"
                placeholderTextColor={colors.placeholder}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocused('password')}
                onBlur={() => setFocused(null)}
                editable={!loading}
                onSubmitEditing={handleLogin}
              />

              <Pressable
                style={styles.forgotWrap}
                onPress={() =>
                  setError('Para restablecer tu contraseña, acude a Servicios Escolares del ITSS.')
                }
              >
                <Text style={styles.forgot}>¿Olvidaste tu contraseña?</Text>
              </Pressable>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable
                onPress={handleLogin}
                disabled={loading}
                style={({ pressed }) => [styles.button, (pressed || loading) && { opacity: 0.85 }]}
              >
                <Text style={styles.buttonText}>{loading ? 'Entrando...' : 'Iniciar sesión'}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 32 },

  header: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 48 },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: colors.white, fontSize: 20, fontFamily: fonts.extrabold },
  brand: { fontSize: 16, fontFamily: fonts.bold, color: colors.ink },
  brandSub: {
    fontSize: 11,
    fontFamily: fonts.medium,
    color: colors.muted,
    letterSpacing: 2,
    marginTop: 2,
  },

  title: {
    fontSize: 34,
    lineHeight: 40,
    fontFamily: fonts.extrabold,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.regular,
    color: colors.muted,
    marginTop: 14,
    marginBottom: 36,
  },

  card: {
    backgroundColor: 'rgb(255, 255, 255)',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    shadowColor: '#0E2A3B',
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  label: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: colors.label,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  input: {
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: fonts.medium,
    color: colors.ink,
  },
  inputFocused: { borderColor: colors.primary, borderWidth: 1.5 },

  forgotWrap: { alignSelf: 'flex-end', marginTop: 12, marginBottom: 24 },
  forgot: { fontSize: 13, fontFamily: fonts.semibold, color: colors.primary },

  errorText: {
    color: '#D64545',
    marginBottom: 16,
    textAlign: 'center',
    fontSize: 13,
    fontFamily: fonts.medium,
  },

  button: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: colors.white, fontSize: 16, fontFamily: fonts.bold },
});
