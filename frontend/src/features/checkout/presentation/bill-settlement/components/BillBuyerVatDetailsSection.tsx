import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react-native';
import { styles } from '../BillSettlementModal.styles';

interface BillBuyerVatDetailsSectionProps {
  visible: boolean;
  buyerName: string;
  setBuyerName: (val: string) => void;
  buyerAddress: string;
  setBuyerAddress: (val: string) => void;
  buyerTin: string;
  setBuyerTin: (val: string) => void;
  buyerBusinessStyle: string;
  setBuyerBusinessStyle: (val: string) => void;
}

/**
 * Collapsible Buyer / VAT Details input block (RMO 24-2023 Sec. IV.5.d).
 * Defaults to walk-in CASH CUSTOMER when left blank.
 */
export const BillBuyerVatDetailsSection: React.FC<BillBuyerVatDetailsSectionProps> = ({
  visible,
  buyerName,
  setBuyerName,
  buyerAddress,
  setBuyerAddress,
  buyerTin,
  setBuyerTin,
  buyerBusinessStyle,
  setBuyerBusinessStyle,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!visible) return null;

  const hasValues = Boolean(
    buyerName.trim() || buyerAddress.trim() || buyerTin.trim() || buyerBusinessStyle.trim()
  );

  return (
    <View style={styles.discountContainer}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        className="flex-row items-center justify-between py-1"
      >
        <View className="flex-row items-center gap-2">
          <FileText size={16} color="#810021" />
          <Text style={styles.discountTitle}>
            Buyer / VAT Details {hasValues ? '(Set)' : '(Optional)'}
          </Text>
        </View>
        {expanded ? (
          <ChevronUp size={18} color="#706864" />
        ) : (
          <ChevronDown size={18} color="#706864" />
        )}
      </Pressable>

      {expanded && (
        <View className="mt-2 gap-2">
          <View className="flex-col sm:flex-row gap-2">
            <View className="flex-1">
              <Text className="text-[11px] font-bold text-gray-600 mb-1">
                Buyer / Registered Name
              </Text>
              <TextInput
                value={buyerName}
                onChangeText={setBuyerName}
                placeholder="CASH CUSTOMER"
                placeholderTextColor="#9ca3af"
                style={styles.seniorInput}
              />
            </View>
            <View className="flex-1">
              <Text className="text-[11px] font-bold text-gray-600 mb-1">Buyer TIN</Text>
              <TextInput
                value={buyerTin}
                onChangeText={setBuyerTin}
                placeholder="000-000-000-000"
                placeholderTextColor="#9ca3af"
                style={styles.seniorInput}
              />
            </View>
          </View>
          <View className="flex-col sm:flex-row gap-2">
            <View className="flex-1">
              <Text className="text-[11px] font-bold text-gray-600 mb-1">Business Style</Text>
              <TextInput
                value={buyerBusinessStyle}
                onChangeText={setBuyerBusinessStyle}
                placeholder="e.g. Hospitality / N/A"
                placeholderTextColor="#9ca3af"
                style={styles.seniorInput}
              />
            </View>
            <View className="flex-1">
              <Text className="text-[11px] font-bold text-gray-600 mb-1">Address</Text>
              <TextInput
                value={buyerAddress}
                onChangeText={setBuyerAddress}
                placeholder="City / N/A"
                placeholderTextColor="#9ca3af"
                style={styles.seniorInput}
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );
};
