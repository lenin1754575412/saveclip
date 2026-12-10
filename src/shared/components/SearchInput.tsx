import type { TextInputProps } from 'react-native';
import { TextInput, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

type SearchInputProps = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export function SearchInput({ value, onChangeText, placeholder = 'Buscar', className, ...props }: SearchInputProps) {
  const { colors } = useTheme();

  return (
    <View
      className={cn(
        'min-h-[48px] flex-row items-center gap-3 rounded-xl border border-outline bg-surface px-4 dark:border-outline-dark dark:bg-surface-dark',
        className,
      )}
    >
      <Icon name="search" size={22} muted />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.contentMuted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        className="flex-1 py-3 font-label text-base text-content dark:text-content-dark"
        {...props}
      />
    </View>
  );
}
