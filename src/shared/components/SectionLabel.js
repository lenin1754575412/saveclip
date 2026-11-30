import { Text as RNText, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const TONE_COLORS = { primary: '#FF4757', secondary: '#FFA502' };

/** Etiqueta de sección en mayúsculas con ícono opcional y un slot a la derecha. */
export function SectionLabel({ label, icon, tone = 'muted', right, className }) {
  const { colors } = useTheme();
  const color = TONE_COLORS[tone] ?? colors.contentMuted;

  return (
    <View className={cn('flex-row items-center justify-between', className)}>
      <View className="flex-row items-center gap-2">
        {icon ? <Icon name={icon} size={14} color={color} /> : null}
        <RNText
          accessibilityRole="header"
          style={{ color }}
          className="font-label-bold text-[11px] uppercase tracking-widest"
        >
          {label}
        </RNText>
      </View>
      {right}
    </View>
  );
}
