import React from 'react';
import { View, Text, Pressable } from 'react-native';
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
    <View className="flex-1 min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5 overflow-hidden">
      <View className="flex-row items-center justify-between mb-3 flex-wrap gap-2">
        <View className="flex-row items-center gap-2.5">
          <Text className="text-pos-lg font-bold text-[#1A1617]">Attention</Text>
          {alerts.length > 0 && (
            <View className="min-w-[28px] h-7 px-2 items-center justify-center rounded-full bg-[#F5EBEF] border border-[#E2DED6]">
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
            className="min-h-[48px] min-w-[48px] px-3 items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85"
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
        <View className="divide-y divide-[#E2DED6]">
          {alerts.map((alert) => (
            <View
              key={alert.id}
              className="py-3 first:pt-1 last:pb-1 flex-row items-center justify-between gap-3"
            >
              <View className="flex-1 min-w-0">
                <Text className="text-base font-bold text-[#1A1617]" numberOfLines={1}>
                  {alert.badgeLabel} · {alert.title}
                </Text>
                <Text className="text-base text-[#706864] mt-0.5" numberOfLines={1}>
                  {alert.description}
                </Text>
              </View>

              {isRouteAllowedForRole(alert.targetRoute, userRole) && (
                <Pressable
                  onPress={() => onNavigateRoute(alert.targetRoute)}
                  accessibilityRole="button"
                  className="min-h-[48px] min-w-[48px] px-3 items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85 shrink-0"
                >
                  <Text className="text-base font-bold text-[#810021]">View</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};
