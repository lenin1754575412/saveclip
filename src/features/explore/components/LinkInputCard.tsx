import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { toAppError, userMessage } from '@/core/api/errors';
import { validatePageUrl } from '@/core/security/validateUrl';
import { Card, GradientButton, Icon, SectionLabel, Text, showToast } from '@/shared/components';
import { useTheme } from '@/shared/theme';

/**
 * Enlace pegado manualmente (opción secundaria al navegador interno).
 * Valida contra la allowlist y abre el flujo de calidades de `onSubmit`.
 */
export function LinkInputCard({ onSubmit }) {
  const { colors } = useTheme();
  const [url, setUrl] = useState('');
  const [error, setError] = useState(null);

  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) {
      setUrl(text.trim());
      setError(null);
    }
  };

  const analyze = () => {
    try {
      onSubmit(validatePageUrl(url));
      setError(null);
    } catch (e) {
      const message = userMessage(toAppError(e).code);
      setError(message);
      showToast(message, 'error');
    }
  };

  return (
    <Card className="gap-4">
      <SectionLabel label="Enlace multimedia" icon="link" tone="primary" />

      <View
        className={`min-h-[52px] flex-row items-center gap-2 rounded-xl border bg-background px-3 dark:bg-background-dark ${
          error ? 'border-error' : 'border-outline dark:border-outline-dark'
        }`}
      >
        <Icon name="play-circle-outline" size={20} muted />
        <TextInput
          value={url}
          onChangeText={(text) => {
            setUrl(text);
            setError(null);
          }}
          placeholder="https://www.tiktok.com/@creador/video/..."
          placeholderTextColor={colors.contentMuted}
          accessibilityLabel="Enlace del video"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={analyze}
          className="flex-1 py-3 font-body text-sm text-content dark:text-content-dark"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pegar"
          onPress={paste}
          className="min-h-[36px] flex-row items-center gap-1 rounded-lg border border-primary-500/40 bg-primary-500/10 px-3 active:opacity-80"
        >
          <Icon name="content-paste" size={14} color="#FF4757" />
          <Text variant="label" className="text-xs text-primary-500 dark:text-primary-500">
            Pegar
          </Text>
        </Pressable>
      </View>

      {error ? (
        <Text variant="caption" tone="error">
          {error}
        </Text>
      ) : null}

      <GradientButton label="Analizar y Descargar" icon="bolt" disabled={url.trim().length === 0} onPress={analyze} />
    </Card>
  );
}
