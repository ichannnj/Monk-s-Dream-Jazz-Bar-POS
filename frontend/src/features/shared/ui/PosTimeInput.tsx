import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, TextInput, Platform } from 'react-native';
import { Clock, Minus, Plus, Sun, Moon } from 'lucide-react-native';
import { ResponsiveModal } from './ResponsiveModal';
import { format12hDisplay, format12hTo24h, nudge24hTime, parse24hTo12h } from './timeInputUtils';

export interface PosTimeInputProps {
  label: string;
  /** 24-hour 'HH:mm' string */
  value: string;
  onChange: (nextTime24: string) => void;
  /** Optional overnight (+1d) toggle support */
  showNextDayToggle?: boolean;
  isNextDay?: boolean;
  onToggleNextDay?: (next: boolean) => void;
  nextDayDateLabel?: string;
  /** Quick preset chips shown inside the quick-pick sheet */
  presets?: { label: string; time24: string }[];
  error?: string;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
}

const DEFAULT_PRESETS: { label: string; time24: string }[] = [
  { label: '10:00 AM', time24: '10:00' },
  { label: '12:00 PM', time24: '12:00' },
  { label: '4:00 PM', time24: '16:00' },
  { label: '6:00 PM', time24: '18:00' },
  { label: '8:00 PM', time24: '20:00' },
  { label: '10:00 PM', time24: '22:00' },
  { label: '12:00 AM', time24: '00:00' },
  { label: '1:00 AM', time24: '01:00' },
  { label: '2:00 AM', time24: '02:00' },
];

export const PosTimeInput: React.FC<PosTimeInputProps> = ({
  label,
  value,
  onChange,
  showNextDayToggle = false,
  isNextDay = false,
  onToggleNextDay,
  nextDayDateLabel,
  presets = DEFAULT_PRESETS,
  error,
  required = false,
  disabled = false,
  helperText,
}) => {
  const parsed = parse24hTo12h(value);
  const [hourText, setHourText] = useState(parsed.hour12);
  const [minuteText, setMinuteText] = useState(parsed.minute);
  const [period, setPeriod] = useState<'AM' | 'PM'>(parsed.period);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const minuteRef = useRef<TextInput>(null);

  useEffect(() => {
    const next = parse24hTo12h(value);
    setHourText(next.hour12);
    setMinuteText(next.minute);
    setPeriod(next.period);
  }, [value]);

  const commitSegments = (hStr: string, mStr: string, nextPeriod: 'AM' | 'PM') => {
    const hNum = Math.max(1, Math.min(12, parseInt(hStr, 10) || 12));
    const mNum = Math.max(0, Math.min(59, parseInt(mStr, 10) || 0));
    onChange(format12hTo24h(hNum, mNum, nextPeriod));
  };

  const handleHourChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setHourText(digits);
    if (digits.length === 2) {
      const hNum = Math.max(1, Math.min(12, parseInt(digits, 10) || 12));
      const padded = String(hNum).padStart(2, '0');
      setHourText(padded);
      commitSegments(padded, minuteText, period);
      minuteRef.current?.focus();
    }
  };

  const handleMinuteChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setMinuteText(digits);
    if (digits.length === 2) {
      const mNum = Math.max(0, Math.min(59, parseInt(digits, 10) || 0));
      const padded = String(mNum).padStart(2, '0');
      setMinuteText(padded);
      commitSegments(hourText, padded, period);
    }
  };

  const handleBlurHour = () => {
    const hNum = Math.max(1, Math.min(12, parseInt(hourText, 10) || 12));
    const padded = String(hNum).padStart(2, '0');
    setHourText(padded);
    commitSegments(padded, minuteText, period);
  };

  const handleBlurMinute = () => {
    const mNum = Math.max(0, Math.min(59, parseInt(minuteText, 10) || 0));
    const padded = String(mNum).padStart(2, '0');
    setMinuteText(padded);
    commitSegments(hourText, padded, period);
  };

  const handlePeriodToggle = (nextP: 'AM' | 'PM') => {
    setPeriod(nextP);
    commitSegments(hourText, minuteText, nextP);
  };

  const handleNudge = (delta: number) => {
    const { time24 } = nudge24hTime(value || '16:00', delta);
    onChange(time24);
  };

  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  return (
    <View className="w-full">
      <View className="mb-1.5 flex-row items-center justify-between gap-2">
        <Text className="text-base font-bold text-ledger-ink">
          {label} {required ? <Text className="text-status-error">*</Text> : null}
        </Text>

        {showNextDayToggle && onToggleNextDay ? (
          <Pressable
            onPress={() => onToggleNextDay(!isNextDay)}
            disabled={disabled}
            accessibilityRole="switch"
            accessibilityState={{ checked: isNextDay }}
            accessibilityLabel={`Toggle next day for ${label}`}
            style={touchStyle}
            className={`min-h-[36px] px-3 py-1 rounded-full border flex-row items-center gap-1.5 ${
              isNextDay
                ? 'bg-velvet border-velvet'
                : 'bg-ledger-canvas border-ledger-border active:opacity-80'
            }`}
          >
            {isNextDay ? (
              <Moon size={14} color="#F5F3EB" aria-hidden={true} />
            ) : (
              <Sun size={14} color="#706864" aria-hidden={true} />
            )}
            <Text
              className={`text-base font-bold ${
                isNextDay ? 'text-ledger-surface' : 'text-ledger-muted'
              }`}
            >
              {isNextDay ? `+1d${nextDayDateLabel ? ` · ${nextDayDateLabel}` : ''}` : 'Same Day'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Main Hybrid Control Row */}
      <View
        className={`flex-row flex-wrap items-center gap-2 rounded-xl border p-1.5 bg-ledger-surface ${
          error ? 'border-status-error' : 'border-ledger-border'
        } ${disabled ? 'opacity-50' : ''}`}
      >
        {/* Segmented hh : mm */}
        <View className="flex-row items-center bg-ledger-canvas rounded-lg border border-ledger-border px-2 min-h-[48px]">
          <TextInput
            value={hourText}
            onChangeText={handleHourChange}
            onBlur={handleBlurHour}
            editable={!disabled}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={2}
            selectTextOnFocus
            autoComplete="off"
            spellCheck={false}
            accessibilityLabel={`${label} hour`}
            style={[
              { fontSize: 16, fontVariant: ['tabular-nums'] },
              Platform.OS === 'web' ? ({ outline: 'none' } as any) : undefined,
            ]}
            className="w-10 min-h-[44px] text-center text-base font-extrabold text-ledger-ink"
          />
          <Text className="text-base font-black text-ledger-muted px-0.5">:</Text>
          <TextInput
            ref={minuteRef}
            value={minuteText}
            onChangeText={handleMinuteChange}
            onBlur={handleBlurMinute}
            editable={!disabled}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={2}
            selectTextOnFocus
            autoComplete="off"
            spellCheck={false}
            accessibilityLabel={`${label} minute`}
            style={[
              { fontSize: 16, fontVariant: ['tabular-nums'] },
              Platform.OS === 'web' ? ({ outline: 'none' } as any) : undefined,
            ]}
            className="w-10 min-h-[44px] text-center text-base font-extrabold text-ledger-ink"
          />
        </View>

        {/* AM / PM Segmented Pill */}
        <View className="flex-row rounded-lg bg-ledger-canvas border border-ledger-border p-0.5">
          {(['AM', 'PM'] as const).map((p) => {
            const active = period === p;
            return (
              <Pressable
                key={p}
                onPress={() => handlePeriodToggle(p)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${label} ${p}`}
                style={touchStyle}
                className={`min-h-[44px] min-w-[48px] px-2.5 items-center justify-center rounded-md ${
                  active ? 'bg-velvet' : 'active:opacity-80'
                }`}
              >
                <Text
                  className={`text-base font-bold ${
                    active ? 'text-ledger-surface' : 'text-ledger-muted'
                  }`}
                >
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* -15m / +15m Nudge & Quick Sheet Trigger */}
        <View className="flex-row items-center gap-1 ml-auto">
          <Pressable
            onPress={() => handleNudge(-15)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`Subtract 15 minutes from ${label}`}
            style={touchStyle}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-ledger-canvas border border-ledger-border active:opacity-80"
          >
            <Minus size={18} color="#1A1617" aria-hidden={true} />
          </Pressable>
          <Pressable
            onPress={() => handleNudge(15)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`Add 15 minutes to ${label}`}
            style={touchStyle}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-ledger-canvas border border-ledger-border active:opacity-80"
          >
            <Plus size={18} color="#1A1617" aria-hidden={true} />
          </Pressable>
          <Pressable
            onPress={() => setIsSheetOpen(true)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`Open quick time picker for ${label}`}
            style={touchStyle}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-ledger-canvas border border-ledger-border active:opacity-80"
          >
            <Clock size={18} color="#810021" aria-hidden={true} />
          </Pressable>
        </View>
      </View>

      {error ? (
        <Text
          className="mt-1.5 text-base font-semibold text-status-error"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text className="mt-1.5 text-base text-ledger-muted">{helperText}</Text>
      ) : null}

      {/* Quick Time Picker Sheet */}
      <ResponsiveModal
        visible={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        title={`Select ${label}`}
        subtitle={`Current: ${format12hDisplay(value)}`}
        headerIcon={<Clock size={20} color="#810021" />}
        size="sm"
      >
        <View className="gap-4">
          <View>
            <Text className="text-base font-bold text-ledger-ink mb-2">Quick Shift Times</Text>
            <View className="flex-row flex-wrap gap-2">
              {presets.map((preset) => {
                const isSel = value === preset.time24;
                return (
                  <Pressable
                    key={preset.time24}
                    onPress={() => {
                      onChange(preset.time24);
                      setIsSheetOpen(false);
                    }}
                    style={touchStyle}
                    className={`min-h-[48px] px-4 rounded-xl border items-center justify-center ${
                      isSel
                        ? 'bg-velvet border-velvet'
                        : 'bg-ledger-canvas border-ledger-border active:opacity-80'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold tabular-nums ${
                        isSel ? 'text-ledger-surface' : 'text-ledger-ink'
                      }`}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View>
            <Text className="text-base font-bold text-ledger-ink mb-2">Snap Minutes</Text>
            <View className="flex-row gap-2">
              {(['00', '15', '30', '45'] as const).map((m) => {
                const active = minuteText === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => {
                      setMinuteText(m);
                      commitSegments(hourText, m, period);
                    }}
                    style={touchStyle}
                    className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center ${
                      active
                        ? 'bg-velvet border-velvet'
                        : 'bg-ledger-canvas border-ledger-border active:opacity-80'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold tabular-nums ${
                        active ? 'text-ledger-surface' : 'text-ledger-ink'
                      }`}
                    >
                      :{m}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ResponsiveModal>
    </View>
  );
};
