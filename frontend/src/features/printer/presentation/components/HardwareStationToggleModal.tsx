import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Modal, Pressable, StyleSheet, Switch, TextInput } from 'react-native';
import { Printer, X, ShieldCheck, RefreshCw } from 'lucide-react-native';
import { getBridgeToken } from '../../services/webPrinterTransport';
import { useDeviceHardwareStation } from '../../application/useDeviceHardwareStation';
import {
  usePrinterStationStore,
  type PrinterTransportMode,
} from '../../application/usePrinterStationStore';
import { WindowsPrinterSetupPanel } from './WindowsPrinterSetupPanel';

const MODAL_TRANSPORT_OPTIONS: Array<{ value: PrinterTransportMode; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'bridge', label: 'Windows Service' },
  { value: 'usb', label: 'WebUSB' },
  { value: 'serial', label: 'WebSerial (COM)' },
];

interface HardwareStationToggleModalProps {
  visible: boolean;
  onClose: () => void;
}

export const HardwareStationToggleModal: React.FC<HardwareStationToggleModalProps> = ({
  visible,
  onClose,
}) => {
  useBackOverlay(visible, onClose, { label: 'HardwareStationToggleModal' });
  const { isHardwareStation, setHardwareStation } = useDeviceHardwareStation();
  const {
    connectionStatus,
    portInfo,
    paperWidth,
    lastError,
    preferredTransport,
    bridgeReachable,
    bridgeSetupRequired,
    bridgeTokenRequired,
    bridgeUpdateAvailable,
    availableBridgePrinters,
    setPreferredTransport,
    ensureConnected,
    connectDevice,
    disconnectDevice,
    selectBridgePrinter,
    refreshBridgePrinters,
    saveBridgeToken,
    testKickDrawer,
    isSupported,
  } = usePrinterStationStore();

  const [bridgeTokenInput, setBridgeTokenInput] = useState(() => getBridgeToken());
  const [tokenSaved, setTokenSaved] = useState(false);

  const handleSaveBridgeToken = () => {
    saveBridgeToken(bridgeTokenInput);
    setTokenSaved(true);
    setTimeout(() => setTokenSaved(false), 1800);
  };

  const handleClearBridgeToken = () => {
    setBridgeTokenInput('');
    saveBridgeToken('');
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/75 justify-center items-center p-4">
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-4 border-b border-gray-100">
            <View className="flex-row items-center space-x-3">
              <View className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 items-center justify-center">
                <Printer size={20} color="#d97706" />
              </View>
              <View>
                <Text className="text-base font-extrabold text-[#1A1617]">
                  Hardware Station Settings
                </Text>
                <Text className="text-base text-stone-500">
                  Bind physical printer &amp; cash drawer to this device
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              className="w-9 h-9 rounded-xl bg-gray-100 items-center justify-center active:bg-gray-200"
            >
              <X size={18} color="#6b7280" />
            </Pressable>
          </View>

          {/* Toggle Card */}
          <View className="my-4 p-4 rounded-2xl bg-stone-50 border border-stone-200 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-base font-bold text-stone-900">
                Set as Venue Hardware Station
              </Text>
              <Text className="text-base text-stone-500 mt-0.5">
                Enables this PC to listen to all venue orders and pop the cash drawer on cash sales,
                even while locked.
              </Text>
            </View>
            <Switch
              value={isHardwareStation}
              onValueChange={(val) => {
                setHardwareStation(val);
                if (val && connectionStatus !== 'CONNECTED') {
                  connectDevice();
                }
              }}
              trackColor={{ false: '#d6d3d1', true: '#d97706' }}
              thumbColor="#F7F5F2"
            />
          </View>

          {isHardwareStation && (
            <View className="space-y-3 mb-4">
              {/* Connection Status Indicator */}
              <View className="p-3.5 rounded-xl border border-stone-200 bg-white">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center space-x-2">
                    <Printer size={16} color="#78716c" />
                    <Text className="text-base font-semibold text-stone-700">
                      {paperWidth} Thermal Printer:
                    </Text>
                  </View>
                  <View className="flex-row items-center">
                    <View
                      className={`h-2 w-2 rounded-full mr-1.5 ${
                        connectionStatus === 'CONNECTED' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    <Text
                      className={`text-base font-bold ${
                        connectionStatus === 'CONNECTED' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {connectionStatus}
                    </Text>
                  </View>
                </View>

                {connectionStatus === 'CONNECTED' && portInfo && (
                  <View className="mt-2 pt-2 border-t border-stone-100">
                    <View className="flex-row items-center justify-between">
                      <Text
                        className="text-[11px] font-bold text-stone-800 flex-1 mr-2"
                        numberOfLines={1}
                      >
                        {portInfo.deviceName || 'USB Thermal Printer'}
                        {portInfo.manufacturerName ? ` • ${portInfo.manufacturerName}` : ''}
                      </Text>
                      <View className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200">
                        <Text className="text-[10px] font-mono font-medium text-stone-600">
                          {portInfo.type === 'usb'
                            ? `USB (VID: 0x${portInfo.usbVendorId?.toString(16) || '?'}, PID: 0x${portInfo.usbProductId?.toString(16) || '?'})`
                            : portInfo.type === 'bridge'
                              ? 'Windows / Local Service (127.0.0.1)'
                              : 'Serial Port'}
                        </Text>
                      </View>
                    </View>

                    {portInfo.endpointOut !== undefined && (
                      <Text className="text-[10px] text-stone-400 mt-0.5">
                        Bulk Endpoint: {portInfo.endpointOut} • Interface:{' '}
                        {portInfo.interfaceNumber ?? 0}
                      </Text>
                    )}
                  </View>
                )}

                {/* Device Isolation Chip */}
                <View className="mt-2 pt-2 border-t border-stone-100 flex-row items-center space-x-1.5">
                  <ShieldCheck size={12} color="#10b981" />
                  <Text className="text-[10px] font-medium text-stone-500">
                    Mouse, keyboard and general USB devices isolated safely
                  </Text>
                </View>

                {connectionStatus !== 'CONNECTED' && lastError ? (
                  <View className="mt-2 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-2 space-y-2">
                    <Text className="text-[11px] font-semibold text-rose-700 leading-relaxed">
                      {lastError}
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      <Pressable
                        onPress={() => {
                          setPreferredTransport('bridge');
                          connectDevice('bridge');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#810021] active:opacity-90"
                      >
                        <Text className="text-[11px] font-bold text-white">
                          Use Windows Print Service
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setPreferredTransport('serial');
                          connectDevice('serial');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-rose-300 active:bg-rose-100"
                      >
                        <Text className="text-[11px] font-bold text-rose-800">
                          Try WebSerial (COM)
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                <WindowsPrinterSetupPanel
                  theme="light"
                  connectionStatus={connectionStatus}
                  bridgeReachable={bridgeReachable}
                  bridgeSetupRequired={bridgeSetupRequired}
                  bridgeTokenRequired={bridgeTokenRequired}
                  bridgeUpdateAvailable={bridgeUpdateAvailable}
                  preferredTransport={preferredTransport}
                  portType={portInfo?.type}
                  activePrinterName={portInfo?.deviceName}
                  availablePrinters={availableBridgePrinters}
                  onAutoConnect={ensureConnected}
                  onSelectPrinter={selectBridgePrinter}
                  onRefreshPrinters={refreshBridgePrinters}
                  onSaveBridgeToken={saveBridgeToken}
                  onConnectDirectUsb={() => {
                    setPreferredTransport('usb');
                    connectDevice('usb');
                  }}
                />

                {/* Transport Mode Selector */}
                <View className="mt-2.5 pt-2 border-t border-stone-100">
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                    Transport Mode
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {MODAL_TRANSPORT_OPTIONS.map((opt) => {
                      const active = preferredTransport === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => setPreferredTransport(opt.value)}
                          className={`px-2.5 py-1 rounded-lg border ${
                            active
                              ? 'bg-stone-900 border-stone-900'
                              : 'bg-stone-50 border-stone-200 active:bg-stone-100'
                          }`}
                        >
                          <Text
                            className={`text-[11px] font-bold ${
                              active ? 'text-white' : 'text-stone-600'
                            }`}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Bridge Token Pairing */}
                <View className="mt-2.5 pt-2 border-t border-stone-100">
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                    Local Bridge Token (X-Bridge-Token)
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    <TextInput
                      value={bridgeTokenInput}
                      onChangeText={setBridgeTokenInput}
                      placeholder="Paste per-install bridge token..."
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="flex-1 bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-[16px] text-stone-800"
                    />
                    <Pressable
                      onPress={handleSaveBridgeToken}
                      className="px-3 py-1.5 rounded-lg bg-stone-900 active:bg-stone-800"
                    >
                      <Text className="text-[11px] font-bold text-white">
                        {tokenSaved ? 'Saved' : 'Pair'}
                      </Text>
                    </Pressable>
                    {bridgeTokenInput ? (
                      <Pressable
                        onPress={handleClearBridgeToken}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200 active:bg-stone-200"
                      >
                        <Text className="text-[11px] font-bold text-stone-700">Clear</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>

              {/* Action Buttons */}
              <View className="flex-row gap-2">
                {connectionStatus === 'CONNECTED' ? (
                  <>
                    <Pressable
                      onPress={() => connectDevice()}
                      className="flex-1 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 items-center justify-center active:bg-amber-500/20 flex-row space-x-1"
                    >
                      <RefreshCw size={12} color="#d97706" />
                      <Text className="text-base font-bold text-amber-700 ml-1">Change Device</Text>
                    </Pressable>
                    <Pressable
                      onPress={disconnectDevice}
                      className="flex-1 py-2.5 rounded-xl bg-stone-100 items-center justify-center active:bg-stone-200"
                    >
                      <Text className="text-base font-bold text-stone-700">Disconnect</Text>
                    </Pressable>
                  </>
                ) : (
                  <Pressable
                    onPress={() => connectDevice()}
                    disabled={!isSupported}
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 items-center justify-center active:bg-amber-600 disabled:opacity-50"
                  >
                    <Text className="text-base font-bold text-stone-950">Pair Thermal Printer</Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => testKickDrawer()}
                  disabled={connectionStatus !== 'CONNECTED'}
                  className="flex-1 py-2.5 rounded-xl border border-amber-500/40 bg-amber-50 items-center justify-center active:bg-amber-100 disabled:opacity-40"
                >
                  <Text className="text-base font-bold text-amber-800">Test Drawer</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Close Action */}
          <Pressable
            onPress={onClose}
            className="w-full py-3 rounded-xl bg-stone-900 items-center justify-center active:bg-stone-800 mt-2"
          >
            <Text className="text-base font-bold text-white">Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
