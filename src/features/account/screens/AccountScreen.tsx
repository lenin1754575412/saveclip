import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { env } from '@/core/config/env';
import { useAccountStore } from '@/features/account/account.store';
import { Button, Card, Header, Screen, Text } from '@/shared/components';
import { useTheme } from '@/shared/theme';

export function AccountScreen() {
  const account = useAccountStore();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const configured = env.provider === 'real' && Boolean(env.resolverUrl);
  const busy = account.status === 'loading';

  const login = () => {
    void account.login(email.trim(), password);
  };

  return (
    <Screen scroll>
      <Header title="Cuenta" showBack />
      <Card className="gap-4">
        <Text variant="heading">Acceso de administrador</Text>
        {account.role === 'ADMIN' ? (
          <>
            <Text>Sesión de administrador activa.</Text>
            {account.error ? <Text tone="error">{account.error}</Text> : null}
            <Button label="Cerrar sesión" variant="outlined" loading={busy} onPress={() => void account.logout()} />
          </>
        ) : (
          <>
            <Text variant="caption" tone="muted">
              Inicia sesión con las credenciales de administrador.
            </Text>
            <View className="gap-3">
              <TextInput
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                placeholder="Correo"
                placeholderTextColor={colors.contentMuted}
                accessibilityLabel="Correo de administrador"
                className="min-h-[48px] rounded-xl border border-outline px-4 font-body text-base text-content dark:border-outline-dark dark:text-content-dark"
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                autoComplete="current-password"
                secureTextEntry
                placeholder="Contraseña"
                placeholderTextColor={colors.contentMuted}
                accessibilityLabel="Contraseña de administrador"
                className="min-h-[48px] rounded-xl border border-outline px-4 font-body text-base text-content dark:border-outline-dark dark:text-content-dark"
              />
            </View>
            {account.error ? <Text tone="error">{account.error}</Text> : null}
            {!configured ? (
              <Text variant="caption" tone="muted">
                El inicio de sesión requiere conectar la app al backend real.
              </Text>
            ) : null}
            <Button
              label="Iniciar sesión"
              icon="login"
              loading={busy}
              disabled={!configured || !email.trim() || !password}
              onPress={login}
            />
          </>
        )}
      </Card>
    </Screen>
  );
}
