import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { ChatConversation } from '../../domain/chat.types';
import { StaffChatUser, formatRelativeElapsed } from '../../data/chat.api';

export interface ChatConversationSidebarProps {
  isCompact: boolean;
  channels: ChatConversation[];
  directMessages: ChatConversation[];
  availableColleagues: StaffChatUser[];
  activeConversationId: string;
  onlineUserIds: string[];
  activeStaffRoster: StaffChatUser[];
  currentUserId?: string;
  onSelectConversation: (id: string) => void;
  onStartDmWithColleague: (colleague: StaffChatUser) => void;
  onBack?: () => void;
  backLabel?: string;
}

export const ChatConversationSidebar: React.FC<ChatConversationSidebarProps> = ({
  isCompact,
  channels,
  directMessages,
  availableColleagues,
  activeConversationId,
  onlineUserIds,
  activeStaffRoster,
  currentUserId,
  onSelectConversation,
  onStartDmWithColleague,
  onBack,
  backLabel = 'Back',
}) => {
  return (
    <View
      className={`${
        isCompact ? 'w-full flex-1' : 'w-72 lg:w-80'
      } bg-[#F5F3EB] rounded-2xl p-3 sm:p-4 border border-[#E2DED6] flex-col`}
    >
      {onBack ? (
        <View className="mb-2 pb-2 border-b border-[#E2DED6] flex-row items-center">
          <Pressable
            onPress={onBack}
            className="flex-row items-center px-3 py-2 rounded-xl bg-[#EAE6DA] border border-[#E2DED6] active:opacity-80 min-h-[48px]"
            accessibilityRole="button"
            accessibilityLabel={backLabel}
          >
            <ArrowLeft size={18} color="#1A1617" />
            <Text className="ml-1.5 text-base font-bold text-[#1A1617]">{backLabel}</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* CHANNELS Section */}
        <Text className="text-base font-bold tracking-wider text-[#706864] uppercase mb-1.5 px-2">
          Channels
        </Text>
        {channels.map((chan) => {
          const isActive = chan.id === activeConversationId;
          const elapsedLabel = formatRelativeElapsed(chan.lastActivityAt);
          return (
            <Pressable
              key={chan.id}
              onPress={() => onSelectConversation(chan.id)}
              className={`flex-row items-center p-2.5 mb-1 rounded-xl min-h-[48px] ${
                isActive
                  ? 'bg-[#EAE6DA] border border-[#E2DED6]'
                  : 'bg-transparent border border-transparent active:bg-[#F5F3EB]'
              }`}
            >
              <View
                className={`w-10 h-10 rounded-full items-center justify-center mr-2.5 shrink-0 ${
                  isActive ? 'bg-[#810021]' : 'bg-[#F5F3EB] border border-[#E2DED6]'
                }`}
              >
                <Text
                  className={`text-base font-bold ${isActive ? 'text-[#F5F3EB]' : 'text-[#1A1617]'}`}
                >
                  {chan.avatarText}
                </Text>
              </View>

              <View className="flex-1 min-w-0 mr-2">
                <Text className="text-base font-bold text-[#1A1617] truncate" numberOfLines={1}>
                  {chan.title}
                </Text>
                {chan.lastMessage ? (
                  <Text className="text-base text-[#706864] truncate" numberOfLines={1}>
                    {chan.lastMessage}
                  </Text>
                ) : null}
              </View>

              <View className="items-end justify-center shrink-0">
                {elapsedLabel ? (
                  <Text className="text-base font-medium text-[#706864] mb-0.5 tabular-nums">
                    {elapsedLabel}
                  </Text>
                ) : null}
                {chan.unreadCount > 0 ? (
                  <View className="min-w-[24px] h-6 px-1.5 rounded-full bg-[#810021] items-center justify-center">
                    <Text className="text-base font-bold text-[#F5F3EB] tabular-nums">
                      {chan.unreadCount}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}

        {/* DIRECT Section */}
        <Text className="text-base font-bold tracking-wider text-[#706864] uppercase mt-3 mb-1.5 px-2">
          Direct
        </Text>

        {/* 1. Active Direct Message Conversations */}
        {directMessages.map((dm) => {
          const isActive = dm.id === activeConversationId;
          const elapsedLabel = formatRelativeElapsed(dm.lastActivityAt);
          const counterpartId =
            dm.counterpartId ||
            activeStaffRoster.find(
              (u) =>
                u.id !== currentUserId &&
                (u.displayName.toLowerCase() === dm.title.toLowerCase() ||
                  dm.title.toLowerCase().includes(u.displayName.toLowerCase()))
            )?.id;
          const isColleagueOnline = counterpartId ? onlineUserIds.includes(counterpartId) : false;

          return (
            <Pressable
              key={dm.id}
              onPress={() => onSelectConversation(dm.id)}
              className={`flex-row items-center p-2.5 mb-1 rounded-xl min-h-[48px] ${
                isActive
                  ? 'bg-[#EAE6DA] border border-[#E2DED6]'
                  : 'bg-transparent border border-transparent active:bg-[#F5F3EB]'
              }`}
            >
              <View className="relative mr-2.5 shrink-0">
                <View
                  className={`w-10 h-10 rounded-full items-center justify-center ${
                    isActive ? 'bg-[#810021]' : 'bg-[#EAE6DA] border border-[#E2DED6]'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${isActive ? 'text-[#F5F3EB]' : 'text-[#1A1617]'}`}
                  >
                    {dm.avatarText}
                  </Text>
                </View>
                {isColleagueOnline ? (
                  <View className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#1F7A4C] border-2 border-white" />
                ) : null}
              </View>

              <View className="flex-1 min-w-0 mr-2">
                <Text className="text-base font-bold text-[#1A1617] truncate" numberOfLines={1}>
                  {dm.title}
                </Text>
                {dm.lastMessage ? (
                  <Text className="text-base text-[#706864] truncate" numberOfLines={1}>
                    {dm.lastMessage}
                  </Text>
                ) : null}
              </View>

              <View className="items-end justify-center shrink-0">
                {elapsedLabel ? (
                  <Text className="text-base font-medium text-[#706864] mb-0.5 tabular-nums">
                    {elapsedLabel}
                  </Text>
                ) : null}
                {dm.unreadCount > 0 ? (
                  <View className="min-w-[24px] h-6 px-1.5 rounded-full bg-[#810021] items-center justify-center">
                    <Text className="text-base font-bold text-[#F5F3EB] tabular-nums">
                      {dm.unreadCount}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}

        {/* 2. Available Venue Staff */}
        {availableColleagues.map((colleague) => {
          const isColleagueOnline = onlineUserIds.includes(colleague.id);
          const colleagueRole = colleague.role.replace('_', ' ');

          return (
            <Pressable
              key={colleague.id}
              onPress={() => onStartDmWithColleague(colleague)}
              className="flex-row items-center p-2.5 mb-1 rounded-xl bg-transparent border border-transparent active:bg-[#F5F3EB] min-h-[48px]"
            >
              <View className="relative mr-2.5 shrink-0">
                <View className="w-10 h-10 rounded-full bg-[#F5F3EB] border border-[#E2DED6] items-center justify-center">
                  <Text className="text-base font-bold text-[#1A1617]">
                    {colleague.displayName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </Text>
                </View>
                {isColleagueOnline ? (
                  <View className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#1F7A4C] border-2 border-white" />
                ) : null}
              </View>

              <View className="flex-1 min-w-0 mr-2">
                <Text className="text-base font-bold text-[#1A1617] truncate" numberOfLines={1}>
                  {colleague.displayName}
                </Text>
                <Text className="text-base text-[#706864] capitalize truncate" numberOfLines={1}>
                  {colleagueRole}
                </Text>
              </View>
            </Pressable>
          );
        })}

        {directMessages.length === 0 && availableColleagues.length === 0 ? (
          <View className="px-3 py-3 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl mb-2">
            <Text className="text-base text-[#706864]">No other active staff.</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};
