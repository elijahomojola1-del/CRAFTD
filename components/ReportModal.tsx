import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../hooks/useTheme";
import { apiRequest } from "../utils/api";
import { Button } from "./Page";
import Press from "./Press";
import Sheet from "./Sheet";
import { Text, TextInput } from "./Type";

const REASONS = [
  { value: "scam", label: "Scam or fraud" },
  { value: "abuse", label: "Abuse or harassment" },
  { value: "fake", label: "Fake profile or listing" },
  { value: "no_show", label: "Did not show up" },
  { value: "other", label: "Something else" },
];

interface ReportModalProps {
  visible: boolean;
  userId: number;
  userName: string;
  onClose: () => void;
}

export default function ReportModal({ visible, userId, userName, onClose }: ReportModalProps) {
  const { colors } = useTheme();
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const close = () => {
    setReason(null);
    setDetails("");
    setError("");
    setSent(false);
    onClose();
  };

  const submit = async () => {
    if (!reason) {
      setError("Choose what went wrong.");
      return;
    }
    setError("");
    setBusy(true);
    const result = await apiRequest("/app/reports/", {
      method: "POST",
      body: { reported_user: userId, reason, details: details.trim() },
      fallbackError: "Could not send your report. Please try again.",
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <Sheet visible={visible} onClose={close} title="Report sent" sub={`Thank you. We will look into it. You can also block ${userName}, so they can't book or message you.`}>
        <Button label="Done" onPress={close} style={{ marginTop: 22 }} />
      </Sheet>
    );
  }

  return (
    <Sheet visible={visible} onClose={close} title={`Report ${userName}`} sub="What went wrong? They won't see this.">
      <View style={styles.reasons} accessibilityRole="radiogroup">
        {REASONS.map((item, i) => {
          const selected = reason === item.value;
          return (
            <Press
              key={item.value}
              depth={0.985}
              accessibilityRole="radio"
              accessibilityLabel={item.label}
              accessibilityState={{ selected, checked: selected }}
              style={[styles.reason, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
              onPress={() => setReason(item.value)}
            >
              <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={24} color={selected ? colors.primary : colors.textMuted} />
              <Text style={[styles.reasonText, { color: colors.text }]}>{item.label}</Text>
            </Press>
          );
        })}
      </View>

      <TextInput
        style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
        placeholder="Tell us what happened, if you like"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Details, optional"
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={1000}
      />

      {error ? <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">{error}</Text> : null}
      <Button label="Send report" busy={busy} onPress={submit} />
      <Button kind="plain" label="Cancel" disabled={busy} onPress={close} style={{ marginTop: 6 }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  reasons: { marginTop: 14, marginBottom: 14 },
  reason: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 13 },
  reasonText: { flex: 1, fontSize: 18, fontWeight: "700", letterSpacing: -0.2 },
  input: { minHeight: 88, borderRadius: 14, borderWidth: 1.5, padding: 15, fontSize: 17, lineHeight: 23, textAlignVertical: "top", marginBottom: 14 },
  error: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
});
