// Settings gear button + popup, shared by the title and battle screens.
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { isMusicEnabled, playSfx, setMusicEnabled } from "../runtime/sound";
import { GameButton } from "./GameButton";
import { NineSlice } from "./NineSlice";
import { icons, kit } from "./kit";
import { colors, fonts, shadow, shadowSm } from "./theme";

export function SettingsButton({ onPress, style }: { onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="설정"
      style={[styles.gearBtn, style]}
      onPress={() => {
        playSfx("click", 0.4);
        onPress();
      }}
    >
      <NineSlice slice={kit.buttonCream} scale={0.35} />
      <Image source={icons.settings} style={styles.gearIcon} />
    </Pressable>
  );
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [music, setMusic] = useState(isMusicEnabled);
  return (
    <View style={styles.veil}>
      <View style={styles.panel}>
        <NineSlice slice={kit.panelLarge} scale={0.4} />
        <Text style={styles.title}>설정</Text>
        <View style={styles.row}>
          <Text style={styles.label}>음악</Text>
          <GameButton
            variant={music ? "green" : "gray"}
            style={styles.toggle}
            onPress={() => {
              setMusicEnabled(!music);
              setMusic(!music);
            }}
          >
            {music ? "켜짐" : "꺼짐"}
          </GameButton>
        </View>
        <GameButton style={styles.close} onPress={onClose}>
          닫기
        </GameButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gearBtn: { width: 42, height: 36, alignItems: "center", justifyContent: "center", paddingBottom: 3, ...shadowSm },
  gearIcon: { width: 22, height: 22, resizeMode: "contain" },
  veil: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 20 },
  panel: { width: 280, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 22, gap: 14, ...shadow },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  toggle: { minWidth: 88, minHeight: 36 },
  close: { alignSelf: "center", minWidth: 120, minHeight: 36 },
});
