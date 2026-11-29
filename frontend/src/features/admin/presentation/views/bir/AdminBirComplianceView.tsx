import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, TextInput } from 'react-native';
import { ShieldCheck, Save } from 'lucide-react-native';
import type {
  BirComplianceSettings,
  BirTerminalCounters,
  HashChainVerificationResult,
} from '@monks/shared';
import { PosActionButton, useVenueStore } from '@/features/shared';
import { toast } from '@/features/shared/toast/useToastStore';
import { useAuthStore } from '@/features/auth';
import {
  birComplianceApi,
  type ActivityLogRow,
  type BirSalesBookRow,
  type EJournalRow,
  type TransmissionLogRow,
  type TransmissionQueueRow,
} from '../../../data/api/birCompliance.api';
import {
  ActivityLogSubView,
  BirSalesBookSubView,
  EJournalSubView,
  IntegrityVerifierSubView,
} from './BirComplianceSubViews';
import { BirTransmissionSubView } from './BirTransmissionSubView';

type BirTab = 'ejournal' | 'activity' | 'integrity' | 'salesbook' | 'transmission' | 'profile';

export const AdminBirComplianceView: React.FC = () => {
  const { currentUser } = useAuthStore();
  const fetchVenueSettings = useVenueStore((s) => s.fetchVenueSettings);
  const [activeTab, setActiveTab] = useState<BirTab>('ejournal');

  const [eJournal, setEJournal] = useState<EJournalRow[]>([]);
  const [ejSearch, setEjSearch] = useState('');
  const [ejType, setEjType] = useState('ALL');

  const [activityLogs, setActivityLogs] = useState<ActivityLogRow[]>([]);
  const [actCategory, setActCategory] = useState('ALL');

  const [counters, setCounters] = useState<BirTerminalCounters | null>(null);
  const [verification, setVerification] = useState<HashChainVerificationResult | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const [salesBook, setSalesBook] = useState<BirSalesBookRow[]>([]);
  const [txQueue, setTxQueue] = useState<TransmissionQueueRow[]>([]);
  const [txLogs, setTxLogs] = useState<TransmissionLogRow[]>([]);
  const [isPushing, setIsPushing] = useState(false);
  const [profile, setProfile] = useState<BirComplianceSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [ej, logs, cnt, sb, prof, q, qLogs] = await Promise.all([
        birComplianceApi.fetchEJournalEntries({ search: ejSearch, entryType: ejType }),
        birComplianceApi.fetchActivityLogs({ category: actCategory }),
        birComplianceApi.getTerminalCounters(),
        birComplianceApi.fetchBirSalesBook(),
        birComplianceApi.getBirSettings(),
        birComplianceApi.fetchTransmissionQueue(),
        birComplianceApi.fetchTransmissionLogs(),
      ]);
      setEJournal(ej);
      setActivityLogs(logs);
      setCounters(cnt);
      setSalesBook(sb);
      setTxQueue(q);
      setTxLogs(qLogs);
      if (prof) setProfile(prof);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load BIR compliance data');
    }
  }, [ejSearch, ejType, actCategory]);

  const handlePushAll = async () => {
    setIsPushing(true);
    try {
      if (!profile?.eis_endpoint_url || profile.eis_demo_mode) {
        const count = await birComplianceApi.dispatchSandboxPush();
        toast.success(`TWG Sandbox accepted ${count} pending transmission(s).`);
      } else {
        const pending = txQueue.filter((q) => q.status !== 'SENT');
        for (const item of pending) {
          await birComplianceApi.pushToConfiguredEndpoint(item, profile);
        }
        toast.success(`Dispatched ${pending.length} item(s) to EIS endpoint.`);
      }
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Push failed');
    } finally {
      setIsPushing(false);
    }
  };

  const handlePushSingle = async (item: TransmissionQueueRow) => {
    if (!profile) return;
    setIsPushing(true);
    try {
      await birComplianceApi.pushToConfiguredEndpoint(item, profile);
      toast.success(`Dispatched ${item.document_number}`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Push failed');
    } finally {
      setIsPushing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRunVerify = async () => {
    setIsVerifying(true);
    try {
      const res = await birComplianceApi.verifyHashChain();
      setVerification(res);
      if (res.valid) {
        toast.success(`All ${res.checked_count} fiscal records verified intact.`);
      } else {
        toast.error(`Hash-chain break detected in ${res.broken_tables.join(', ')}`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    setIsSaving(true);
    try {
      const updated = await birComplianceApi.updateBirSettings(
        profile,
        currentUser?.id,
        currentUser?.displayName
      );
      setProfile(updated);
      await fetchVenueSettings();
      toast.success('BIR Accreditation Profile saved & audit-logged.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save BIR profile');
    } finally {
      setIsSaving(false);
    }
  };

  const tabs: Array<{ id: BirTab; label: string }> = [
    { id: 'ejournal', label: 'E-Journal' },
    { id: 'activity', label: 'Activity Log' },
    { id: 'integrity', label: 'Integrity & Seal' },
    { id: 'salesbook', label: 'BIR Sales Book' },
    { id: 'transmission', label: 'Transmission & eSales' },
    { id: 'profile', label: 'BIR Profile' },
  ];

  return (
    <ScrollView className="flex-1 bg-[#EFECE6]" contentContainerStyle={{ padding: 16 }}>
      <View className="max-w-5xl w-full mx-auto space-y-4">
        <View className="flex-row items-center justify-between flex-wrap gap-2">
          <View className="flex-row items-center gap-2">
            <ShieldCheck size={22} color="#810021" />
            <Text className="text-xl font-black text-[#1A1617]">
              BIR RMO 24-2023 Compliance &amp; Audit
            </Text>
          </View>
          <View className="px-3 py-1 rounded-full bg-white border border-stone-300">
            <Text className="text-xs font-bold text-[#810021]">
              {profile?.bir_accreditation_mode ? 'BIR MODE: ACTIVE' : 'PRE-BIR STAGING'}
            </Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {tabs.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl border justify-center ${
                  activeTab === t.id ? 'bg-[#810021] border-[#810021]' : 'bg-white border-stone-300'
                }`}
              >
                <Text
                  className={`text-sm font-bold ${activeTab === t.id ? 'text-white' : 'text-[#1A1617]'}`}
                >
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {activeTab === 'ejournal' && (
          <EJournalSubView
            entries={eJournal}
            search={ejSearch}
            onSearchChange={setEjSearch}
            entryType={ejType}
            onEntryTypeChange={setEjType}
          />
        )}

        {activeTab === 'activity' && (
          <ActivityLogSubView
            logs={activityLogs}
            category={actCategory}
            onCategoryChange={setActCategory}
          />
        )}

        {activeTab === 'integrity' && (
          <IntegrityVerifierSubView
            counters={counters}
            verification={verification}
            isVerifying={isVerifying}
            onRunVerify={handleRunVerify}
          />
        )}

        {activeTab === 'salesbook' && <BirSalesBookSubView rows={salesBook} />}

        {activeTab === 'transmission' && (
          <BirTransmissionSubView
            queue={txQueue}
            logs={txLogs}
            salesBook={salesBook}
            profile={profile}
            isPushing={isPushing}
            onPushAll={handlePushAll}
            onPushSingle={handlePushSingle}
          />
        )}

        {activeTab === 'profile' && profile && (
          <View className="bg-white rounded-2xl border border-stone-200 p-4 space-y-4">
            <View className="flex-row items-center justify-between border-b border-stone-200 pb-3">
              <View className="flex-1 pr-3">
                <Text className="text-base font-extrabold text-[#1A1617]">
                  BIR Accreditation Mode
                </Text>
                <Text className="text-xs text-[#706864]">
                  Activates Sales Invoice (SI-xxxxxx-00), 12% VAT extraction, and locks fiscal
                  counters.
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  setProfile({
                    ...profile,
                    bir_accreditation_mode: !profile.bir_accreditation_mode,
                  })
                }
                className={`px-4 py-2.5 rounded-xl ${
                  profile.bir_accreditation_mode ? 'bg-[#810021]' : 'bg-stone-200'
                }`}
              >
                <Text
                  className={`text-xs font-black ${
                    profile.bir_accreditation_mode ? 'text-white' : 'text-[#1A1617]'
                  }`}
                >
                  {profile.bir_accreditation_mode ? 'ACTIVE' : 'OFF (PRE-BIR)'}
                </Text>
              </Pressable>
            </View>

            <View className="flex-row flex-wrap gap-3">
              {(
                [
                  ['registered_name', 'Registered Taxpayer Name'],
                  ['business_style', 'Business Name / Style'],
                  ['business_address', 'Business Address'],
                  ['tin', 'Taxpayer TIN (9-digit)'],
                  ['branch_code', 'Branch Code (5-digit)'],
                  ['min_number', 'Machine Identification Number (MIN)'],
                  ['machine_serial_no', 'Machine Serial Number'],
                  ['ptu_no', 'Permit to Use (PTU) Number'],
                  ['accreditation_no', 'Accreditation Number'],
                  ['supplier_name', 'Accredited Supplier Name'],
                  ['supplier_tin', 'Supplier TIN'],
                ] as const
              ).map(([field, label]) => (
                <View key={field} className="w-full sm:w-[48%]">
                  <Text className="text-xs font-bold text-[#706864] mb-1">{label}</Text>
                  <TextInput
                    value={String(profile[field] || '')}
                    onChangeText={(val) => setProfile({ ...profile, [field]: val })}
                    className="min-h-[44px] bg-[#F7F5F2] border border-stone-300 rounded-xl px-3 text-[16px] text-[#1A1617]"
                  />
                </View>
              ))}
            </View>

            <PosActionButton
              label="Save BIR Profile"
              loadingLabel="Saving…"
              icon={Save}
              loading={isSaving}
              onPress={handleSaveProfile}
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
};
