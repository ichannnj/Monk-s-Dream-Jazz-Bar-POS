import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import {
  isRouteAllowedForRole,
  type AttentionAlert,
  type AdminRoute,
} from '../../../domain/admin.types';

interface DashboardAlertsSectionProps {
  alerts: AttentionAlert[];
  onClearAlerts: () => void;
  onNavigateRoute: (route: AdminRoute) => void;
  userRole?: string | null;
}

export const DashboardAlertsSection: React.FC<DashboardAlertsSectionProps> = ({
  alerts,
  onClearAlerts,
  onNavigateRoute,
  userRole,
}) => {
  return (
    <View className="flex-1 min-w-0 rounded-2xl border border-[#D8D2C5] bg-[#F5F3EB] p-4 sm:p-5 overflow-hidden">
      <View className="flex-row items-center justify-between mb-3 flex-wrap gap-2">
        <View className="flex-row items-center gap-2.5">
          <Text className="text-pos-lg font-bold text-[#1A1617]">Attention</Text>
          {alerts.length > 0 && (
            <View className="min-w-[28px] h-7 px-2 items-center justify-center rounded-full bg-[#810021]/10 border border-[#810021]/25">
              <Text className="text-base font-bold text-[#810021] tabular-nums">
                {alerts.length}
              </Text>
            </View>
          )}
        </View>

        {alerts.length > 0 && (
          <Pressable
            onPress={onClearAlerts}
            accessibilityRole="button"
            className="min-h-[48px] min-w-[48px] px-3.5 items-center justify-center rounded-xl bg-transparent border border-[#D8D2C5] active:bg-[#EAE6DA]/60"
          >
            <Text className="text-base font-semibold text-[#1A1617]">Clear</Text>
          </Pressable>
        )}
      </View>

      {alerts.length === 0 ? (
        <View className="py-6 items-center">
          <Text className="text-base text-[#706864] text-center">
            All stations and inventory items are healthy.
          </Text>
        </View>
      ) : (
        <View className="divide-y divide-[#D8D2C5]">
          {alerts.map((alert) => {
            const canNavigate = isRouteAllowedForRole(alert.targetRoute, userRole);
            return (
              <Pressable
                key={alert.id}
                disabled={!canNavigate}
                onPress={canNavigate ? () => onNavigateRoute(alert.targetRoute) : undefined}
                accessibilityRole={canNavigate ? 'button' : undefined}
                accessibilityLabel={
                  canNavigate
                    ? `${alert.badgeLabel}: ${alert.title}. Tap to view.`
                    : `${alert.badgeLabel}: ${alert.title}`
                }
                className={`py-3.5 first:pt-1 last:pb-1 flex-row items-center justify-between gap-3 min-h-[56px] ${
                  canNavigate ? 'active:opacity-80' : ''
                }`}
              >
                <View className="flex-1 min-w-0">
                  <Text
                    className="text-base font-bold text-[#1A1617] leading-snug"
                    numberOfLines={2}
                  >
                    {alert.badgeLabel} · {alert.title}
                  </Text>
                  <Text className="text-base text-[#706864] mt-1 leading-snug" numberOfLines={2}>
                    {alert.description}
                  </Text>
                </View>

                {canNavigate && (
                  <View className="h-9 w-9 items-center justify-center rounded-lg border border-[#D8D2C5] bg-transparent shrink-0">
                    <ChevronRight size={18} color="#810021" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};
