import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Pressable, Modal, Platform } from 'react-native';
import {
  MoreVertical,
  Printer,
  FileSpreadsheet,
  Download,
  Share2,
  ExternalLink,
  X,
} from 'lucide-react-native';

export interface EventActionMenuProps {
  onPrint?: () => void;
  onExportExcel?: () => void;
  onExportIcs?: () => void;
  onShare?: () => void;
  onOpenLiveView?: () => void;
  showExcel?: boolean;
  showLiveView?: boolean;
}

export const EventActionMenu: React.FC<EventActionMenuProps> = ({
  onPrint,
  onExportExcel,
  onExportIcs,
  onShare,
  onOpenLiveView,
  showExcel = true,
  showLiveView = false,
}) => {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  useBackOverlay(isSheetOpen, () => setIsSheetOpen(false), { label: 'EventActionMenu' });

  const actions = [
    ...(onShare
      ? [
          {
            id: 'share',
            label: 'Share link',
            icon: Share2,
            onPress: onShare,
            color: '#810021',
          },
        ]
      : []),
    ...(showLiveView && onOpenLiveView
      ? [
          {
            id: 'live',
            label: 'Open public view',
            icon: ExternalLink,
            onPress: onOpenLiveView,
            color: '#44403c',
          },
        ]
      : []),
    ...(onPrint
      ? [
          {
            id: 'print',
            label: 'Print calendar',
            icon: Printer,
            onPress: onPrint,
            color: '#44403c',
          },
        ]
      : []),
    ...(showExcel && onExportExcel
      ? [
          {
            id: 'excel',
            label: 'Export to Excel (.xlsx)',
            icon: FileSpreadsheet,
            onPress: onExportExcel,
            color: '#047857',
          },
        ]
      : []),
    ...(onExportIcs
      ? [
          {
            id: 'ics',
            label: 'Download iCal (.ics)',
            icon: Download,
            onPress: onExportIcs,
            color: '#44403c',
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Desktop / Tablet: inline button row */}
      <View className="hidden md:flex flex-row items-center gap-2">
        {onPrint && (
          <Pressable
            onPress={onPrint}
            accessibilityRole="button"
            accessibilityLabel="Print calendar"
            className="min-h-[48px] flex-row items-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-3.5 active:opacity-85"
          >
            <Printer size={16} color="#706864" aria-hidden={true} />
            <Text className="text-base font-bold text-[#1A1617]">Print</Text>
          </Pressable>
        )}

        {showExcel && onExportExcel && (
          <Pressable
            onPress={onExportExcel}
            accessibilityRole="button"
            accessibilityLabel="Export event schedule to Excel"
            className="min-h-[48px] flex-row items-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-3.5 active:opacity-85"
          >
            <FileSpreadsheet size={16} color="#810021" aria-hidden={true} />
            <Text className="text-base font-bold text-[#1A1617]">Excel</Text>
          </Pressable>
        )}

        {onExportIcs && (
          <Pressable
            onPress={onExportIcs}
            accessibilityRole="button"
            accessibilityLabel="Download calendar in iCal format"
            className="min-h-[48px] flex-row items-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-3.5 active:opacity-85"
          >
            <Download size={16} color="#706864" aria-hidden={true} />
            <Text className="text-base font-bold text-[#1A1617]">iCal</Text>
          </Pressable>
        )}

        {onShare && (
          <Pressable
            onPress={onShare}
            accessibilityRole="button"
            accessibilityLabel="Share calendar link"
            className="min-h-[48px] flex-row items-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-3.5 active:opacity-85"
          >
            <Share2 size={16} color="#810021" aria-hidden={true} />
            <Text className="text-base font-bold text-[#810021]">Share</Text>
          </Pressable>
        )}
      </View>

      {/* Phone: Single 'Actions' button opening clean bottom sheet */}
      <View className="flex md:hidden">
        <Pressable
          onPress={() => setIsSheetOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open calendar actions menu"
          className="min-h-[48px] w-full flex-row items-center justify-center gap-2 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-4 active:opacity-85"
          style={Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined}
        >
          <MoreVertical size={18} color="#1A1617" aria-hidden={true} />
          <Text className="text-base font-bold text-[#1A1617]">Actions</Text>
        </Pressable>

        <Modal
          visible={isSheetOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIsSheetOpen(false)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <Pressable
              className="flex-1"
              onPress={() => setIsSheetOpen(false)}
              accessibilityLabel="Dismiss actions menu"
            />
            <View
              className="w-full rounded-t-3xl border-t border-stone-200 bg-[#F5F3EB] p-5 shadow-2xl"
              style={Platform.OS === 'web' ? ({ overscrollBehavior: 'contain' } as any) : undefined}
            >
              <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-stone-100">
                <Text className="text-base font-bold text-stone-900">Calendar actions</Text>
                <Pressable
                  onPress={() => setIsSheetOpen(false)}
                  className="h-8 w-8 items-center justify-center rounded-full bg-stone-100 active:bg-stone-200"
                  accessibilityRole="button"
                  accessibilityLabel="Close actions menu"
                >
                  <X size={16} color="#57534e" aria-hidden={true} />
                </Pressable>
              </View>

              <View className="space-y-1">
                {actions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <Pressable
                      key={act.id}
                      onPress={() => {
                        setIsSheetOpen(false);
                        act.onPress();
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={act.label}
                      className="min-h-[48px] flex-row items-center gap-3 px-3.5 py-3 rounded-xl active:bg-stone-100"
                      style={
                        Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined
                      }
                    >
                      <Icon size={18} color={act.color} aria-hidden={true} />
                      <Text className="text-base font-medium text-stone-800">{act.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </>
  );
};
