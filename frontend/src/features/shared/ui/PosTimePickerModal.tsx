import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Clock, Check } from 'lucide-react-native';
import { ResponsiveModal } from './ResponsiveModal';

export interface PosTimePreset {
  label: string;
  value24: string; // 'HH:mm'
}

export interface PosTimePickerModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  /** 'HH:mm' 24-hour string (or empty) */
  value: string;
  onApply: (time24: string) => void;
  allowClear?: boolean;
  onClear?: () => void;
  presets?: PosTimePreset[];
}

const DEFAULT_PRESETS: PosTimePreset[] = [
  { label: '9:00 AM', value24: '09:00' },
  { label: '12:00 PM', value24: '12:00' },
  { label: '5:00 PM', value24: '17:00' },
  { label: '8:00 PM', value24: '20:00' },
  { label: '11:30 PM', value24: '23:30' },
  { label: '2:00 AM', value24: '02:00' },
];

export function formatTime12h(time24: string): string {
  if (!time24 || !/^\d{2}:\d{2}/.test(time24)) return time24 || 'Select time';
  const [hStr, mStr] = time24.split(':');
  const h24 = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h24) || Number.isNaN(m)) return time24;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function parseTime24(time24: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  if (!time24 || !/^\d{2}:\d{2}/.test(time24)) {
    return { hour12: 8, minute: 0, period: 'PM' };
  }
  const [hStr, mStr] = time24.split(':');
  const h24 = Math.max(0, Math.min(23, Number(hStr) || 0));
  const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, period };
}

function toTime24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export const PosTimePickerModal: React.FC<PosTimePickerModalProps> = ({
  visible,
  onClose,
  title = 'Select Time',
  subtitle,
  value,
  onApply,
  allowClear = false,
  onClear,
  presets = DEFAULT_PRESETS,
}) => {
  const [hour12, setHour12] = useState(8);
  const [minute, setMinute] = useState(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('PM');

  useEffect(() => {
    if (!visible) return;
    const parsed = parseTime24(value);
    setHour12(parsed.hour12);
    setMinute(parsed.minute);
    setPeriod(parsed.period);
  }, [visible, value]);

  const current24 = toTime24(hour12, minute, period);

  const adjustMinute = (delta: number) => {
    setMinute((m) => (m + delta + 60) % 60);
  };

  const footerNode = (
    <View className="flex-row items-center justify-between gap-3">
      {allowClear && onClear ? (
        <Pressable
          onPress={() => {
            onClear();
            onClose();
          }}
          className="min-h-[48px] px-4 rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] items-center justify-center active:opacity-85"
        >
          <Text className="text-base font-bold text-[#9F1239]">Clear</Text>
        </Pressable>
      ) : (
        <View />
      )}

      <Pressable
        onPress={() => {
          onApply(current24);
          onClose();
        }}
        className="min-h-[48px] px-5 rounded-xl bg-[#810021] flex-row items-center justify-center gap-2 active:opacity-90"
      >
        <Check size={18} color="#F5F3EB" />
        <Text className="text-base font-bold text-[#F5F3EB]">Apply {formatTime12h(current24)}</Text>
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      headerIcon={<Clock size={20} color="#810021" />}
      footer={footerNode}
      size="sm"
    >
      <View className="gap-4">
        {/* Live Preview + AM/PM Toggle */}
        <View className="flex-row items-center justify-between rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] p-3">
          <Text
            className="text-2xl font-bold text-[#1A1617]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {formatTime12h(current24)}
          </Text>

          <View className="flex-row rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] p-1 gap-1">
            {(['AM', 'PM'] as const).map((p) => {
              const active = period === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => setPeriod(p)}
                  className={`min-h-[48px] px-4 rounded-lg items-center justify-center ${
                    active ? 'bg-[#810021]' : 'active:opacity-80'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      active ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                    }`}
                  >
                    {p}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Quick Presets */}
        {presets.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center gap-2">
              {presets.map((p) => {
                const isActive = current24 === p.value24;
                return (
                  <Pressable
                    key={p.value24}
                    onPress={() => {
                      const parsed = parseTime24(p.value24);
                      setHour12(parsed.hour12);
                      setMinute(parsed.minute);
                      setPeriod(parsed.period);
                    }}
                    className={`min-h-[48px] px-3.5 rounded-xl border items-center justify-center ${
                      isActive
                        ? 'bg-[#810021] border-[#810021]'
                        : 'bg-[#EAE6DA] border-[#D8D2C5] active:opacity-80'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isActive ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                      }`}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}

        {/* Hour Grid (1–12) */}
        <View>
          <Text className="text-base font-bold text-[#706864] mb-2">Hour</Text>
          <View className="flex-row flex-wrap justify-between gap-y-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => {
              const active = hour12 === h;
              return (
                <Pressable
                  key={h}
                  onPress={() => setHour12(h)}
                  className={`w-[23.5%] min-h-[48px] rounded-xl border items-center justify-center ${
                    active
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#EAE6DA] border-[#D8D2C5] active:opacity-80'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      active ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                    }`}
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {h}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Minute Quick Chips + Fine Tune */}
        <View>
          <Text className="text-base font-bold text-[#706864] mb-2">Minute</Text>
          <View className="flex-row items-center justify-between gap-2 mb-2">
            {[0, 15, 30, 45].map((m) => {
              const active = minute === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMinute(m)}
                  className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center ${
                    active
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#EAE6DA] border-[#D8D2C5] active:opacity-80'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      active ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                    }`}
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    :{String(m).padStart(2, '0')}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row items-center justify-between gap-2">
            {[
              { label: '-5m', delta: -5 },
              { label: '-1m', delta: -1 },
              { label: '+1m', delta: 1 },
              { label: '+5m', delta: 5 },
            ].map((btn) => (
              <Pressable
                key={btn.label}
                onPress={() => adjustMinute(btn.delta)}
                className="flex-1 min-h-[48px] rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] items-center justify-center active:opacity-80"
              >
                <Text
                  className="text-base font-bold text-[#1A1617]"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {btn.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </ResponsiveModal>
  );
};
