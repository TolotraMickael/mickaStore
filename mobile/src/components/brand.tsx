import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";
import { gradients, palette } from "@/lib/theme";

export const BRAND_GRADIENT = gradients.brand;

/** Marque MickaStore : même dégradé + éclair sur l'accueil, le login et le pied de page. */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <LinearGradient
      colors={BRAND_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.mark,
        { width: size, height: size, borderRadius: Math.round(size * 0.31) },
      ]}
    >
      <Ionicons name="flash" size={Math.round(size * 0.56)} color={palette.brand.onSolid} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: "center",
    justifyContent: "center",
  },
});
