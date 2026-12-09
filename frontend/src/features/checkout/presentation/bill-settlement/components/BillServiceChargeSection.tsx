import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Percent, CheckCircle2, XCircle } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import type { ServiceChargeChoice } from './billSettlement.types';

interface BillServiceChargeSectionProps {
  serviceChargeChoice: ServiceChargeChoice;
  onSelectChoice: (choice: 'with' | 'without') => void;
  serviceChargeRate: number;
  previewServiceChargeAmount: number;
  isComp: boolean;
}

export const BillServiceChargeSection: React.FC<BillServiceChargeSectionProps> = ({
  serviceChargeChoice,
  onSelectChoice,
  serviceChargeRate,
  previewServiceChargeAmount,
  isComp,
}) => {
  const isRequiredUnselected = !isComp && serviceChargeChoice === null;

  return (
    <View
      className={`bg-ledger-surface rounded-2xl p-3.5 border mb-3.5 ${
        isRequiredUnselected ? 'border-velvet' : 'border-ledger-border'
      }`}
    >
      <View className="flex-row flex-wrap items-center justify-between gap-2 mb-2.5">
        <View className="flex-row items-center gap-2 flex-1 min-w-[180px]">
          <Percent size={18} color="#810021" strokeWidth={2.4} />
          <Text className="text-pos-base font-extrabold text-ledger-ink flex-1">
            Service Charge (All F&amp;B Items)
          </Text>
        </View>

        {isComp ? (
          <View className="bg-ledger-canvas px-3 py-1 rounded-full border border-ledger-border-strong">
            <Text className="text-pos-base font-extrabold text-ledger-muted">WAIVED (COMP)</Text>
          </View>
        ) : isRequiredUnselected ? (
          <View className="bg-velvet px-3 py-1 rounded-full">
            <Text className="text-pos-base font-extrabold text-ledger-surface">REQUIRED</Text>
          </View>
        ) : (
          <View
            className={`px-3 py-1 rounded-full ${
              serviceChargeChoice === 'with' ? 'bg-velvet' : 'bg-ledger-canvas'
            }`}
          >
            <Text
              className={`text-pos-base font-extrabold tabular-nums ${
                serviceChargeChoice === 'with' ? 'text-ledger-surface' : 'text-ledger-ink'
              }`}
            >
              {serviceChargeChoice === 'with'
                ? `+${formatCurrency(previewServiceChargeAmount)}`
                : '₱0.00'}
            </Text>
          </View>
        )}
      </View>

      {isComp ? (
        <Text className="text-pos-base text-ledger-muted font-semibold">
          Service charge is automatically ₱0.00 for House Comp settlements.
        </Text>
      ) : (
        <>
          <View className="flex-col sm:flex-row gap-2.5">
            <Pressable
              onPress={() => onSelectChoice('without')}
              className={`w-full sm:flex-1 min-h-touch-lg rounded-xl px-3.5 py-2.5 border flex-row items-center justify-between gap-2 active:scale-[0.985] active:opacity-90 ${
                serviceChargeChoice === 'without'
                  ? 'border-velvet bg-velvet'
                  : 'border-ledger-border-strong bg-ledger-card'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: serviceChargeChoice === 'without' }}
              accessibilityLabel="No Service Charge (0%)"
            >
              <View className="w-full sm:flex-1 min-w-0">
                <Text
                  className={`text-pos-base font-extrabold ${
                    serviceChargeChoice === 'without' ? 'text-ledger-surface' : 'text-ledger-ink'
                  }`}
                >
                  No Service Charge
                </Text>
                <Text
                  className={`text-pos-base font-bold tabular-nums mt-0.5 ${
                    serviceChargeChoice === 'without'
                      ? 'text-ledger-surface/90'
                      : 'text-ledger-muted'
                  }`}
                >
                  0% · ₱0.00
                </Text>
              </View>
              <XCircle
                size={20}
                color={serviceChargeChoice === 'without' ? '#F7F5F2' : '#8C857E'}
              />
            </Pressable>

            <Pressable
              onPress={() => onSelectChoice('with')}
              className={`w-full sm:flex-1 min-h-touch-lg rounded-xl px-3.5 py-2.5 border flex-row items-center justify-between gap-2 active:scale-[0.985] active:opacity-90 ${
                serviceChargeChoice === 'with'
                  ? 'border-velvet bg-velvet'
                  : 'border-ledger-border-strong bg-ledger-card'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: serviceChargeChoice === 'with' }}
              accessibilityLabel={`With Service Charge (${serviceChargeRate}%)`}
            >
              <View className="w-full sm:flex-1 min-w-0">
                <Text
                  className={`text-pos-base font-extrabold ${
                    serviceChargeChoice === 'with' ? 'text-ledger-surface' : 'text-ledger-ink'
                  }`}
                >
                  With Service Charge
                </Text>
                <Text
                  className={`text-pos-base font-bold tabular-nums mt-0.5 ${
                    serviceChargeChoice === 'with' ? 'text-ledger-surface/90' : 'text-velvet'
                  }`}
                >
                  {serviceChargeRate}% · +{formatCurrency(previewServiceChargeAmount)}
                </Text>
              </View>
              <CheckCircle2
                size={20}
                color={serviceChargeChoice === 'with' ? '#F7F5F2' : '#810021'}
              />
            </Pressable>
          </View>

          {previewServiceChargeAmount === 0 && (
            <Text className="text-pos-base text-ledger-muted mt-2">
              No F&amp;B items eligible for Service Charge on this tab (Door Charge &amp; Corkage
              are excluded).
            </Text>
          )}
        </>
      )}
    </View>
  );
};
