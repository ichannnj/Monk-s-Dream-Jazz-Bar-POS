import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, TextInput } from 'react-native';
import { Download, RefreshCw, Check, Usb, KeyRound } from 'lucide-react-native';
import type { BridgePrinterInfo } from '../../services/webPrinterTransport';
import { downloadWindowsPrinterServiceInstaller } from '../../services/windowsBridgeDownload';

interface WindowsPrinterSetupPanelProps {
  theme?: 'light' | 'dark';
  connectionStatus: string;
  bridgeReachable: boolean;
  bridgeSetupRequired: boolean;
  bridgeTokenRequired?: boolean;
  bridgeUpdateAvailable?: boolean;
  preferredTransport: string;
  portType?: string;
  activePrinterName?: string;
  availablePrinters: BridgePrinterInfo[];
  onAutoConnect: () => Promise<boolean>;
  onSelectPrinter: (name: string) => Promise<boolean>;
  onRefreshPrinters: () => Promise<BridgePrinterInfo[]>;
  onSaveBridgeToken?: (token: string) => void;
  onConnectDirectUsb: () => void;
}

export const WindowsPrinterSetupPanel: React.FC<WindowsPrinterSetupPanelProps> = ({
  theme = 'light',
  connectionStatus,
  bridgeReachable,
  bridgeSetupRequired,
  bridgeTokenRequired = false,
  bridgeUpdateAvailable = false,
  preferredTransport,
  portType,
  activePrinterName,
  availablePrinters,
  onAutoConnect,
  onSelectPrinter,
  onRefreshPrinters,
  onSaveBridgeToken,
  onConnectDirectUsb,
}) => {
  const [tokenInput, setTokenInput] = useState('');
  const isDark = theme === 'dark';
  const isSetupVisible =
    connectionStatus !== 'CONNECTED' &&
    (bridgeSetupRequired || (preferredTransport === 'bridge' && !bridgeReachable));
  const isWaitingForPrinter = connectionStatus !== 'CONNECTED' && bridgeReachable;
  const showPrinterPicker =
    connectionStatus === 'CONNECTED' && portType === 'bridge' && availablePrinters.length > 0;

  // Live 1.5s auto-poll while waiting for 1-click Windows installer or USB printer plug-in
  useEffect(() => {
    if (!isSetupVisible && !isWaitingForPrinter) return;
    const timer = setInterval(() => {
      onAutoConnect();
    }, 1500);
    return () => clearInterval(timer);
  }, [isSetupVisible, isWaitingForPrinter, onAutoConnect]);

  if (bridgeTokenRequired && onSaveBridgeToken) {
    return (
      <View
        className={`mt-2 rounded-xl border p-3 gap-2.5 ${
          isDark ? 'bg-stone-900 border-amber-500/40' : 'bg-[#F5F3EB] border-[#D8D2C5]'
        }`}
      >
        <View className="flex-row items-center gap-2">
          <KeyRound size={16} color={isDark ? '#fbbf24' : '#810021'} />
          <Text className={`text-base font-bold ${isDark ? 'text-amber-300' : 'text-[#1A1617]'}`}>
            Pair Print Bridge Token
          </Text>
        </View>
        <Text className={`text-base ${isDark ? 'text-stone-300' : 'text-[#706864]'}`}>
          Right-click the Print Service tray icon and choose Copy Bridge Token, then paste it below.
        </Text>
        <View className="flex-row items-center gap-2">
          <TextInput
            value={tokenInput}
            onChangeText={setTokenInput}
            placeholder="Paste bridge token..."
            placeholderTextColor="#706864"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            className={`flex-1 min-h-[48px] px-3 rounded-xl border text-base ${
              isDark
                ? 'bg-stone-950 border-stone-700 text-stone-100'
                : 'bg-[#EAE6DA] border-[#D8D2C5] text-[#1A1617]'
            }`}
          />
          <Pressable
            onPress={() => {
              if (tokenInput.trim()) {
                onSaveBridgeToken(tokenInput.trim());
                setTokenInput('');
              }
            }}
            className="min-h-[48px] px-4 rounded-xl bg-[#810021] items-center justify-center active:opacity-85"
          >
            <Text className="text-base font-bold text-[#F5F3EB]">Pair</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (isSetupVisible) {
    return (
      <View
        className={`mt-2 rounded-xl border px-3 py-3 space-y-2.5 ${
          isDark ? 'bg-amber-950/35 border-amber-500/40' : 'bg-amber-50 border-amber-200'
        }`}
      >
        <View className="flex-row items-center justify-between">
          <Text
            className={`text-base font-extrabold ${isDark ? 'text-amber-300' : 'text-amber-950'}`}
          >
            1-Time Windows Printer Setup
          </Text>
          <View className="flex-row items-center gap-1.5">
            <ActivityIndicator size="small" color={isDark ? '#fbbf24' : '#b45309'} />
            <Text
              className={`text-[10px] font-semibold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}
            >
              Waiting for service...
            </Text>
          </View>
        </View>

        <Text
          className={`text-[11px] leading-relaxed ${isDark ? 'text-amber-100/90' : 'text-amber-900'}`}
        >
          1. Download &amp; double-click the installer once (auto-starts silently on login, no CMD
          window).{'\n'}
          2. If Windows SmartScreen prompts, click{' '}
          <Text className="font-bold">More info → Run anyway</Text>.
        </Text>

        <View className="flex-row flex-wrap items-center gap-2">
          <Pressable
            onPress={() => downloadWindowsPrinterServiceInstaller()}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl flex-row items-center gap-1.5 ${
              isDark ? 'bg-amber-500 active:bg-amber-400' : 'bg-[#810021] active:opacity-90'
            }`}
          >
            <Download size={14} color={isDark ? '#0c0a09' : '#F7F5F2'} />
            <Text
              className={`text-base font-extrabold ${isDark ? 'text-stone-950' : 'text-white'}`}
            >
              Download Windows Print Service
            </Text>
          </Pressable>

          <Pressable
            onPress={onConnectDirectUsb}
            className="py-1.5 px-2 flex-row items-center gap-1 active:opacity-75"
          >
            <Usb size={12} color={isDark ? '#a8a29e' : '#57534e'} />
            <Text
              className={`text-[11px] font-semibold underline ${
                isDark ? 'text-stone-400' : 'text-stone-600'
              }`}
            >
              Using WinUSB (Zadig)? Pair USB directly
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (isWaitingForPrinter) {
    return (
      <View className="mt-2 space-y-2">
        {bridgeUpdateAvailable && (
          <View
            className={`rounded-xl border px-3 py-2.5 flex-row items-center justify-between gap-2 ${
              isDark ? 'bg-amber-950/35 border-amber-500/40' : 'bg-amber-50 border-amber-200'
            }`}
          >
            <View className="flex-1">
              <Text
                className={`text-base font-extrabold ${isDark ? 'text-amber-300' : 'text-amber-950'}`}
              >
                Windows Print Service Update Available (v2.1.1)
              </Text>
              <Text
                className={`text-[11px] mt-0.5 ${isDark ? 'text-amber-100/80' : 'text-amber-900'}`}
              >
                Fixes 64-bit printer detection &amp; adds driverless USB support.
              </Text>
            </View>
            <Pressable
              onPress={() => downloadWindowsPrinterServiceInstaller()}
              className={`px-3 py-1.5 rounded-lg flex-row items-center gap-1 ${
                isDark ? 'bg-amber-500 active:bg-amber-400' : 'bg-[#810021] active:opacity-90'
              }`}
            >
              <Download size={12} color={isDark ? '#0c0a09' : '#F7F5F2'} />
              <Text className={`text-[11px] font-bold ${isDark ? 'text-stone-950' : 'text-white'}`}>
                Update
              </Text>
            </Pressable>
          </View>
        )}
        <View
          className={`rounded-xl border px-3 py-2.5 flex-row items-center justify-between ${
            isDark ? 'bg-sky-950/35 border-sky-500/40' : 'bg-sky-50 border-sky-200'
          }`}
        >
          <View className="flex-1 pr-2">
            <Text className={`text-base font-bold ${isDark ? 'text-sky-300' : 'text-sky-900'}`}>
              Windows Print Service is Active
            </Text>
            <Text className={`text-[11px] mt-0.5 ${isDark ? 'text-sky-200/80' : 'text-sky-800'}`}>
              Plug in &amp; power on your USB thermal printer — it will connect automatically.
            </Text>
          </View>
          <ActivityIndicator size="small" color={isDark ? '#38bdf8' : '#0284c7'} />
        </View>
      </View>
    );
  }

  if (showPrinterPicker) {
    return (
      <View
        className={`mt-2.5 pt-2.5 border-t ${isDark ? 'border-stone-800' : 'border-stone-100'}`}
      >
        {bridgeUpdateAvailable && (
          <View
            className={`mb-2.5 rounded-xl border px-3 py-2.5 flex-row items-center justify-between gap-2 ${
              isDark ? 'bg-amber-950/35 border-amber-500/40' : 'bg-amber-50 border-amber-200'
            }`}
          >
            <View className="flex-1">
              <Text
                className={`text-base font-extrabold ${isDark ? 'text-amber-300' : 'text-amber-950'}`}
              >
                Windows Print Service Update Available (v2.1.1)
              </Text>
              <Text
                className={`text-[11px] mt-0.5 ${isDark ? 'text-amber-100/80' : 'text-amber-900'}`}
              >
                Fixes 64-bit printer detection &amp; adds driverless USB support.
              </Text>
            </View>
            <Pressable
              onPress={() => downloadWindowsPrinterServiceInstaller()}
              className={`px-3 py-1.5 rounded-lg flex-row items-center gap-1 ${
                isDark ? 'bg-amber-500 active:bg-amber-400' : 'bg-[#810021] active:opacity-90'
              }`}
            >
              <Download size={12} color={isDark ? '#0c0a09' : '#F7F5F2'} />
              <Text className={`text-[11px] font-bold ${isDark ? 'text-stone-950' : 'text-white'}`}>
                Update
              </Text>
            </Pressable>
          </View>
        )}
        <View className="flex-row items-center justify-between mb-1.5">
          <Text
            className={`text-[10px] font-bold uppercase tracking-wider ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            Windows Printers ({availablePrinters.length})
          </Text>
          <Pressable
            onPress={() => onRefreshPrinters()}
            className="flex-row items-center gap-1 px-1.5 py-0.5 rounded active:opacity-70"
          >
            <RefreshCw size={11} color={isDark ? '#a8a29e' : '#57534e'} />
            <Text
              className={`text-[10px] font-semibold ${isDark ? 'text-stone-400' : 'text-stone-600'}`}
            >
              Refresh
            </Text>
          </Pressable>
        </View>

        <View className="space-y-1.5">
          {availablePrinters.map((p) => {
            const isSelected = activePrinterName?.toLowerCase() === p.name.toLowerCase();
            return (
              <Pressable
                key={p.name}
                onPress={() => onSelectPrinter(p.name)}
                className={`px-2.5 py-2 rounded-xl border flex-row items-center justify-between ${
                  isSelected
                    ? isDark
                      ? 'bg-emerald-950/40 border-emerald-500/40'
                      : 'bg-[#810021]/5 border-[#810021]/30'
                    : isDark
                      ? 'bg-stone-900 border-stone-800 active:bg-stone-800'
                      : 'bg-stone-50 border-stone-200 active:bg-stone-100'
                }`}
              >
                <View className="flex-1 min-w-0 pr-2">
                  <Text
                    className={`text-base font-bold ${
                      isSelected
                        ? isDark
                          ? 'text-emerald-300'
                          : 'text-[#810021]'
                        : isDark
                          ? 'text-stone-200'
                          : 'text-stone-800'
                    }`}
                    numberOfLines={1}
                  >
                    {p.name}
                  </Text>
                  <Text className={`text-[10px] ${isDark ? 'text-stone-500' : 'text-stone-500'}`}>
                    {p.portName || 'USB'}
                    {p.isThermal ? ' · Thermal' : ''}
                  </Text>
                </View>
                {isSelected && <Check size={14} color={isDark ? '#34d399' : '#810021'} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return null;
};
