import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  type TextInputProps,
  Pressable,
  Platform,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { X } from 'lucide-react-native';

export interface TouchTextInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  containerClassName?: string;
  containerStyle?: ViewStyle;
  style?: TextStyle;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  className?: string;
}

export const TouchTextInput: React.FC<TouchTextInputProps> = ({
  label,
  error,
  helperText,
  required = false,
  containerClassName = '',
  containerStyle,
  style,
  leftElement,
  rightElement,
  clearable = true,
  onClear,
  value,
  onChangeText,
  multiline = false,
  onFocus,
  onBlur,
  className = '',
  placeholderTextColor = '#8C857E',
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
  const showClearButton = clearable && hasValue;

  const getBorderClass = () => {
    if (error) {
      return 'border-status-error bg-ledger-card';
    }
    if (isFocused) {
      return 'border-velvet bg-ledger-card';
    }
    return 'border-ledger-border bg-ledger-card';
  };

  return (
    <View className={`w-full ${containerClassName}`} style={containerStyle}>
      {/* Label and multi-line top-right clear badge */}
      {(label || (multiline && showClearButton)) && (
        <View className="mb-1.5 flex-row items-center justify-between gap-2">
          {label ? (
            <Text className="text-base font-semibold text-ledger-ink flex-1">
              {label} {required && <Text className="text-status-error font-bold">*</Text>}
            </Text>
          ) : (
            <View />
          )}

          {multiline && showClearButton && (
            <Pressable
              onPress={handleClear}
              hitSlop={8}
              className="min-h-[48px] px-3 flex-row items-center rounded-xl bg-ledger-canvas border border-ledger-border active:opacity-80"
              accessibilityRole="button"
              accessibilityLabel="Clear text"
            >
              <X size={16} color="#706864" />
              <Text className="ml-1.5 text-base font-semibold text-ledger-muted">Clear</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Input Container */}
      <View
        className={`relative flex-row rounded-xl border ${
          multiline ? 'p-3 min-h-[72px] items-start' : 'px-3.5 min-h-[48px] items-center'
        } ${getBorderClass()}`}
        style={Platform.OS === 'web' ? ({ outline: 'none' } as any) : undefined}
      >
        {leftElement && (
          <View className={`items-center justify-center ${multiline ? 'mt-1 mr-2' : 'mr-2.5'}`}>
            {leftElement}
          </View>
        )}

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          multiline={multiline}
          placeholderTextColor={placeholderTextColor}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={[
            multiline ? { textAlignVertical: 'top' } : undefined,
            Platform.OS === 'web' ? ({ outline: 'none', boxShadow: 'none' } as any) : undefined,
            style,
          ]}
          className={`flex-1 text-base text-ledger-ink ${
            multiline ? 'min-h-[64px] py-1' : 'min-h-[46px] py-1.5'
          } ${className}`}
          {...props}
        />

        {/* Single-line 1-tap clear button */}
        {!multiline && showClearButton && (
          <Pressable
            onPress={handleClear}
            hitSlop={8}
            className="min-h-[48px] min-w-[48px] -mr-2 items-center justify-center rounded-xl active:bg-ledger-canvas"
            accessibilityRole="button"
            accessibilityLabel="Clear text"
          >
            <X size={18} color="#706864" />
          </Pressable>
        )}

        {rightElement && (
          <View className={`items-center justify-center ${multiline ? 'mt-1 ml-2' : 'ml-2.5'}`}>
            {rightElement}
          </View>
        )}
      </View>

      {error ? (
        <Text className="mt-1.5 text-base font-semibold text-status-error">{error}</Text>
      ) : helperText ? (
        <Text className="mt-1.5 text-base text-ledger-muted">{helperText}</Text>
      ) : null}
    </View>
  );
};
