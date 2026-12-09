import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import {
  UtensilsCrossed,
  Coffee,
  CreditCard,
  Leaf,
  AlertTriangle,
  AlertCircle,
  Ban,
  Search,
  FolderPlus,
} from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { toast } from '@/features/shared/toast/useToastStore';
import { MenuItem } from '../../../../types/floor';
import { resolveCategoryIcon } from './OrderCategoryBar';

export interface OrderMenuItemGridProps {
  items: MenuItem[];
  onItemClick: (item: MenuItem) => void;
  searchQuery?: string;
  selectedCategoryLabel?: string;
  onClearSearch?: () => void;
}

const MenuItemCard: React.FC<{
  item: MenuItem;
  onItemClick: (item: MenuItem) => void;
}> = ({ item, onItemClick }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const isExplicitlyDisabled = !item.isAvailable;
  const isDepleted = item.stockStatus === 'depleted';
  const isLowStock = item.stockStatus === 'low_stock';
  const CategoryIcon = resolveCategoryIcon(item.category, item.categoryName, item.stationTarget);

  const hasVariants = Boolean(item.variants && item.variants.length > 0);
  const minVariantPrice = hasVariants
    ? Math.min(...(item.variants?.map((v) => v.price) || [item.price]))
    : item.price;
  const maxVariantPrice = hasVariants
    ? Math.max(...(item.variants?.map((v) => v.price) || [item.price]))
    : item.price;
  const isMultiPrice = hasVariants && minVariantPrice !== maxVariantPrice;

  const displayPrice =
    item.isResoldOutsideFood && item.originalCost ? item.originalCost * 1.2 : minVariantPrice;

  const priceLabel = item.isOpenPrice
    ? 'Custom ₱'
    : isMultiPrice
      ? `From ${formatCurrency(minVariantPrice)}`
      : formatCurrency(displayPrice);

  const isFeeItem =
    item.isOpenPrice || item.category === 'fees_charges' || item.category === 'door_charge';
  const isBarTarget = isFeeItem || item.stationTarget === 'bar';

  const handlePress = () => {
    if (isExplicitlyDisabled) return;
    if (isDepleted) {
      toast.warning(
        `${item.name}: Ingredient is depleted in inventory (${item.stockAlertMessage || '0 stock'}). Order allowed.`,
        { title: 'Depleted Stock Warning' }
      );
    } else if (isLowStock) {
      toast.info(`${item.name}: Low ingredient stock (${item.stockAlertMessage}). Order allowed.`, {
        title: 'Low Stock Notice',
      });
    }
    onItemClick(item);
  };

  const cardBorderClass = isExplicitlyDisabled
    ? 'border-ledger-border opacity-55'
    : isDepleted
      ? 'border-status-error'
      : isLowStock
        ? 'border-status-prep'
        : 'border-ledger-border';

  return (
    <Pressable
      onPress={handlePress}
      disabled={isExplicitlyDisabled}
      className={`min-h-[48px] rounded-xl bg-ledger-card border ${cardBorderClass} overflow-hidden flex-col justify-between ${
        !isExplicitlyDisabled ? 'active:scale-[0.985] active:opacity-90' : ''
      }`}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${priceLabel}`}
    >
      {/* Top Image Banner */}
      <View className="h-28 w-full bg-ledger-surface relative overflow-hidden border-b border-ledger-border">
        {item.imageUrl && !imageFailed ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View className="flex-1 items-center justify-center bg-ledger-surface">
            <CategoryIcon size={32} color="#8C857E" strokeWidth={1.8} />
          </View>
        )}

        {/* Station Target Tag */}
        <View
          className={`absolute top-2 right-2 px-2.5 py-1 rounded-lg border flex-row items-center gap-1.5 ${
            isBarTarget
              ? 'bg-ledger-card border-ledger-border'
              : 'bg-velvet-subtle border-velvet/20'
          }`}
        >
          {isFeeItem ? (
            <CreditCard size={14} color="#1A1617" strokeWidth={2.2} />
          ) : isBarTarget ? (
            <CategoryIcon size={14} color="#1A1617" strokeWidth={2.2} />
          ) : (
            <UtensilsCrossed size={14} color="#810021" strokeWidth={2.2} />
          )}
          <Text
            className={`text-base font-bold ${isBarTarget ? 'text-ledger-ink' : 'text-velvet'}`}
          >
            {isFeeItem ? 'FEE' : isBarTarget ? 'BAR' : 'KITCHEN'}
          </Text>
        </View>

        {/* Non-Blocking Low Stock / Depleted Badge */}
        {!isExplicitlyDisabled && isDepleted ? (
          <View className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-status-error-subtle border border-status-error/30 flex-row items-center gap-1.5">
            <AlertTriangle size={14} color="#9F1239" strokeWidth={2.4} />
            <Text className="text-base font-bold text-status-error tabular-nums" numberOfLines={1}>
              {item.lowestStockIngredient
                ? `Depleted (${item.lowestStockIngredient.currentStock.toFixed(1)}${item.lowestStockIngredient.unit})`
                : 'Depleted'}
            </Text>
          </View>
        ) : null}

        {!isExplicitlyDisabled && !isDepleted && isLowStock ? (
          <View className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-status-prep-subtle border border-status-prep/30 flex-row items-center gap-1.5">
            <AlertCircle size={14} color="#B86B12" strokeWidth={2.4} />
            <Text className="text-base font-bold text-status-prep tabular-nums" numberOfLines={1}>
              {item.lowestStockIngredient
                ? `Low (${item.lowestStockIngredient.currentStock.toFixed(1)}${item.lowestStockIngredient.unit})`
                : 'Low Stock'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Card Body */}
      <View className="p-3.5 flex-1 justify-between gap-2">
        <View>
          <View className="flex-row items-start justify-between gap-2">
            <Text className="text-base font-extrabold text-ledger-ink flex-1" numberOfLines={2}>
              {item.name}
            </Text>
            <Text className="text-base font-extrabold text-velvet tabular-nums shrink-0">
              {priceLabel}
            </Text>
          </View>

          {item.description ? (
            <Text className="text-base text-ledger-muted mt-1 leading-snug" numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>

        {/* Dietary, Allergens & Outside Food Row */}
        {item.dietary.length > 0 || item.allergens.length > 0 || item.isResoldOutsideFood ? (
          <View className="flex-row flex-wrap gap-1.5 pt-1">
            {item.dietary.map((d) => (
              <View
                key={d}
                className="px-2 py-0.5 rounded-lg bg-status-ready-subtle border border-status-ready/25 flex-row items-center gap-1"
              >
                <Leaf size={13} color="#1F7A4C" strokeWidth={2.2} />
                <Text className="text-base font-semibold text-status-ready">{d}</Text>
              </View>
            ))}

            {item.allergens.map((a) => (
              <View
                key={a}
                className="px-2 py-0.5 rounded-lg bg-status-prep-subtle border border-status-prep/25 flex-row items-center gap-1"
              >
                <AlertTriangle size={13} color="#B86B12" strokeWidth={2.2} />
                <Text className="text-base font-semibold text-status-prep">{a}</Text>
              </View>
            ))}

            {item.isResoldOutsideFood ? (
              <View className="px-2 py-0.5 rounded-lg bg-velvet-subtle border border-velvet/20">
                <Text className="text-base font-semibold text-velvet">Outside (+20%)</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Unavailable Overlay */}
      {isExplicitlyDisabled ? (
        <View className="absolute inset-0 bg-ledger-surface/90 items-center justify-center p-4">
          <Ban size={24} color="#9F1239" strokeWidth={2.4} />
          <Text className="text-base font-extrabold text-status-error mt-1.5 tracking-wide">
            UNAVAILABLE
          </Text>
          <Text className="text-base text-ledger-muted text-center mt-0.5" numberOfLines={2}>
            {item.outOfStockReason || 'Temporarily disabled'}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
};

export const OrderMenuItemGrid: React.FC<OrderMenuItemGridProps> = ({
  items,
  onItemClick,
  searchQuery = '',
  selectedCategoryLabel = 'this category',
  onClearSearch,
}) => {
  if (items.length === 0) {
    const isSearching = searchQuery.trim().length > 0;
    return (
      <ScrollView
        className="flex-1 bg-ledger-canvas"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center justify-center max-w-md w-full px-6 py-8 bg-ledger-card rounded-2xl border border-ledger-border">
          {isSearching ? (
            <Search size={36} color="#8C857E" />
          ) : (
            <FolderPlus size={36} color="#8C857E" />
          )}
          <Text className="mt-3 text-pos-md font-extrabold text-ledger-ink text-center">
            {isSearching
              ? `No dishes or drinks match "${searchQuery.trim()}"`
              : `No menu items in "${selectedCategoryLabel}" yet`}
          </Text>
          <Text className="mt-1.5 text-base text-ledger-muted text-center leading-relaxed">
            {isSearching
              ? 'Check the spelling or try searching for another menu item.'
              : 'Products assigned to this category in Admin Back-Office > Menu Recipes will appear here.'}
          </Text>
          {isSearching && onClearSearch ? (
            <Pressable
              onPress={onClearSearch}
              className="mt-5 min-h-[48px] px-5 bg-ledger-canvas border border-ledger-border active:opacity-85 rounded-xl items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Clear search filter"
            >
              <Text className="text-base font-bold text-ledger-ink">Clear Search</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-ledger-canvas"
      contentContainerStyle={{ padding: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 min-[1920px]:grid-cols-5 gap-3 items-stretch">
        {items.map((item) => (
          <MenuItemCard key={item.id} item={item} onItemClick={onItemClick} />
        ))}
      </View>
    </ScrollView>
  );
};
