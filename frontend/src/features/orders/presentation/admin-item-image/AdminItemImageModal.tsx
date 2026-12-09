import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import {
  X,
  Camera,
  Check,
  UtensilsCrossed,
  Coffee,
  UploadCloud,
  FileImage,
  AlertCircle,
} from 'lucide-react-native';
import { ResponsiveModal } from '@/features/shared';
import { formatCurrency } from '@monks/shared';
import { MenuItem } from '../../../../types/floor';
import { useAdminItemImageController } from './useAdminItemImageController';
import { AdminItemPresetsTab } from './AdminItemPresetsTab';

export interface AdminItemImageModalProps {
  visible: boolean;
  item: MenuItem | null;
  onClose: () => void;
  onSaveImage: (itemId: string, newImageUrl: string) => Promise<boolean>;
}

export const AdminItemImageModal: React.FC<AdminItemImageModalProps> = ({
  visible,
  item,
  onClose,
  onSaveImage,
}) => {
  const {
    imageUrl,
    setImageUrl,
    stagedImage,
    isSaving,
    hasImageLoadError,
    setHasImageLoadError,
    errorMessage,
    activeTab,
    setActiveTab,
    displayUri,
    triggerFileBrowser,
    handleSave,
    clearImage,
    selectPreset,
  } = useAdminItemImageController({
    visible,
    item,
    onClose,
    onSaveImage,
  });

  if (!item) return null;

  const isBarTarget = item.stationTarget === 'bar';

  const footerContent = (
    <View className="flex-row items-center gap-3">
      <Pressable
        onPress={onClose}
        className="flex-1 min-h-[48px] rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center px-4 active:scale-[0.985]"
        accessibilityRole="button"
        accessibilityLabel="Cancel photo change"
      >
        <Text className="text-base font-bold text-ledger-ink">Cancel</Text>
      </Pressable>

      <Pressable
        onPress={handleSave}
        disabled={isSaving}
        className={`flex-[2] min-h-[48px] rounded-xl bg-velvet active:bg-velvet-strong flex-row items-center justify-center gap-2 px-4 active:scale-[0.985] ${
          isSaving ? 'opacity-50' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Save photo to database"
      >
        {isSaving ? (
          <ActivityIndicator size="small" color="#F7F5F2" />
        ) : (
          <>
            <Check size={18} color="#F7F5F2" strokeWidth={2.4} />
            <Text className="text-base font-extrabold text-ledger-surface">
              Save to Menu &amp; Database
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title="Update Menu Photo"
      subtitle={`${item.name} (${formatCurrency(item.price)})`}
      headerIcon={
        <View className="w-11 h-11 rounded-xl bg-velvet-subtle border border-velvet/20 items-center justify-center">
          <Camera size={20} color="#810021" strokeWidth={2.2} />
        </View>
      }
      footer={footerContent}
      size="md"
      scrollable
    >
      <View className="gap-4 pb-2">
        {/* Live Preview Box */}
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-base font-extrabold text-ledger-ink">Live Preview</Text>
            {stagedImage ? (
              <Text className="text-base font-bold text-status-ready tabular-nums">
                Staged WebP ({Math.round(stagedImage.sizeBytes / 1024)} KB)
              </Text>
            ) : null}
          </View>

          <View className="h-44 w-full rounded-xl bg-ledger-card border border-ledger-border overflow-hidden relative">
            {displayUri && !hasImageLoadError ? (
              <Image
                source={{ uri: displayUri }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                transition={200}
                onError={() => setHasImageLoadError(true)}
              />
            ) : (
              <View className="flex-1 items-center justify-center p-4 bg-ledger-surface">
                <UtensilsCrossed size={36} color="#8C857E" strokeWidth={1.8} />
                <Text className="text-base font-semibold text-ledger-muted mt-2 text-center">
                  {hasImageLoadError ? 'Failed to load image preview' : 'No photo specified'}
                </Text>
              </View>
            )}

            <View
              className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg border flex-row items-center gap-1.5 ${
                isBarTarget
                  ? 'bg-ledger-card border-ledger-border'
                  : 'bg-velvet-subtle border-velvet/20'
              }`}
            >
              {isBarTarget ? (
                <Coffee size={14} color="#1A1617" strokeWidth={2.2} />
              ) : (
                <UtensilsCrossed size={14} color="#810021" strokeWidth={2.2} />
              )}
              <Text
                className={`text-base font-bold ${isBarTarget ? 'text-ledger-ink' : 'text-velvet'}`}
              >
                {isBarTarget ? 'BAR' : 'KITCHEN'}
              </Text>
            </View>

            {displayUri ? (
              <Pressable
                onPress={clearImage}
                className="absolute top-2 right-2 min-h-[48px] min-w-[48px] rounded-xl bg-ledger-ink/80 items-center justify-center active:opacity-80"
                accessibilityRole="button"
                accessibilityLabel="Clear staged photo"
              >
                <X size={18} color="#F7F5F2" strokeWidth={2.4} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Error Message */}
        {errorMessage ? (
          <View className="flex-row items-center bg-status-error-subtle border border-status-error/30 p-3 rounded-xl gap-2.5">
            <AlertCircle size={18} color="#9F1239" />
            <Text className="text-base font-semibold text-status-error flex-1">{errorMessage}</Text>
          </View>
        ) : null}

        {/* Mode Switcher */}
        <View className="flex-row bg-ledger-canvas border border-ledger-border p-1 rounded-xl gap-1">
          <Pressable
            onPress={() => setActiveTab('upload')}
            className={`flex-1 min-h-[48px] rounded-lg items-center justify-center ${
              activeTab === 'upload' ? 'bg-ledger-card border border-ledger-border' : ''
            }`}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'upload' }}
          >
            <Text
              className={`text-base font-bold ${
                activeTab === 'upload' ? 'text-velvet' : 'text-ledger-muted'
              }`}
            >
              Upload File
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('url')}
            className={`flex-1 min-h-[48px] rounded-lg items-center justify-center ${
              activeTab === 'url' ? 'bg-ledger-card border border-ledger-border' : ''
            }`}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'url' }}
          >
            <Text
              className={`text-base font-bold ${
                activeTab === 'url' ? 'text-velvet' : 'text-ledger-muted'
              }`}
            >
              URL &amp; Presets
            </Text>
          </Pressable>
        </View>

        {/* TAB 1: FILE UPLOAD */}
        {activeTab === 'upload' ? (
          <Pressable
            onPress={triggerFileBrowser}
            className="min-h-[120px] border-2 border-dashed border-ledger-border-strong bg-ledger-card rounded-xl p-5 items-center justify-center gap-1.5 active:opacity-85"
            accessibilityRole="button"
            accessibilityLabel="Choose image from device"
          >
            <UploadCloud size={28} color="#810021" strokeWidth={2.2} />
            <Text className="text-base font-bold text-ledger-ink mt-1 text-center">
              Choose image from device
            </Text>
            <Text className="text-base text-ledger-muted text-center">
              Accepts photos up to 8 MB (Auto-compressed to ~30KB WebP)
            </Text>

            {stagedImage ? (
              <View className="flex-row items-center mt-2 bg-status-ready-subtle border border-status-ready/30 px-3 py-1.5 rounded-lg gap-1.5">
                <FileImage size={16} color="#1F7A4C" />
                <Text className="text-base font-bold text-status-ready tabular-nums">
                  {stagedImage.width}×{stagedImage.height}px ·{' '}
                  {Math.round(stagedImage.sizeBytes / 1024)} KB WebP
                  {stagedImage.compressionRatioPercent > 0
                    ? ` (-${stagedImage.compressionRatioPercent}%)`
                    : ''}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}

        {/* TAB 2: Direct Image URL & Presets */}
        {activeTab === 'url' ? (
          <AdminItemPresetsTab
            imageUrl={imageUrl}
            onSelectPreset={selectPreset}
            onClearImage={clearImage}
            onChangeUrl={(txt) => {
              clearImage();
              setImageUrl(txt);
            }}
          />
        ) : null}
      </View>
    </ResponsiveModal>
  );
};
