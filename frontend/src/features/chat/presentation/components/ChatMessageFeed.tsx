import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Pin, X, Check, CheckCheck, Clock, AlertCircle, MessageSquare } from 'lucide-react-native';
import { ChatConversation, ChatMessage } from '../../domain/chat.types';
import { StaffChatUser, formatRelativeElapsed } from '../../data/chat.api';

export interface ChatMessageFeedProps {
  scrollViewRef: React.RefObject<ScrollView | null>;
  activeConversation: ChatConversation;
  currentMessages: ChatMessage[];
  currentSenderName: string;
  currentUserId?: string;
  onlineUserIds: string[];
  activeStaffRoster: StaffChatUser[];
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onSend: (text: string) => void;
  onUnpinAnnouncement: (conversationId: string) => void;
}

export const ChatMessageFeed: React.FC<ChatMessageFeedProps> = ({
  scrollViewRef,
  activeConversation,
  currentMessages,
  currentSenderName,
  currentUserId,
  onScroll,
  onSend,
  onUnpinAnnouncement,
}) => {
  return (
    <View className="flex-1 flex-col">
      {/* Pinned Announcement Banner */}
      {activeConversation.pinnedMessage ? (
        <View className="mx-4 sm:mx-6 mt-3 p-3 rounded-xl bg-[#EAE6DA] border border-[#E2DED6] flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <View className="flex-row items-center mb-0.5">
              <Pin size={14} color="#810021" />
              <Text className="ml-1.5 text-base font-bold tracking-wider text-[#810021] uppercase">
                Pinned · {activeConversation.pinnedMessage.author}
              </Text>
            </View>
            <Text className="text-base font-medium text-[#1A1617] leading-snug">
              {activeConversation.pinnedMessage.text}
            </Text>
          </View>

          <Pressable
            onPress={() => onUnpinAnnouncement(activeConversation.id)}
            className="min-h-[48px] min-w-[48px] rounded-xl items-center justify-center active:opacity-70"
            accessibilityRole="button"
            accessibilityLabel="Dismiss pinned message"
          >
            <X size={18} color="#706864" />
          </Pressable>
        </View>
      ) : null}

      {/* Conversation Feed */}
      <ScrollView
        ref={scrollViewRef}
        onScroll={onScroll}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        className="flex-1 px-4 sm:px-5 py-3"
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        {currentMessages.length === 0 ? (
          <View className="items-center justify-center py-16 px-4">
            <View className="w-14 h-14 rounded-full bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center mb-2.5">
              <Text className="text-base font-bold text-[#706864]">
                {activeConversation.avatarText || 'MD'}
              </Text>
            </View>
            <Text className="text-base font-bold text-[#1A1617] mb-1">No messages yet</Text>
            {activeConversation.type === 'dm' ? (
              <Pressable
                onPress={() => onSend('Hello!')}
                className="mt-3 flex-row items-center gap-2 bg-[#EAE6DA] border border-[#E2DED6] px-4 py-2 rounded-full active:opacity-80 min-h-[48px]"
                accessibilityRole="button"
                accessibilityLabel="Say hello to colleague"
              >
                <MessageSquare size={18} color="#810021" />
                <Text className="text-base font-bold text-[#810021]">Say hello</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          currentMessages.map((msg) => {
            if (msg.isSystem) {
              return (
                <View key={msg.id} className="self-center max-w-[85%] my-2">
                  <View className="bg-[#EAE6DA] border border-[#E2DED6] rounded-xl px-3.5 py-2">
                    <Text className="text-base font-bold text-[#810021] text-center mb-0.5">
                      Notice · {msg.timestamp}
                    </Text>
                    <Text className="text-base text-[#1A1617] text-center leading-relaxed">
                      {msg.message}
                    </Text>
                  </View>
                </View>
              );
            }

            const isMe =
              msg.senderName.trim().toLowerCase() === 'you' ||
              msg.senderName.trim().toLowerCase() === currentSenderName.trim().toLowerCase() ||
              (currentUserId && msg.senderId === currentUserId);

            const messageElapsed = msg.createdAt
              ? formatRelativeElapsed(msg.createdAt)
              : msg.timestamp;

            if (isMe) {
              return (
                <View key={msg.id} className="self-end max-w-[78%] mb-2.5 items-end">
                  <View className="bg-[#810021] rounded-2xl rounded-br-xs px-3.5 py-2.5">
                    <Text className="text-base font-normal text-[#F5F3EB] leading-relaxed">
                      {msg.message}
                    </Text>
                  </View>
                  <View className="flex-row items-center mt-1 mr-1">
                    <Text className="text-base font-medium text-[#706864] mr-1 tabular-nums">
                      {messageElapsed}
                    </Text>
                    {msg.deliveryStatus === 'sending' && <Clock size={14} color="#8C857E" />}
                    {msg.deliveryStatus === 'sent' && (
                      <Check size={14} color="#8C857E" strokeWidth={2.4} />
                    )}
                    {msg.deliveryStatus === 'delivered' && (
                      <CheckCheck size={15} color="#8C857E" strokeWidth={2.4} />
                    )}
                    {msg.deliveryStatus === 'seen' && (
                      <CheckCheck size={15} color="#810021" strokeWidth={2.4} />
                    )}
                    {msg.deliveryStatus === 'error' && <AlertCircle size={14} color="#810021" />}
                  </View>
                </View>
              );
            }

            return (
              <View key={msg.id} className="self-start max-w-[78%] mb-2.5 items-start">
                <Text className="text-base font-semibold text-[#706864] mb-0.5 ml-1">
                  {msg.senderName}
                </Text>
                <View className="bg-[#EAE6DA] rounded-2xl rounded-bl-xs px-3.5 py-2.5 border border-[#E2DED6]">
                  <Text className="text-base font-normal text-[#1A1617] leading-relaxed">
                    {msg.message}
                  </Text>
                </View>
                <Text className="text-base font-medium text-[#706864] mt-1 ml-1 tabular-nums">
                  {messageElapsed}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};
