import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { CheckCircle2, Flame, Snowflake, Minus, Plus } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { ResponsiveModal, TouchTextInput } from '@/features/shared';
import { MenuItem, ProductVariant, BeverageTemperature } from '../../../../types/floor';

export interface OrderModifierModalProps {
  item: MenuItem | null;
  selectedTemperature?: BeverageTemperature;
  selectedSize?: string;
  selectedModifiers: string[];
  selectedVariantOptions?: Record<string, string>; // groupId -> optionId
  notes: string;
  customPriceInput?: string;
  customQuantity?: number;
  onSelectTemperature: (temp: BeverageTemperature) => void;
  onSelectSize: (size: string) => void;
  onToggleModifier: (modName: string) => void;
  onSelectVariantOption?: (groupId: string, optionId: string) => void;
  onChangeNotes: (notes: string) => void;
  onChangeCustomPrice?: (val: string) => void;
  onChangeCustomQuantity?: (qty: number) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export const OrderModifierModal: React.FC<OrderModifierModalProps> = ({
  item,
  selectedTemperature = 'HOT',
  selectedSize,
  selectedModifiers,
  selectedVariantOptions = {},
  notes,
  customPriceInput = '',
  customQuantity = 1,
  onSelectTemperature,
  onSelectSize,
  onToggleModifier,
  onSelectVariantOption,
  onChangeNotes,
  onChangeCustomPrice,
  onChangeCustomQuantity,
  onClose,
  onConfirm,
}) => {
  const hasVariants = Boolean(item?.variants && item.variants.length > 0);
  const variantGroups = item?.variantGroups || [];

  const availableTemperatures = useMemo<BeverageTemperature[]>(() => {
    if (!hasVariants || !item?.variants) return [];
    const temps = new Set<BeverageTemperature>();
    item.variants.forEach((v) => {
      if (v.temperature && v.temperature !== 'NONE') {
        temps.add(v.temperature);
      }
    });
    return Array.from(temps);
  }, [hasVariants, item?.variants]);

  const availableSizes = useMemo<
    { sizeLabel: string; price: number; variant: ProductVariant }[]
  >(() => {
    if (!hasVariants || !item?.variants) return [];
    return item.variants
      .filter((v) => availableTemperatures.length === 0 || v.temperature === selectedTemperature)
      .map((v) => ({ sizeLabel: v.sizeLabel, price: v.price, variant: v }));
  }, [hasVariants, item?.variants, availableTemperatures, selectedTemperature]);

  const currentVariant = useMemo<ProductVariant | undefined>(() => {
    if (!hasVariants || !item?.variants) return undefined;
    return (
      item.variants.find((v) => {
        const tempMatch =
          availableTemperatures.length === 0 || v.temperature === selectedTemperature;
        const sizeMatch = selectedSize ? v.sizeLabel === selectedSize : true;
        return tempMatch && sizeMatch;
      }) || item.variants[0]
    );
  }, [hasVariants, item?.variants, availableTemperatures, selectedTemperature, selectedSize]);

  const isOpenPrice = Boolean(item?.isOpenPrice);
  const parsedCustomPrice = parseFloat(customPriceInput);
  const hasValidCustomPrice =
    !isOpenPrice ||
    (customPriceInput.trim() !== '' && !Number.isNaN(parsedCustomPrice) && parsedCustomPrice >= 0);

  const basePrice = isOpenPrice
    ? Number.isNaN(parsedCustomPrice)
      ? 0
      : Math.max(0, parsedCustomPrice)
    : currentVariant
      ? currentVariant.price
      : (item?.price ?? 0);

  const optionsDelta = useMemo(() => {
    let delta = 0;
    variantGroups.forEach((grp) => {
      const selectedOptId = selectedVariantOptions[grp.id];
      if (selectedOptId) {
        const opt = grp.options.find((o) => o.id === selectedOptId);
        if (opt) delta += opt.priceDelta;
      }
    });
    return delta;
  }, [variantGroups, selectedVariantOptions]);

  const modifiersDelta = useMemo(() => {
    if (!item?.modifiers) return 0;
    return selectedModifiers.reduce((acc, modName) => {
      const found = item.modifiers.find((m) => m.name === modName);
      return acc + (found ? found.priceDelta : 0);
    }, 0);
  }, [item?.modifiers, selectedModifiers]);

  const totalEffectivePrice =
    (basePrice + optionsDelta + modifiersDelta) * (isOpenPrice ? Math.max(1, customQuantity) : 1);

  const missingRequiredGroup = useMemo(() => {
    for (const grp of variantGroups) {
      if (grp.isRequired && !selectedVariantOptions[grp.id]) {
        return grp.name;
      }
    }
    return null;
  }, [variantGroups, selectedVariantOptions]);

  if (!item) return null;

  const subtitleParts = [`Base: ${formatCurrency(basePrice)}`];
  if (optionsDelta > 0) subtitleParts.push(`Flavor: +${formatCurrency(optionsDelta)}`);
  if (modifiersDelta > 0) {
    subtitleParts.push(`Add-ons (${selectedModifiers.length}): +${formatCurrency(modifiersDelta)}`);
  }

  const isConfirmDisabled = Boolean(missingRequiredGroup) || !hasValidCustomPrice;

  const variantBadge =
    currentVariant && currentVariant.temperature !== 'NONE' ? (
      <View
        className={`px-3 py-1.5 rounded-xl border ${
          currentVariant.temperature === 'HOT'
            ? 'bg-velvet-subtle border-velvet/25'
            : 'bg-ledger-canvas border-ledger-border'
        }`}
      >
        <Text
          className={`text-base font-extrabold ${
            currentVariant.temperature === 'HOT' ? 'text-velvet' : 'text-ledger-ink'
          }`}
        >
          {currentVariant.temperature === 'HOT' ? 'HOT' : 'ICED'} · {currentVariant.sizeLabel}
        </Text>
      </View>
    ) : null;

  const footerContent = (
    <View className="gap-2.5">
      {missingRequiredGroup ? (
        <View className="bg-velvet-subtle border border-velvet rounded-xl px-3.5 py-2.5">
          <Text className="text-base font-bold text-velvet text-center">
            Select an option for {missingRequiredGroup}
          </Text>
        </View>
      ) : null}

      <Pressable
        onPress={isConfirmDisabled ? undefined : onConfirm}
        disabled={isConfirmDisabled}
        className={`min-h-[52px] rounded-xl bg-velvet active:bg-velvet-strong px-4 flex-row items-center justify-center gap-2 active:scale-[0.985] ${
          isConfirmDisabled ? 'opacity-45' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel={`Add to Order, ${formatCurrency(totalEffectivePrice)}`}
      >
        <CheckCircle2 size={18} color="#F5F3EB" strokeWidth={2.4} />
        <Text className="text-base font-extrabold text-ledger-surface tabular-nums">
          Add to Order · {formatCurrency(totalEffectivePrice)}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={Boolean(item)}
      onClose={onClose}
      title={item.name}
      subtitle={subtitleParts.join(' · ')}
      headerRight={variantBadge}
      footer={footerContent}
      size="md"
      scrollable
    >
      <View className="gap-4 pb-2">
        {/* Variant Groups (e.g., Flavor - Single Select Radio) */}
        {variantGroups.map((grp) => {
          const currentSelectedOptId = selectedVariantOptions[grp.id];
          return (
            <View key={grp.id} className="gap-2">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-base font-extrabold text-ledger-ink">{grp.name}</Text>
                <Text
                  className={`text-base font-bold uppercase ${
                    grp.isRequired ? 'text-velvet' : 'text-ledger-muted'
                  }`}
                >
                  {grp.isRequired ? 'Required' : 'Optional'}
                </Text>
              </View>

              <View className="flex-row flex-wrap gap-2">
                {grp.options.map((opt) => {
                  const isSelected = currentSelectedOptId === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => onSelectVariantOption?.(grp.id, isSelected ? '' : opt.id)}
                      className={`min-h-[48px] flex-row items-center px-3.5 py-2.5 rounded-xl border gap-2.5 active:scale-[0.985] ${
                        isSelected
                          ? 'border-velvet bg-velvet-subtle'
                          : 'border-ledger-border bg-ledger-card'
                      }`}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                    >
                      <View
                        className={`w-5 h-5 rounded-full border items-center justify-center ${
                          isSelected
                            ? 'border-velvet bg-velvet'
                            : 'border-ledger-border-strong bg-ledger-surface'
                        }`}
                      >
                        {isSelected ? (
                          <View className="w-2 h-2 rounded-full bg-ledger-surface" />
                        ) : null}
                      </View>
                      <Text
                        className={`text-base ${
                          isSelected ? 'font-bold text-velvet' : 'font-semibold text-ledger-ink'
                        }`}
                      >
                        {opt.name}
                      </Text>
                      <Text
                        className={`text-base font-semibold tabular-nums ${
                          isSelected ? 'text-velvet' : 'text-ledger-muted'
                        }`}
                      >
                        {opt.priceDelta > 0 ? `+${formatCurrency(opt.priceDelta)}` : 'Standard'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* Temperature Selector (Hot / Cold) */}
        {availableTemperatures.length > 1 ? (
          <View className="gap-2">
            <Text className="text-base font-extrabold text-ledger-ink">Temperature</Text>
            <View className="flex-row gap-2.5">
              {availableTemperatures.includes('HOT') ? (
                <Pressable
                  onPress={() => onSelectTemperature('HOT')}
                  className={`flex-1 min-h-[48px] rounded-xl border flex-row items-center justify-center gap-2 px-3 active:scale-[0.985] ${
                    selectedTemperature === 'HOT'
                      ? 'border-velvet bg-velvet-subtle'
                      : 'border-ledger-border bg-ledger-card'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedTemperature === 'HOT' }}
                >
                  <Flame
                    size={18}
                    color={selectedTemperature === 'HOT' ? '#810021' : '#706864'}
                    strokeWidth={2.2}
                  />
                  <Text
                    className={`text-base font-bold ${
                      selectedTemperature === 'HOT' ? 'text-velvet' : 'text-ledger-ink'
                    }`}
                  >
                    Hot
                  </Text>
                </Pressable>
              ) : null}

              {availableTemperatures.includes('COLD') ? (
                <Pressable
                  onPress={() => onSelectTemperature('COLD')}
                  className={`flex-1 min-h-[48px] rounded-xl border flex-row items-center justify-center gap-2 px-3 active:scale-[0.985] ${
                    selectedTemperature === 'COLD'
                      ? 'border-velvet bg-velvet-subtle'
                      : 'border-ledger-border bg-ledger-card'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedTemperature === 'COLD' }}
                >
                  <Snowflake
                    size={18}
                    color={selectedTemperature === 'COLD' ? '#810021' : '#706864'}
                    strokeWidth={2.2}
                  />
                  <Text
                    className={`text-base font-bold ${
                      selectedTemperature === 'COLD' ? 'text-velvet' : 'text-ledger-ink'
                    }`}
                  >
                    Cold
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Size Selector */}
        {availableSizes.length > 1 ? (
          <View className="gap-2">
            <Text className="text-base font-extrabold text-ledger-ink">Size</Text>
            <View className="flex-row flex-wrap gap-2.5">
              {availableSizes.map((s) => {
                const isSelected = selectedSize === s.sizeLabel;
                return (
                  <Pressable
                    key={s.sizeLabel}
                    onPress={() => onSelectSize(s.sizeLabel)}
                    className={`flex-1 min-w-[110px] min-h-[48px] rounded-xl border px-3.5 py-2 items-center justify-center active:scale-[0.985] ${
                      isSelected
                        ? 'border-velvet bg-velvet-subtle'
                        : 'border-ledger-border bg-ledger-card'
                    }`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-velvet' : 'text-ledger-ink'
                      }`}
                    >
                      {s.sizeLabel}
                    </Text>
                    <Text
                      className={`text-base font-semibold tabular-nums ${
                        isSelected ? 'text-velvet' : 'text-ledger-muted'
                      }`}
                    >
                      {formatCurrency(s.price)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Add-ons / Modifiers List */}
        {item.modifiers && item.modifiers.length > 0 ? (
          <View className="gap-2">
            <Text className="text-base font-extrabold text-ledger-ink">Add-ons</Text>
            <View className="gap-2">
              {item.modifiers.map((mod) => {
                const isSelected = selectedModifiers.includes(mod.name);
                return (
                  <Pressable
                    key={mod.id || mod.name}
                    onPress={() => onToggleModifier(mod.name)}
                    className={`min-h-[48px] rounded-xl border px-3.5 py-2.5 flex-row items-center justify-between gap-3 active:scale-[0.985] ${
                      isSelected
                        ? 'border-velvet bg-velvet-subtle'
                        : 'border-ledger-border bg-ledger-card'
                    }`}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${mod.name}, +${formatCurrency(mod.priceDelta)}`}
                  >
                    <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
                      <View
                        className={`w-5 h-5 rounded-md border items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-velvet bg-velvet'
                            : 'border-ledger-border-strong bg-ledger-surface'
                        }`}
                      >
                        {isSelected ? (
                          <CheckCircle2 size={14} color="#F5F3EB" strokeWidth={3} />
                        ) : null}
                      </View>
                      <Text
                        className={`text-base flex-1 ${
                          isSelected ? 'font-bold text-velvet' : 'font-semibold text-ledger-ink'
                        }`}
                        numberOfLines={2}
                      >
                        {mod.name}
                      </Text>
                    </View>
                    <Text
                      className={`text-base font-bold tabular-nums shrink-0 ${
                        isSelected ? 'text-velvet' : 'text-ledger-muted'
                      }`}
                    >
                      {mod.priceDelta > 0 ? `+${formatCurrency(mod.priceDelta)}` : 'Free'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Open Price & Quantity */}
        {isOpenPrice ? (
          <View className="gap-3">
            <TouchTextInput
              label="Set Peso Amount (₱)"
              leftElement={<Text className="text-pos-md font-extrabold text-velvet">₱</Text>}
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={customPriceInput}
              onChangeText={(val) => onChangeCustomPrice?.(val.replace(/[^0-9.]/g, ''))}
              onClear={() => onChangeCustomPrice?.('')}
              clearable
              accessibilityLabel="Set custom peso amount"
            />

            {/* Quick Peso Presets */}
            <View className="flex-row flex-wrap gap-2">
              {[200, 300, 500, 1000].map((preset) => {
                const isActive = parsedCustomPrice === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => onChangeCustomPrice?.(String(preset))}
                    className={`min-h-[48px] px-4 rounded-xl border items-center justify-center active:scale-[0.985] ${
                      isActive ? 'border-velvet bg-velvet' : 'border-ledger-border bg-ledger-card'
                    }`}
                    accessibilityRole="button"
                    accessibilityLabel={`Set amount ${preset} pesos`}
                  >
                    <Text
                      className={`text-base font-bold tabular-nums ${
                        isActive ? 'text-ledger-surface' : 'text-ledger-ink'
                      }`}
                    >
                      ₱{preset.toLocaleString()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Quantity Stepper */}
            <View className="flex-row items-center justify-between bg-ledger-card border border-ledger-border rounded-xl px-4 py-2.5">
              <Text className="text-base font-bold text-ledger-ink">Quantity</Text>
              <View className="flex-row items-center gap-2.5">
                <Pressable
                  onPress={() => onChangeCustomQuantity?.(Math.max(1, customQuantity - 1))}
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.985]"
                  accessibilityRole="button"
                  accessibilityLabel="Decrease quantity"
                >
                  <Minus size={18} color="#1A1617" strokeWidth={2.2} />
                </Pressable>
                <Text className="text-base font-extrabold text-ledger-ink tabular-nums min-w-[36px] text-center">
                  {customQuantity}
                </Text>
                <Pressable
                  onPress={() => onChangeCustomQuantity?.(customQuantity + 1)}
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.985]"
                  accessibilityRole="button"
                  accessibilityLabel="Increase quantity"
                >
                  <Plus size={18} color="#1A1617" strokeWidth={2.2} />
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}

        {/* Special Prep Notes */}
        <TouchTextInput
          label="Special Instructions"
          placeholder="Special instructions..."
          value={notes}
          onChangeText={onChangeNotes}
          onClear={() => onChangeNotes('')}
          clearable
          accessibilityLabel="Special instructions"
        />
      </View>
    </ResponsiveModal>
  );
};
