import React from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Modal, Pressable, ScrollView } from 'react-native';
import { X, BookOpen, CheckCircle2 } from 'lucide-react-native';

interface AccountingTerminologyModalProps {
  visible: boolean;
  onClose: () => void;
}

const TERMS: {
  term: string;
  formula?: string;
  description: string;
}[] = [
  {
    term: '1. Gross Sales (VAT-Inclusive)',
    formula: 'Gross Sales = Total Sales (VAT-Inc) + Discounts + Comps',
    description:
      'Total menu value of all settled food, beverage, door charge, and corkage items before any discounts or complimentary deductions. All menu prices are VAT-Inclusive.',
  },
  {
    term: '2. Less: Senior/PWD/Promo Discounts & Complimentary (House Comps)',
    description:
      'Deductions from Gross Sales: Senior Citizen & PWD statutory discounts (12% VAT relief + 20% off), Promo/Custom discounts, and 100% Complimentary (House Comps), shown on their own lines.',
  },
  {
    term: '3. Total Sales (VAT-Inclusive)',
    formula: 'Total Sales (VAT-Inc) = Gross Sales − Discounts − Comps',
    description:
      'Total revenue collectible for items & corkage before VAT extraction and before adding Service Charge. This matches the Total Sales (VAT-Inc) figure on X/Y/Z shift readings.',
  },
  {
    term: '4. Net Sales / VATable Sales (Net of VAT) & VAT (12%)',
    formula: 'VATable = Regular Total ÷ 1.12  |  VAT (12%) = Regular Total − VATable',
    description:
      'Because menu prices already include 12% VAT, Net Sales (Net of VAT) extracts the tax-free revenue base (VATable Sales + VAT-Exempt Sales), and VAT (12%) isolates the recorded 12% VAT.',
  },
  {
    term: '5. (E) VAT-Exempt Sales (Senior / PWD / Non-VAT)',
    formula: 'Senior/PWD Payable = (Item Gross ÷ 1.12) × 80%',
    description:
      'Sales to Senior Citizens and PWDs (RA 9994 / RA 10754) and Non-VAT items are VAT-exempt and included in Net Sales (Net of VAT) with ₱0.00 VAT.',
  },
  {
    term: '6. Service Charge (10%)',
    formula: '100% to staff pool (RA 11360)',
    description:
      'Under Philippine law (RA 11360 & DOLE DO 242-24), 100% of collected Service Charge is a pass-through liability distributed to eligible rank-and-file staff (excluding management/admin/accountants).',
  },
  {
    term: '7. Total Amount Due',
    formula: 'Total Amount Due = Net of VAT + VAT (12%) + Service Charge (+ Corkage)',
    description:
      'The exact cash, card, e-wallet, and delivery platform tender received from guests. Always reconciles to the centavo with the payment tender mix.',
  },
];

export const AccountingTerminologyModal: React.FC<AccountingTerminologyModalProps> = ({
  visible,
  onClose,
}) => {
  useBackOverlay(visible, onClose, { label: 'AccountingTerminologyModal' });
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 justify-center items-center p-3 sm:p-5">
        <Pressable className="absolute inset-0" onPress={onClose} />

        <View
          onStartShouldSetResponder={() => true}
          className="bg-[#F7F5F2] rounded-3xl w-full max-w-2xl max-h-[88vh] border border-stone-200 shadow-2xl overflow-hidden flex-col"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between px-4 sm:px-6 py-4 bg-white border-b border-stone-200">
            <View className="flex-row items-center gap-2.5 flex-1 min-w-0 pr-2">
              <View className="w-9 h-9 rounded-xl bg-[#810021] items-center justify-center shrink-0">
                <BookOpen size={18} color="#F7F5F2" />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  className="text-base sm:text-lg font-extrabold text-[#1A1617]"
                  numberOfLines={1}
                >
                  Accounting Terms &amp; Formulas
                </Text>
                <Text className="text-xs text-[#706864]" numberOfLines={1}>
                  PH Hospitality · VAT-Inclusive Menu Pricing
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityLabel="Close terminology guide"
              className="w-12 h-12 rounded-xl bg-[#EFECE6] items-center justify-center active:bg-stone-200 shrink-0"
            >
              <X size={20} color="#1A1617" />
            </Pressable>
          </View>

          {/* Body */}
          <ScrollView className="flex-1 p-4 sm:p-6" showsVerticalScrollIndicator={false}>
            {/* Master Equation Banner */}
            <View className="rounded-2xl bg-[#810021] p-4 mb-4">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                Master Reconciliation Equation
              </Text>
              <Text className="mt-1 text-sm sm:text-base font-black text-white leading-snug">
                Total Amount Due = Net Sales (Net of VAT) + VAT (12%) + Service Charge (+ Corkage)
              </Text>
              <Text className="mt-1.5 text-xs text-white/85">
                Simple Example (₱1,120.00 menu item + 10% SC): ₱1,000.00 Net of VAT + ₱120.00 VAT +
                ₱100.00 SC (10% of Net of VAT) = ₱1,220.00 Total Amount Due.
              </Text>
            </View>

            <View className="space-y-3 pb-4">
              {TERMS.map((item) => (
                <View
                  key={item.term}
                  className="rounded-xl border border-stone-200/90 bg-white p-3.5 sm:p-4"
                >
                  <View className="flex-row items-center gap-2">
                    <CheckCircle2 size={15} color="#810021" />
                    <Text className="text-sm font-bold text-[#1A1617] flex-1">{item.term}</Text>
                  </View>
                  {item.formula && (
                    <View className="mt-1.5 px-2.5 py-1 rounded-lg bg-[#EFECE6] self-start">
                      <Text className="text-[11px] font-bold text-[#810021]">{item.formula}</Text>
                    </View>
                  )}
                  <Text className="mt-2 text-xs sm:text-sm text-[#706864] leading-relaxed">
                    {item.description}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
