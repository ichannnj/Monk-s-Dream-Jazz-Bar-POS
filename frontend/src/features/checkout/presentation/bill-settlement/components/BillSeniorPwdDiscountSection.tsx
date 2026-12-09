import React from 'react';
import { View, Text, Pressable, TextInput, ScrollView } from 'react-native';
import { ShieldCheck, CheckCircle2, X } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { DiscountType } from '../../../utils/taxAndDiscountCalculator';

interface BillSeniorPwdDiscountSectionProps {
  discountType: DiscountType;
  setDiscountType: (type: DiscountType) => void;
  totalDiscountAmount: number;
  seniorPwdId: string;
  setSeniorPwdId: (id: string) => void;
  seniorPwdName: string;
  setSeniorPwdName: (name: string) => void;
  seniorItemSelectionMode: 'all' | 'select';
  setSeniorItemSelectionMode: (mode: 'all' | 'select') => void;
  selectedSeniorItemIds: Set<string>;
  setSelectedSeniorItemIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  customDiscountValue: string;
  setCustomDiscountValue: (val: string) => void;
  customDiscountMode: 'percent' | 'fixed';
  setCustomDiscountMode: (mode: 'percent' | 'fixed') => void;
  rawItems: any[];
}

export const BillSeniorPwdDiscountSection: React.FC<BillSeniorPwdDiscountSectionProps> = ({
  discountType,
  setDiscountType,
  totalDiscountAmount,
  seniorPwdId,
  setSeniorPwdId,
  seniorPwdName,
  setSeniorPwdName,
  seniorItemSelectionMode,
  setSeniorItemSelectionMode,
  selectedSeniorItemIds,
  setSelectedSeniorItemIds,
  customDiscountValue,
  setCustomDiscountValue,
  customDiscountMode,
  setCustomDiscountMode,
  rawItems,
}) => {
  return (
    <View className="bg-ledger-surface rounded-2xl p-3.5 border border-ledger-border mb-3.5">
      <View className="flex-row flex-wrap items-center justify-between gap-2 mb-2.5">
        <Text className="text-pos-base font-extrabold text-ledger-ink">
          Discounts &amp; Privileges
        </Text>
        {totalDiscountAmount > 0 ? (
          <View className="bg-velvet px-3 py-1 rounded-full">
            <Text className="text-pos-base font-black text-ledger-surface tabular-nums">
              -{formatCurrency(totalDiscountAmount)} OFF
            </Text>
          </View>
        ) : null}
      </View>

      {/* Discount Type Pills */}
      <View className="flex-row flex-wrap gap-2 mb-2.5">
        <Pressable
          onPress={() => setDiscountType('NONE')}
          className={`min-h-touch px-3.5 py-2.5 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
            discountType === 'NONE'
              ? 'bg-velvet border-velvet'
              : 'bg-ledger-card border-ledger-border-strong'
          }`}
        >
          <Text
            className={`text-pos-base font-extrabold ${
              discountType === 'NONE' ? 'text-ledger-surface' : 'text-ledger-ink'
            }`}
          >
            No Discount
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setDiscountType('SENIOR_CITIZEN')}
          className={`min-h-touch px-3.5 py-2.5 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
            discountType === 'SENIOR_CITIZEN'
              ? 'bg-velvet border-velvet'
              : 'bg-ledger-card border-ledger-border-strong'
          }`}
        >
          <Text
            className={`text-pos-base font-extrabold ${
              discountType === 'SENIOR_CITIZEN' ? 'text-ledger-surface' : 'text-ledger-ink'
            }`}
          >
            Senior Citizen (20%)
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setDiscountType('PWD')}
          className={`min-h-touch px-3.5 py-2.5 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
            discountType === 'PWD'
              ? 'bg-velvet border-velvet'
              : 'bg-ledger-card border-ledger-border-strong'
          }`}
        >
          <Text
            className={`text-pos-base font-extrabold ${
              discountType === 'PWD' ? 'text-ledger-surface' : 'text-ledger-ink'
            }`}
          >
            PWD (20%)
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setDiscountType('PROMO')}
          className={`min-h-touch px-3.5 py-2.5 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
            discountType === 'PROMO'
              ? 'bg-velvet border-velvet'
              : 'bg-ledger-card border-ledger-border-strong'
          }`}
        >
          <Text
            className={`text-pos-base font-extrabold ${
              discountType === 'PROMO' ? 'text-ledger-surface' : 'text-ledger-ink'
            }`}
          >
            Custom / Promo
          </Text>
        </Pressable>
      </View>

      {/* Senior Citizen / PWD Statutory Fields (BIR RR 7-2010) */}
      {(discountType === 'SENIOR_CITIZEN' || discountType === 'PWD') && (
        <View className="bg-ledger-card rounded-xl p-3 border border-ledger-border gap-2.5">
          <View className="flex-row items-center gap-2">
            <ShieldCheck size={18} color="#810021" />
            <Text className="text-pos-base font-extrabold text-ledger-ink flex-1">
              {discountType === 'SENIOR_CITIZEN'
                ? 'Senior Citizen OSCA Details'
                : 'PWD Beneficiary Details'}{' '}
              (Mandatory)
            </Text>
          </View>

          <View className="flex-col sm:flex-row gap-2.5">
            <View className="w-full sm:flex-1">
              <Text className="text-pos-base font-bold text-ledger-muted mb-1">
                {discountType === 'SENIOR_CITIZEN' ? 'OSCA ID Number *' : 'PWD ID Number *'}
              </Text>
              <View className="relative justify-center">
                <TextInput
                  value={seniorPwdId}
                  onChangeText={setSeniorPwdId}
                  placeholder="e.g. 12-3456-7890"
                  placeholderTextColor="#706864"
                  className={`min-h-touch bg-ledger-surface border border-ledger-border-strong rounded-xl px-3 py-2 text-pos-base font-bold text-ledger-ink ${
                    seniorPwdId.length > 0 ? 'pr-12' : ''
                  }`}
                />
                {seniorPwdId.length > 0 && (
                  <Pressable
                    onPress={() => setSeniorPwdId('')}
                    hitSlop={8}
                    className="absolute right-0 min-w-touch min-h-touch items-center justify-center rounded-xl active:opacity-80"
                    accessibilityRole="button"
                    accessibilityLabel="Clear ID"
                  >
                    <X size={16} color="#1A1617" />
                  </Pressable>
                )}
              </View>
            </View>

            <View className="w-full sm:flex-1">
              <Text className="text-pos-base font-bold text-ledger-muted mb-1">
                Cardholder Full Name *
              </Text>
              <View className="relative justify-center">
                <TextInput
                  value={seniorPwdName}
                  onChangeText={setSeniorPwdName}
                  placeholder="e.g. Maria Santos"
                  placeholderTextColor="#706864"
                  className={`min-h-touch bg-ledger-surface border border-ledger-border-strong rounded-xl px-3 py-2 text-pos-base font-bold text-ledger-ink ${
                    seniorPwdName.length > 0 ? 'pr-12' : ''
                  }`}
                />
                {seniorPwdName.length > 0 && (
                  <Pressable
                    onPress={() => setSeniorPwdName('')}
                    hitSlop={8}
                    className="absolute right-0 min-w-touch min-h-touch items-center justify-center rounded-xl active:opacity-80"
                    accessibilityRole="button"
                    accessibilityLabel="Clear Cardholder Name"
                  >
                    <X size={16} color="#1A1617" />
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {/* Scope Selector: All Items on this Tab vs Select Senior Items */}
          {rawItems.length >= 1 && (
            <View className="mt-1 pt-2.5 border-t border-ledger-border">
              <Text className="text-pos-base font-extrabold text-ledger-ink mb-2">
                Items Entitled to 20% Discount &amp; VAT Exemption:
              </Text>
              <View className="flex-col sm:flex-row gap-2 mb-2.5">
                <Pressable
                  onPress={() => setSeniorItemSelectionMode('all')}
                  className={`w-full sm:flex-1 min-h-touch px-3 py-2 rounded-xl border items-center justify-center active:scale-[0.985] active:opacity-90 ${
                    seniorItemSelectionMode === 'all'
                      ? 'bg-velvet border-velvet'
                      : 'bg-ledger-surface border-ledger-border-strong'
                  }`}
                >
                  <Text
                    className={`text-pos-base font-bold ${
                      seniorItemSelectionMode === 'all' ? 'text-ledger-surface' : 'text-ledger-ink'
                    }`}
                  >
                    All Items on Tab
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setSeniorItemSelectionMode('select')}
                  className={`w-full sm:flex-1 min-h-touch px-3 py-2 rounded-xl border items-center justify-center active:scale-[0.985] active:opacity-90 ${
                    seniorItemSelectionMode === 'select'
                      ? 'bg-velvet border-velvet'
                      : 'bg-ledger-surface border-ledger-border-strong'
                  }`}
                >
                  <Text
                    className={`text-pos-base font-bold ${
                      seniorItemSelectionMode === 'select'
                        ? 'text-ledger-surface'
                        : 'text-ledger-ink'
                    }`}
                  >
                    Select Specific Items ({selectedSeniorItemIds.size})
                  </Text>
                </Pressable>
              </View>

              {/* Interactive Checklist if 'select' mode */}
              {seniorItemSelectionMode === 'select' && (
                <ScrollView
                  className="max-h-[180px]"
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={true}
                  contentContainerClassName="gap-2"
                >
                  {rawItems.map((item) => {
                    const isDoorCharge =
                      item.categorySlug === 'door_charge' ||
                      (item.productName || '').toLowerCase().includes('door charge');
                    const isCorkage =
                      item.categorySlug === 'corkage' ||
                      item.productId === 'c0000001-0000-0000-0000-000000000001' ||
                      (item.productName || '').toLowerCase().includes('corkage');
                    const isExcluded = isDoorCharge || isCorkage;
                    const isSelected = !isExcluded && selectedSeniorItemIds.has(item.id);
                    return (
                      <Pressable
                        key={item.id}
                        disabled={isExcluded}
                        onPress={() => {
                          if (isExcluded) return;
                          const next = new Set(selectedSeniorItemIds);
                          if (isSelected) next.delete(item.id);
                          else next.add(item.id);
                          setSelectedSeniorItemIds(next);
                        }}
                        className={`min-h-touch flex-row items-center justify-between px-3 py-2 rounded-xl border active:scale-[0.99] ${
                          isSelected
                            ? 'bg-velvet-subtle border-velvet'
                            : 'bg-ledger-surface border-ledger-border'
                        } ${isExcluded ? 'opacity-55' : ''}`}
                      >
                        <View className="flex-row items-center gap-2.5 flex-1 min-w-0 mr-2">
                          <View
                            className={`w-5 h-5 rounded border items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-velvet border-velvet'
                                : 'border-ledger-border-strong bg-ledger-card'
                            }`}
                          >
                            {isSelected && <CheckCircle2 size={14} color="#F7F5F2" />}
                          </View>
                          <View className="flex-1 min-w-0">
                            <Text
                              className="text-pos-base font-bold text-ledger-ink"
                              numberOfLines={1}
                            >
                              {item.quantity}x {item.productName}
                              {isDoorCharge ? ' (No SC Discount)' : ''}
                            </Text>
                            {item.modifiers && item.modifiers.length > 0 ? (
                              <Text className="text-pos-base text-velvet font-semibold mt-0.5">
                                + {item.modifiers.join(', ')}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                        <Text className="text-pos-base font-black text-ledger-ink tabular-nums shrink-0">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          )}
        </View>
      )}

      {/* Custom Promo Discount Input */}
      {discountType === 'PROMO' && (
        <View className="bg-ledger-card rounded-xl p-3 border border-ledger-border gap-2.5">
          <Text className="text-pos-base font-bold text-ledger-ink">
            Custom / Promo Discount Value
          </Text>

          {/* Segmented Mode Selector */}
          <View className="flex-row rounded-xl bg-ledger-canvas p-1 gap-1 border border-ledger-border">
            <Pressable
              onPress={() => setCustomDiscountMode('percent')}
              className={`flex-1 min-h-touch rounded-lg items-center justify-center active:scale-[0.985] active:opacity-90 ${
                customDiscountMode === 'percent' ? 'bg-velvet' : 'bg-transparent'
              }`}
            >
              <Text
                className={`text-pos-base font-bold ${
                  customDiscountMode === 'percent' ? 'text-ledger-surface' : 'text-ledger-muted'
                }`}
              >
                Percentage (%)
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setCustomDiscountMode('fixed')}
              className={`flex-1 min-h-touch rounded-lg items-center justify-center active:scale-[0.985] active:opacity-90 ${
                customDiscountMode === 'fixed' ? 'bg-velvet' : 'bg-transparent'
              }`}
            >
              <Text
                className={`text-pos-base font-bold ${
                  customDiscountMode === 'fixed' ? 'text-ledger-surface' : 'text-ledger-muted'
                }`}
              >
                Fixed Amount (₱)
              </Text>
            </Pressable>
          </View>

          {/* Full-width Numeric Input */}
          <View className="flex-row items-center bg-ledger-surface border border-ledger-border-strong rounded-xl px-3 min-h-touch">
            <Text className="text-pos-base font-extrabold text-ledger-muted mr-2">
              {customDiscountMode === 'percent' ? '%' : '₱'}
            </Text>
            <TextInput
              value={customDiscountValue}
              onChangeText={(txt) => setCustomDiscountValue(txt.replace(/[^0-9.]/g, ''))}
              placeholder={
                customDiscountMode === 'percent'
                  ? 'Enter discount % (e.g. 10)'
                  : 'Enter peso discount (e.g. 100)'
              }
              placeholderTextColor="#706864"
              keyboardType="numeric"
              className="flex-1 text-pos-base font-bold text-ledger-ink py-2"
            />
          </View>
          {rawItems.some(
            (it) =>
              it.categorySlug === 'door_charge' ||
              it.categorySlug === 'corkage' ||
              it.productId === 'c0000001-0000-0000-0000-000000000001' ||
              (it.productName || '').toLowerCase().includes('door charge') ||
              (it.productName || '').toLowerCase().includes('corkage')
          ) && (
            <Text className="text-pos-base font-medium text-ledger-muted">
              Applies to Food &amp; Beverage items only (Door Charge &amp; Corkage are excluded).
            </Text>
          )}
        </View>
      )}
    </View>
  );
};
