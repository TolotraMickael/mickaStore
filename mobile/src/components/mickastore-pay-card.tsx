import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, {
  Defs,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { Eye, EyeOff } from "lucide-react-native";
import { formatAr } from "@/lib/format";
import { palette } from "@/lib/theme";

interface MickaStorePayCardProps {
  balance?: number;
  holderName?: string;
  cardId?: string;
  vipBadge?: string;
}

export function MickaStorePayCard({
  balance = 0,
  holderName = "Utilisateur MickaStore",
  cardId = "MS-0000-2026",
  vipBadge = "VIP • CASHBACK 2%",
}: MickaStorePayCardProps) {
  const [hideBalance, setHideBalance] = useState(false);
  const w = palette.wallet;

  return (
    <View style={styles.card}>
      {/* Fond holographique SVG (halos + reflet métallique), identique au web */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="msBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={w.cardFrom} />
              <Stop offset="55%" stopColor={w.cardVia} />
              <Stop offset="100%" stopColor={w.cardTo} />
            </LinearGradient>

            <RadialGradient id="msWarmGlow" cx="88%" cy="5%" r="52%">
              <Stop offset="0%" stopColor={w.glowSunset} stopOpacity="0.82" />
              <Stop offset="45%" stopColor={w.glowCoral} stopOpacity="0.62" />
              <Stop offset="100%" stopColor={w.glowCoral} stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id="msCrimsonGlow" cx="5%" cy="100%" r="50%">
              <Stop offset="0%" stopColor={w.glowRose} stopOpacity="0.65" />
              <Stop offset="55%" stopColor={w.glowRoseDeep} stopOpacity="0.32" />
              <Stop offset="100%" stopColor={w.glowRoseDeep} stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id="msIndigoGlow" cx="90%" cy="22%" r="48%">
              <Stop offset="0%" stopColor={w.glowIndigo} stopOpacity="0.85" />
              <Stop offset="55%" stopColor={w.glowIndigoDeep} stopOpacity="0.45" />
              <Stop offset="100%" stopColor={w.glowIndigoDeep} stopOpacity="0" />
            </RadialGradient>

            <LinearGradient id="msSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={w.text} stopOpacity="0.06" />
              <Stop offset="48%" stopColor={w.text} stopOpacity="0.01" />
              <Stop offset="100%" stopColor={w.text} stopOpacity="0.05" />
            </LinearGradient>
          </Defs>

          <Rect width="100%" height="100%" fill="url(#msBaseGrad)" />
          <Rect width="100%" height="100%" fill="url(#msWarmGlow)" />
          <Rect width="100%" height="100%" fill="url(#msCrimsonGlow)" />
          <Rect width="100%" height="100%" fill="url(#msIndigoGlow)" />
          <Rect width="100%" height="100%" fill="url(#msSheen)" />
        </Svg>
      </View>

      <View style={styles.content}>
        {/* Ligne 1 : MICKASTORE PAY + NFC */}
        <View style={styles.topRow}>
          <Text style={styles.brandTitle}>MICKASTORE PAY</Text>
          <Svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke={w.text}
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.85}
          >
            <Path d="M8.5 14.5a3.5 3.5 0 0 0 0-5" />
            <Path d="M11.5 16.5a6.5 6.5 0 0 0 0-9" />
            <Path d="M14.5 18.5a9.5 9.5 0 0 0 0-13" />
            <Path d="M17.5 20.5a12.5 12.5 0 0 0 0-17" />
          </Svg>
        </View>

        {/* Ligne 2 : Solde + œil + puce EMV dorée */}
        <View style={styles.middleRow}>
          <View style={styles.balanceBlock}>
            <Text style={styles.balanceLabel}>Solde disponible</Text>
            <View style={styles.balanceValueRow}>
              <Text style={styles.balanceValue} numberOfLines={1}>
                {hideBalance ? "• • • • • • Ar" : formatAr(balance)}
              </Text>
              <TouchableOpacity
                onPress={() => setHideBalance((value) => !value)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.eyeBtn}
                activeOpacity={0.7}
              >
                {hideBalance ? (
                  <EyeOff size={17} color={w.text} opacity={0.8} />
                ) : (
                  <Eye size={17} color={w.text} opacity={0.8} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.chipContainer}>
            <Svg width={46} height={34} viewBox="0 0 48 36">
              <Defs>
                <LinearGradient id="msChipGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor={w.chipLight} />
                  <Stop offset="50%" stopColor={w.chipMid} />
                  <Stop offset="100%" stopColor={w.chipDark} />
                </LinearGradient>
              </Defs>
              <Rect width="48" height="36" rx="6" fill="url(#msChipGold)" />
              <Rect
                x="15"
                y="9"
                width="18"
                height="18"
                rx="3"
                fill="none"
                stroke={w.chipStroke}
                strokeWidth={1.2}
                opacity={0.65}
              />
              <Line x1="0" y1="12" x2="15" y2="12" stroke={w.chipStroke} strokeWidth={1.2} opacity={0.65} />
              <Line x1="0" y1="24" x2="15" y2="24" stroke={w.chipStroke} strokeWidth={1.2} opacity={0.65} />
              <Line x1="33" y1="12" x2="48" y2="12" stroke={w.chipStroke} strokeWidth={1.2} opacity={0.65} />
              <Line x1="33" y1="24" x2="48" y2="24" stroke={w.chipStroke} strokeWidth={1.2} opacity={0.65} />
              <Line x1="24" y1="0" x2="24" y2="9" stroke={w.chipStroke} strokeWidth={1.2} opacity={0.65} />
              <Line x1="24" y1="27" x2="24" y2="36" stroke={w.chipStroke} strokeWidth={1.2} opacity={0.65} />
            </Svg>
          </View>
        </View>

        {/* Ligne 3 : Titulaire + ID + badge VIP */}
        <View style={styles.bottomRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.holderName} numberOfLines={1}>
              {holderName.toUpperCase()}
            </Text>
            <Text style={styles.cardId}>{cardId}</Text>
          </View>
          <View style={styles.vipBadge}>
            <Text style={styles.vipText}>{vipBadge}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const alpha = (hex: string, suffix: string) => `${hex}${suffix}`;

const styles = StyleSheet.create({
  card: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: alpha(palette.wallet.text, "1F"),
    backgroundColor: palette.wallet.cardVia,
    shadowColor: palette.overlay.strong,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 6,
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: "space-between",
    gap: 20,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandTitle: {
    color: palette.wallet.text,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
  middleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  balanceBlock: { flex: 1 },
  balanceLabel: {
    color: alpha(palette.wallet.textMuted, "CC"),
    fontSize: 12,
    fontWeight: "500",
  },
  balanceValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  balanceValue: {
    color: palette.wallet.text,
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  eyeBtn: { padding: 4, borderRadius: 999 },
  chipContainer: {
    borderRadius: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: alpha(palette.wallet.chipLight, "66"),
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
    paddingTop: 2,
  },
  holderName: {
    color: palette.wallet.text,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  cardId: {
    color: alpha(palette.wallet.textMuted, "B8"),
    fontSize: 11,
    fontFamily: "monospace",
    marginTop: 2,
  },
  vipBadge: {
    backgroundColor: alpha(palette.wallet.vipBg, "E0"),
    borderWidth: 1,
    borderColor: alpha(palette.wallet.vipBorder, "D9"),
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  vipText: {
    color: palette.wallet.vipText,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});
