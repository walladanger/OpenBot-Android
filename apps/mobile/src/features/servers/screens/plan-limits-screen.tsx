import { agentProviderName } from "@openbot/contracts/ipc";
import { useLocalSearchParams } from "expo-router";
import { Typography } from "heroui-native";
import { View } from "react-native";
import { PlanLimitMeter } from "@/features/servers/components/plan-limit-meter";
import { LOGO_RATIO, PlanLimitRing } from "@/features/servers/components/plan-limit-ring";
import { PlanLimitSameAccount } from "@/features/servers/components/plan-limit-same-account";
import { ProviderMark } from "@/features/servers/components/provider-mark";
import {
  lowestPlanLimitsFirst,
  planLimitMoney,
  planLimitName,
  planLimitSameAccountText,
  planLimitUnavailableText,
  planLimitWindowKey,
  usePlanLimits,
} from "@/features/servers/model/plan-limits";
import { SettingsContent, SettingsNote, SettingsSection } from "@/features/settings/components/settings-content";
import { useText } from "@/shared/lib/text";

const RING_SIZE = 34;

export function PlanLimitsScreen() {
  const text = useText();
  const { t } = text;
  const { serverId } = useLocalSearchParams<{ serverId: string }>();
  const { rows, notReported, accounts, loading } = usePlanLimits(serverId);
  const lowest = lowestPlanLimitsFirst(rows);
  return (
    <SettingsContent>
      {!loading && lowest.length === 0 ? <SettingsNote>{t("mobile.server.planLimits.empty")}</SettingsNote> : null}
      {lowest.map((row) => (
        <SettingsSection key={`${row.provider}-${row.accountId ?? ""}`}>
          <View className="min-h-14 flex-row items-center gap-3 px-4 py-3">
            <PlanLimitRing row={row} size={RING_SIZE} />
            <View className="min-w-0 flex-1">
              <Typography.Paragraph className="font-semibold" numberOfLines={1}>
                {planLimitName(row, accounts, t)}
              </Typography.Paragraph>
              <PlanLimitSameAccount text={planLimitSameAccountText(row, accounts, t)} />
            </View>
          </View>
          {row.unavailable ? (
            <View className="px-4 py-3">
              <Typography.Paragraph className="text-grouped-secondary">
                {planLimitUnavailableText(row, t)}
              </Typography.Paragraph>
            </View>
          ) : null}
          {row.listedWindows.map((window, index) => (
            <PlanLimitMeter key={planLimitWindowKey(window, index)} window={window} />
          ))}
          {planLimitMoney(row, text).map(({ label, amount }) => (
            <View key={`${label}-${amount}`} className="flex-row items-baseline justify-between gap-3 px-4 py-3">
              <Typography.Paragraph numberOfLines={1} className="shrink">
                {label}
              </Typography.Paragraph>
              <Typography.Paragraph style={{ fontVariant: ["tabular-nums"] }}>{amount}</Typography.Paragraph>
            </View>
          ))}
        </SettingsSection>
      ))}
      {notReported.map((provider) => (
        <SettingsSection key={provider}>
          <View className="min-h-14 flex-row items-center gap-3 px-4 py-3">
            <View style={{ width: RING_SIZE, height: RING_SIZE }} className="items-center justify-center">
              <ProviderMark provider={provider} size={Math.round(RING_SIZE * LOGO_RATIO)} />
            </View>
            <Typography.Paragraph className="min-w-0 flex-1 font-semibold" numberOfLines={1}>
              {agentProviderName(provider)}
            </Typography.Paragraph>
            <Typography.Paragraph className="shrink-0 text-grouped-secondary">
              {t("mobile.server.planLimits.notReported")}
            </Typography.Paragraph>
          </View>
        </SettingsSection>
      ))}
    </SettingsContent>
  );
}
