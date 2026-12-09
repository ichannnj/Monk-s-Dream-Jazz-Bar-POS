import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronDown, Check, X } from 'lucide-react-native';
import { ResponsiveModal } from './ResponsiveModal';

export interface MultiSelectTagOption {
  value: string;
  label: string;
  badge?: string;
}

export interface PosMultiSelectDropdownProps {
  label: string;
  options: MultiSelectTagOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  sheetTitle?: string;
  variant?: 'danger' | 'success' | 'default';
  icon?: React.ComponentType<{ size?: number; color?: string }>;
}

export const PosMultiSelectDropdown: React.FC<PosMultiSelectDropdownProps> = ({
  label,
  options,
  selectedValues,
  onChange,
  placeholder = 'None selected',
  sheetTitle,
  variant = 'default',
  icon: IconComponent,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOption = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter((v) => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          tagBg: 'bg-status-error-subtle border-status-error/30',
          tagText: 'text-status-error',
          accent: '#9F1239',
          iconColor: '#9F1239',
          checkBg: 'bg-status-error border-status-error',
        };
      case 'success':
        return {
          tagBg: 'bg-status-ready-subtle border-status-ready/30',
          tagText: 'text-status-ready',
          accent: '#1F7A4C',
          iconColor: '#1F7A4C',
          checkBg: 'bg-status-ready border-status-ready',
        };
      default:
        return {
          tagBg: 'bg-velvet-subtle border-velvet/30',
          tagText: 'text-velvet',
          accent: '#810021',
          iconColor: '#706864',
          checkBg: 'bg-velvet border-velvet',
        };
    }
  };

  const currentStyles = getVariantStyles();

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-base font-semibold text-ledger-ink flex-1">{label}</Text>
        {selectedValues.length > 0 && (
          <Pressable
            onPress={() => onChange([])}
            className="min-h-[48px] px-3 items-center justify-center rounded-xl active:bg-ledger-canvas"
            accessibilityRole="button"
            accessibilityLabel="Clear all selected options"
          >
            <Text className="text-base font-semibold text-ledger-muted">Clear all</Text>
          </Pressable>
        )}
      </View>

      {/* Trigger Button */}
      <Pressable
        onPress={() => setIsOpen(true)}
        className="min-h-[48px] flex-row items-center justify-between rounded-xl border border-ledger-border bg-ledger-card px-3.5 py-2 active:bg-ledger-canvas"
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <View className="flex-1 flex-row items-center flex-wrap gap-1.5 mr-2">
          {IconComponent && (
            <View className="mr-1">
              <IconComponent size={18} color={currentStyles.iconColor} />
            </View>
          )}

          {selectedValues.length === 0 ? (
            <Text className="text-base text-ledger-subtle font-medium">{placeholder}</Text>
          ) : (
            selectedValues.map((val) => {
              const opt = options.find((o) => o.value === val);
              const displayLabel = opt ? opt.label : val;
              return (
                <View
                  key={val}
                  className={`flex-row items-center rounded-lg border px-2.5 py-1 ${currentStyles.tagBg}`}
                >
                  <Text className={`text-base font-bold mr-1.5 ${currentStyles.tagText}`}>
                    {displayLabel}
                  </Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      toggleOption(val);
                    }}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${displayLabel}`}
                  >
                    <X size={16} color={currentStyles.accent} />
                  </Pressable>
                </View>
              );
            })
          )}
        </View>

        <View className="flex-row items-center gap-2">
          {selectedValues.length > 0 && (
            <View className="rounded-full bg-ledger-canvas border border-ledger-border px-2.5 py-0.5">
              <Text className="text-base font-extrabold text-ledger-ink tabular-nums">
                {selectedValues.length}
              </Text>
            </View>
          )}
          <ChevronDown size={18} color="#706864" />
        </View>
      </Pressable>

      {/* Multi-Select Modal Sheet */}
      <ResponsiveModal
        visible={isOpen}
        onClose={() => setIsOpen(false)}
        title={sheetTitle || label}
        headerIcon={
          IconComponent ? <IconComponent size={20} color={currentStyles.accent} /> : undefined
        }
        size="sm"
        phonePresentation="sheet"
        footer={
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-base text-ledger-muted font-medium tabular-nums">
              {selectedValues.length} of {options.length} selected
            </Text>
            <Pressable
              onPress={() => setIsOpen(false)}
              className="min-h-[48px] min-w-[48px] px-6 items-center justify-center rounded-xl bg-velvet active:bg-velvet-strong"
              accessibilityRole="button"
              accessibilityLabel="Done"
            >
              <Text className="text-base font-bold text-ledger-surface">Done</Text>
            </Pressable>
          </View>
        }
      >
        <View className="gap-1.5">
          {options.map((option) => {
            const isSelected = selectedValues.includes(option.value);
            return (
              <Pressable
                key={option.value}
                onPress={() => toggleOption(option.value)}
                className={`min-h-[48px] flex-row items-center justify-between rounded-xl px-4 py-3 border ${
                  isSelected
                    ? currentStyles.tagBg
                    : 'bg-ledger-card border-ledger-border active:bg-ledger-canvas'
                }`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
              >
                <Text
                  className={`text-base font-semibold flex-1 mr-3 ${
                    isSelected ? currentStyles.tagText : 'text-ledger-ink'
                  }`}
                >
                  {option.label}
                </Text>

                <View
                  className={`h-6 w-6 rounded-md items-center justify-center border ${
                    isSelected
                      ? currentStyles.checkBg
                      : 'bg-ledger-card border-ledger-border-strong'
                  }`}
                >
                  {isSelected && <Check size={14} color="#F5F3EB" strokeWidth={3} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ResponsiveModal>
    </View>
  );
};
