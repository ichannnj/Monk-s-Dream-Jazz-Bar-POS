import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Link, Sparkles, Check } from 'lucide-react-native';
import { TouchTextInput } from '@/features/shared';
import { IMAGE_PRESETS, ImagePreset } from './presets';

export interface AdminItemPresetsTabProps {
  imageUrl: string;
  onSelectPreset: (url: string) => void;
  onClearImage: () => void;
  onChangeUrl: (url: string) => void;
}

export const AdminItemPresetsTab: React.FC<AdminItemPresetsTabProps> = ({
  imageUrl,
  onSelectPreset,
  onClearImage,
  onChangeUrl,
}) => {
  return (
    <View className="gap-4">
      <TouchTextInput
        label="Photo URL"
        leftElement={<Link size={18} color="#706864" strokeWidth={2.2} />}
        value={imageUrl}
        onChangeText={onChangeUrl}
        onClear={onClearImage}
        clearable
        placeholder="https://images.unsplash.com/..."
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Photo URL"
      />

      <View className="gap-2">
        <View className="flex-row items-center gap-2">
          <Sparkles size={16} color="#810021" strokeWidth={2.2} />
          <Text className="text-base font-extrabold text-ledger-ink">Curated Presets</Text>
        </View>

        <View className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {IMAGE_PRESETS.map((preset: ImagePreset) => {
            const isSelected = imageUrl === preset.url;
            return (
              <Pressable
                key={preset.label}
                onPress={() => onSelectPreset(preset.url)}
                className={`min-h-[64px] flex-row items-center p-2.5 rounded-xl border gap-3 active:scale-[0.985] ${
                  isSelected
                    ? 'border-velvet bg-velvet-subtle'
                    : 'border-ledger-border bg-ledger-card'
                }`}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Select ${preset.label} preset`}
              >
                <Image
                  source={{ uri: preset.url }}
                  style={{ width: 48, height: 48, borderRadius: 10 }}
                  contentFit="cover"
                  transition={150}
                />
                <View className="flex-1 min-w-0">
                  <Text
                    className={`text-base font-bold ${
                      isSelected ? 'text-velvet' : 'text-ledger-ink'
                    }`}
                    numberOfLines={1}
                  >
                    {preset.label}
                  </Text>
                  <Text className="text-base text-ledger-muted" numberOfLines={1}>
                    {preset.category}
                  </Text>
                </View>
                {isSelected ? (
                  <View className="w-7 h-7 rounded-full bg-velvet items-center justify-center shrink-0">
                    <Check size={14} color="#F5F3EB" strokeWidth={3} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};
