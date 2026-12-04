import { useState } from 'react';
import { View } from 'react-native';

import { palettes } from '@/shared/theme';
import {
  Button,
  Card,
  Chip,
  Header,
  IconButton,
  ProgressBar,
  Screen,
  SearchInput,
  Text,
} from '@/shared/components';

const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

/** Pantalla solo para desarrollo: muestra la paleta, tipografía y componentes (réplica del moodboard). */
export function DesignSystemScreen() {
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState('Todos');

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <Header title="Sistema de diseño" subtitle="Solo desarrollo" showBack />

      <Text variant="heading" className="mb-2">Paleta</Text>
      {Object.entries(palettes).map(([name, scale]) => (
        <Card key={name} className="mb-3 gap-2">
          <Text variant="label" className="capitalize">{name}</Text>
          <View className="h-8 flex-row overflow-hidden rounded-lg">
            {STEPS.map((step) => (
              <View key={step} style={{ flex: 1, backgroundColor: scale[step] }} />
            ))}
          </View>
        </Card>
      ))}

      <Text variant="heading" className="mb-2 mt-2">Tipografía</Text>
      <Card className="mb-3 gap-1">
        <Text variant="display">Aa</Text>
        <Text variant="title">Headline — Space Grotesk</Text>
        <Text variant="body">Body — Inter, para lectura cómoda.</Text>
        <Text variant="label">Label — Space Grotesk</Text>
        <Text variant="caption" tone="muted">Caption — texto secundario</Text>
      </Card>

      <Text variant="heading" className="mb-2">Botones</Text>
      <Card className="mb-3 gap-3">
        <View className="flex-row gap-3">
          <Button label="Primary" className="flex-1" />
          <Button label="Secondary" variant="secondary" className="flex-1" />
        </View>
        <View className="flex-row gap-3">
          <Button label="Inverted" variant="inverted" className="flex-1" />
          <Button label="Outlined" variant="outlined" className="flex-1" />
        </View>
        <Button label="Con ícono" icon="edit" fullWidth />
        <Button label="Cargando" loading fullWidth />
        <View className="flex-row justify-center gap-3">
          <IconButton icon="auto-fix-high" tone="primary" accessibilityLabel="Magia" />
          <IconButton icon="category" tone="secondary" accessibilityLabel="Categorías" />
          <IconButton icon="sell" tone="tertiary" accessibilityLabel="Etiqueta" />
          <IconButton icon="delete" tone="danger" accessibilityLabel="Eliminar" />
        </View>
      </Card>

      <Text variant="heading" className="mb-2">Entradas y selección</Text>
      <Card className="mb-3 gap-3">
        <SearchInput value={query} onChangeText={setQuery} placeholder="Search" />
        <View className="flex-row flex-wrap gap-2">
          {['Todos', 'YouTube', 'TikTok'].map((label) => (
            <Chip key={label} label={label} selected={chip === label} onPress={() => setChip(label)} />
          ))}
        </View>
      </Card>

      <Text variant="heading" className="mb-2">Progreso</Text>
      <Card className="gap-4">
        <ProgressBar value={0.7} tone="primary" />
        <ProgressBar value={0.85} tone="secondary" />
        <ProgressBar value={0.5} tone="tertiary" />
      </Card>
    </Screen>
  );
}
