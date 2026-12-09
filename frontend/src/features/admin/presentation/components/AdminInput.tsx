import React, { useState, useRef } from 'react';
import { View, Text, TextInput, type TextInputProps, Platform, Pressable } from 'react-native';
import { X } from 'lucide-react-native';

export interface AdminInputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  containerClassName?: string;
  rightElement?: React.ReactNode;
  leftElement?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
}

export const AdminInput: React.FC<AdminInputProps> = ({
  label,
  error,
  helperText,
  required = false,
  containerClassName = '',
  rightElement,
  leftElement,
  clearable = false,
  onClear,
  value,
  onChangeText,
  style,
  onFocus,
  onBlur,
  className = '',
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const handleClear = () => {
    if (onChangeText) {
      onChangeText('');
    }
    onClear?.();
    inputRef.current?.focus();
  };

  const hasValue = typeof value === 'string' && value.length > 0;
  const showClear = clearable && hasValue;

  const getBorderAndRingClass = () => {
    if (error) {
      return 'border-rose-500 bg-[#F5F3EB] ring-2 ring-rose-500/20';
    }
    if (isFocused) {
      return 'border-[#810021] bg-[#F5F3EB] ring-2 ring-[#810021]/20';
    }
    return 'border-stone-300 bg-[#F5F3EB]';
  };

  return (
    <View className={`w-full ${containerClassName}`}>
      {label && (
        <View className="mb-1.5 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-stone-800">
            {label} {required && <Text className="text-rose-600 font-bold">*</Text>}
          </Text>
        </View>
      )}

      <View
        className={`min-h-[48px] flex-row items-center rounded-xl border px-3.5 transition-all ${getBorderAndRingClass()}`}
        style={Platform.OS === 'web' ? ({ outline: 'none' } as any) : undefined}
      >
        {leftElement && (
          <View className="mr-2.5 shrink-0 items-center justify-center">{leftElement}</View>
        )}

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor="#706864"
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={[
            { fontSize: 16 }, // Enforce >= 16px to prevent iOS Safari auto-zoom
            Platform.OS === 'web' ? ({ outline: 'none', boxShadow: 'none' } as any) : undefined,
            style,
          ]}
          className={`min-h-[46px] min-w-0 flex-1 text-base text-stone-900 ${className}`}
          {...props}
        />

        {showClear && (
          <Pressable
            onPress={handleClear}
            hitSlop={8}
            className="h-8 w-8 shrink-0 items-center justify-center rounded-full active:bg-stone-100"
            accessibilityRole="button"
            accessibilityLabel="Clear text"
          >
            <X size={16} color="#78716c" />
          </Pressable>
        )}

        {rightElement && (
          <View className="ml-2.5 shrink-0 items-center justify-center">{rightElement}</View>
        )}
      </View>

      {error ? (
        <Text className="mt-1 text-base font-semibold text-rose-600">{error}</Text>
      ) : helperText ? (
        <Text className="mt-1 text-base text-stone-500">{helperText}</Text>
      ) : null}
    </View>
  );
};
