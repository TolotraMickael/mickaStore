import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, type Palette } from "@/lib/theme";

export function useStyles() {
  const { colors } = useTheme();
  return { colors };
}

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "outline" | "ghost" | "danger";
  size?: "md" | "sm";
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  disabled,
  loading,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const isPrimary = variant === "primary";
  const isDanger = variant === "danger";
  const background = isPrimary
    ? colors.rose
    : isDanger
      ? colors.red
      : "transparent";
  const borderColor = isPrimary || isDanger ? background : colors.border;
  const textColor = isPrimary || isDanger ? colors.onRose : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        size === "sm" && styles.buttonSm,
        {
          backgroundColor: background,
          borderColor,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : icon ? (
        <Ionicons name={icon} size={size === "sm" ? 15 : 17} color={textColor} />
      ) : null}
      <Text
        style={[
          styles.buttonLabel,
          size === "sm" && styles.buttonLabelSm,
          { color: textColor },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  secureTextEntry?: boolean;
  autoComplete?: "email" | "password" | "name" | "tel" | "off";
  error?: string | null;
  style?: StyleProp<ViewStyle>;
  multiline?: boolean;
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize = "sentences",
  secureTextEntry,
  autoComplete,
  error,
  style,
  multiline,
}: FieldProps) {
  const { colors } = useTheme();
  return (
    <View style={style}>
      <Text style={[styles.fieldLabel, { color: colors.text }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        secureTextEntry={secureTextEntry}
        autoComplete={autoComplete}
        multiline={multiline}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surfaceAlt,
            borderColor: error ? colors.red : colors.border,
            minHeight: multiline ? 88 : undefined,
          },
        ]}
      />
      {error ? (
        <Text style={[styles.fieldError, { color: colors.red }]}>{error}</Text>
      ) : null}
    </View>
  );
}

type Tone = "default" | "success" | "warning" | "danger" | "muted";

export function Badge({
  label,
  tone = "default",
  style,
}: {
  label: string;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const toneColor: Record<Tone, string> = {
    default: colors.blue,
    success: colors.green,
    warning: colors.yellow,
    danger: colors.red,
    muted: colors.muted,
  };
  const color = toneColor[tone];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: `${color}22`, borderColor: `${color}55` },
        style,
      ]}
    >
      <Text style={[styles.badgeLabel, { color }]}>{label}</Text>
    </View>
  );
}

export function SectionTitle({
  title,
  action,
  style,
}: {
  title: string;
  action?: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.sectionTitle, { color: colors.text }, style]}>
        {title}
      </Text>
      {action}
    </View>
  );
}

export function EmptyState({
  icon = "cube-outline",
  title,
  message,
  action,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={34} color={colors.muted} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      {message ? (
        <Text style={[styles.emptyMessage, { color: colors.muted }]}>
          {message}
        </Text>
      ) : null}
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

export function Loader({ label }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.loader}>
      <ActivityIndicator color={colors.rose} />
      {label ? (
        <Text style={[styles.loaderLabel, { color: colors.muted }]}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

export function Row({
  label,
  value,
  strong,
  color,
}: {
  label: string;
  value: string;
  strong?: boolean;
  color?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors.muted }]}>{label}</Text>
      <Text
        style={[
          styles.rowValue,
          strong && styles.rowValueStrong,
          { color: color ?? colors.text },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

export function InfoBanner({
  tone = "info",
  text,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  text: string;
}) {
  const { colors } = useTheme();
  const map = {
    info: colors.blue,
    success: colors.green,
    warning: colors.yellow,
    danger: colors.red,
  } as const;
  const color = map[tone];
  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: `${color}18`, borderColor: `${color}44` },
      ]}
    >
      <Ionicons
        name={
          tone === "success"
            ? "checkmark-circle"
            : tone === "danger"
              ? "alert-circle"
              : tone === "warning"
                ? "time"
                : "information-circle"
        }
        size={16}
        color={color}
      />
      <Text style={[styles.bannerText, { color }]}>{text}</Text>
    </View>
  );
}

export function paletteText(colors: Palette, muted = false): TextStyle {
  return { color: muted ? colors.muted : colors.text };
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  buttonSm: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  buttonLabelSm: {
    fontSize: 13,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  fieldLabel: {
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  fieldError: {
    marginTop: 4,
    fontSize: 12,
  },
  badge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 36,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: "700",
  },
  emptyMessage: {
    marginTop: 4,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 19,
  },
  emptyAction: {
    marginTop: 16,
  },
  loader: {
    alignItems: "center",
    paddingVertical: 28,
    gap: 8,
  },
  loaderLabel: {
    fontSize: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  rowLabel: {
    fontSize: 13,
  },
  rowValue: {
    flexShrink: 1,
    textAlign: "right",
    fontSize: 13,
  },
  rowValueStrong: {
    fontSize: 16,
    fontWeight: "800",
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  bannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});
