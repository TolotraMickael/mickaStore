import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui";
import { useTheme } from "@/lib/theme";

type AppModalProps = {
  visible: boolean;
  title: string;
  description?: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  hideCancel?: boolean;
  destructive?: boolean;
  loading?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
};

export function AppModal({
  visible,
  title,
  description,
  children,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  hideCancel = false,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: AppModalProps) {
  const { colors } = useTheme();
  const accent = destructive ? colors.red : colors.rose;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={(event) => event.stopPropagation()}
        >
          <View style={[styles.iconWrap, { backgroundColor: `${accent}1F` }]}>
            <Ionicons
              name={destructive ? "alert-circle" : "help-circle"}
              size={26}
              color={accent}
            />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          {description ? (
            <Text style={[styles.description, { color: colors.muted }]}>{description}</Text>
          ) : null}
          {children ? <ScrollView style={styles.body}>{children}</ScrollView> : null}
          <View style={styles.actions}>
            {!hideCancel ? (
              <View style={styles.actionFlex}>
                <Button label={cancelLabel} variant="outline" onPress={onCancel} disabled={loading} />
              </View>
            ) : null}
            {onConfirm ? (
              <View style={styles.actionFlex}>
                <Button
                  label={confirmLabel}
                  variant={destructive ? "danger" : "primary"}
                  loading={loading}
                  onPress={onConfirm}
                />
              </View>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  description: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  body: {
    maxHeight: 260,
    marginTop: 12,
  },
  actions: {
    width: "100%",
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  actionFlex: {
    flex: 1,
  },
});
