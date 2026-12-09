import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronDown, Check } from 'lucide-react-native';
import { ResponsiveModal } from './ResponsiveModal';

export interface PosDropdownOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  badge?: number | string;
  hasDot?: boolean;
  dotColor?: string;
  icon?: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  variant?: 'default' | 'danger' | 'success' | 'warning' | 'wine';
}

export interface PosDropdownProps<T extends string = string> {
  options: PosDropdownOption<T>[];
  value?: T;
  onChange: (value: T) => void;
  mode?: 'select' | 'action';
  triggerLabel?: string;
  triggerIcon?: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  triggerBadge?: number | string;
  prefixLabel?: string;
  sheetTitle?: string;
  variant?: 'white' | 'wine' | 'dark' | 'burgundy-nav' | 'emerald' | 'amber';
  className?: string;
  accessibilityLabel?: string;
}

export function PosDropdown<T extends string = string>({
  options,
  value,
  onChange,
  mode = 'select',
  triggerLabel,
  triggerIcon: TriggerIcon,
  triggerBadge,
  prefixLabel,
  sheetTitle,
  variant = 'white',
  className = '',
  accessibilityLabel,
}: PosDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedOption =
    mode === 'select' ? options.find((opt) => opt.value === value) || options[0] : undefined;

  const ActiveIcon = mode === 'action' ? TriggerIcon : selectedOption?.icon || TriggerIcon;
  const displayLabel =
    mode === 'action'
      ? triggerLabel || 'Actions'
      : selectedOption?.label || triggerLabel || 'Select';
  const displayBadge = mode === 'action' ? triggerBadge : (selectedOption?.badge ?? triggerBadge);

  const isSolidVariant =
    variant === 'wine' ||
    variant === 'dark' ||
    variant === 'burgundy-nav' ||
    variant === 'emerald' ||
    variant === 'amber';

  const getButtonContainerClass = () => {
    switch (variant) {
      case 'wine':
        return 'bg-velvet border-velvet-strong active:bg-velvet-strong';
      case 'dark':
        return 'bg-ledger-ink border-ledger-ink active:opacity-90';
      case 'burgundy-nav':
        return 'bg-velvet-strong border-velvet active:opacity-90';
      case 'emerald':
        return 'bg-status-ready border-status-ready active:opacity-90';
      case 'amber':
        return 'bg-status-prep border-status-prep active:opacity-90';
      case 'white':
      default:
        return 'bg-ledger-card border-ledger-border active:bg-ledger-canvas';
    }
  };

  const iconColor = isSolidVariant ? '#F5F3EB' : '#810021';
  const chevronColor = isSolidVariant ? '#F5F3EB' : '#706864';

  return (
    <>
      <Pressable
        onPress={() => setIsOpen(true)}
        className={`min-h-[48px] min-w-[48px] flex-row items-center justify-between rounded-xl border px-3.5 py-2 ${getButtonContainerClass()} ${className}`}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || `${prefixLabel || ''} ${displayLabel}`.trim()}
      >
        <View className="flex-row items-center flex-shrink mr-2">
          {ActiveIcon ? (
            <View className="mr-2">
              <ActiveIcon size={18} color={iconColor} strokeWidth={2.2} />
            </View>
          ) : selectedOption?.dotColor ? (
            <View
              className="w-2.5 h-2.5 rounded-full mr-2"
              style={{ backgroundColor: selectedOption.dotColor }}
            />
          ) : null}

          {prefixLabel ? (
            <Text
              className={`text-base font-medium mr-1.5 ${
                isSolidVariant ? 'text-ledger-surface/80' : 'text-ledger-muted'
              }`}
              numberOfLines={1}
            >
              {prefixLabel}
            </Text>
          ) : null}

          <Text
            className={`text-base font-bold flex-shrink ${
              isSolidVariant ? 'text-ledger-surface' : 'text-ledger-ink'
            }`}
            numberOfLines={1}
          >
            {displayLabel}
          </Text>

          {displayBadge !== undefined && displayBadge !== null && displayBadge !== '' ? (
            <View
              className={`ml-2 rounded-lg px-2 py-0.5 ${
                isSolidVariant
                  ? 'bg-ledger-card/20'
                  : 'bg-ledger-canvas border border-ledger-border'
              }`}
            >
              <Text
                className={`text-base font-extrabold tabular-nums ${
                  isSolidVariant ? 'text-ledger-surface' : 'text-ledger-ink'
                }`}
              >
                {displayBadge}
              </Text>
            </View>
          ) : selectedOption?.hasDot ? (
            <View className="ml-2 w-2.5 h-2.5 rounded-full bg-status-prep" />
          ) : null}
        </View>

        <ChevronDown size={18} color={chevronColor} />
      </Pressable>

      <ResponsiveModal
        visible={isOpen}
        onClose={() => setIsOpen(false)}
        title={sheetTitle || prefixLabel?.replace(':', '') || triggerLabel || 'Select Option'}
        size="sm"
        phonePresentation="sheet"
      >
        <View className="gap-2 pb-2">
          {options.map((option) => {
            const isSelected = mode === 'select' && option.value === value;
            const OptionIcon = option.icon;

            const optionIconColor = isSelected
              ? '#810021'
              : option.variant === 'danger'
                ? '#9F1239'
                : option.variant === 'success'
                  ? '#1F7A4C'
                  : option.variant === 'warning'
                    ? '#B86B12'
                    : '#706864';

            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  setIsOpen(false);
                  onChange(option.value);
                }}
                className={`min-h-[52px] flex-row items-center justify-between rounded-xl px-4 py-3 border ${
                  isSelected
                    ? 'bg-velvet-subtle border-velvet/30'
                    : 'bg-ledger-card border-ledger-border active:bg-ledger-canvas'
                }`}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: isSelected }}
              >
                <View className="flex-row items-center flex-1 mr-3">
                  {OptionIcon ? (
                    <View
                      className={`w-10 h-10 rounded-xl items-center justify-center mr-3 ${
                        isSelected ? 'bg-velvet/10' : 'bg-ledger-canvas'
                      }`}
                    >
                      <OptionIcon size={20} color={optionIconColor} strokeWidth={2.2} />
                    </View>
                  ) : option.dotColor ? (
                    <View
                      className="w-3.5 h-3.5 rounded-full mr-3"
                      style={{ backgroundColor: option.dotColor }}
                    />
                  ) : null}

                  <View className="flex-1">
                    <View className="flex-row items-center flex-wrap gap-2">
                      <Text
                        className={`text-base ${
                          isSelected
                            ? 'font-extrabold text-velvet'
                            : option.variant === 'danger'
                              ? 'font-bold text-status-error'
                              : 'font-bold text-ledger-ink'
                        }`}
                      >
                        {option.label}
                      </Text>
                      {option.badge !== undefined && option.badge !== null ? (
                        <View
                          className={`rounded-lg px-2 py-0.5 ${
                            isSelected
                              ? 'bg-velvet'
                              : 'bg-ledger-canvas border border-ledger-border'
                          }`}
                        >
                          <Text
                            className={`text-base font-bold tabular-nums ${
                              isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                            }`}
                          >
                            {option.badge}
                          </Text>
                        </View>
                      ) : option.hasDot ? (
                        <View className="w-2.5 h-2.5 rounded-full bg-status-prep" />
                      ) : null}
                    </View>

                    {option.description ? (
                      <Text className="text-base text-ledger-muted mt-0.5">
                        {option.description}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {isSelected ? <Check size={20} color="#810021" strokeWidth={2.6} /> : null}
              </Pressable>
            );
          })}
        </View>
      </ResponsiveModal>
    </>
  );
}
