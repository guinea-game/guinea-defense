// Farm: a handful of plots, plant a crop, wait, harvest for ingredients that feed the
// Restaurant. No dedicated crop/farm-tile art exists yet (see docs/ASSETS.md) — plots are
// rendered as stylized tiles + a countdown, not literal growing-plant sprites.
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spendableGold } from "../game/engine/world";
import { plantCrop, harvestCrop, plotProgress } from "../game/engine/farm";
import { CROPS } from "../game/config/farm";
import type { CropKind, World } from "../game/types";
import { backgroundLayers } from "../assets/manifest";
import { playSfx } from "../runtime/sound";
import { formatGold } from "../ui/HUD";
import { GameButton } from "../ui/GameButton";
import { NineSlice } from "../ui/NineSlice";
import { Portrait } from "../ui/Portrait";
import { StrokedText } from "../ui/StrokedText";
import { cityPortraits, icons, kit } from "../ui/kit";
import { colors, fonts, shadow } from "../ui/theme";
import { EdgeArrow } from "../ui/EdgeArrow";

const CROP_KINDS = Object.keys(CROPS) as CropKind[];

function PlotCard({ world, index, picking, onPick, bump }: { world: World; index: number; picking: boolean; onPick: (open: boolean) => void; bump: () => void }) {
  const plot = world.save.farm.plots[index];
  const progress = plotProgress(world, index);
  const ready = plot.crop !== null && progress >= 1;
  const gold = spendableGold(world);

  return (
    <View style={styles.plot}>
      <NineSlice slice={kit.panelSmall} scale={0.3} />
      {!plot.crop ? (
        <Pressable style={styles.plotBody} onPress={() => onPick(!picking)}>
          <Text style={styles.plotLabel}>빈 땅</Text>
          <Text style={styles.plotHint}>탭해서 심기</Text>
        </Pressable>
      ) : (
        <View style={styles.plotBody}>
          <Text style={styles.plotLabel}>{CROPS[plot.crop].name}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          {ready ? (
            <GameButton
              variant="green"
              style={styles.plotBtn}
              silent
              onPress={() => {
                if (harvestCrop(world, index)) {
                  playSfx("clear", 0.6);
                  bump();
                }
              }}
            >
              수확
            </GameButton>
          ) : (
            <Text style={styles.plotHint}>자라는 중…</Text>
          )}
        </View>
      )}
      {picking && (
        <View style={styles.picker}>
          {CROP_KINDS.map((k) => {
            const def = CROPS[k];
            const disabled = gold < def.plantCost;
            return (
              <Pressable
                key={k}
                disabled={disabled}
                style={[styles.pickRow, disabled && { opacity: 0.5 }]}
                onPress={() => {
                  if (plantCrop(world, index, k)) {
                    playSfx("click", 0.5);
                    onPick(false);
                    bump();
                  }
                }}
              >
                <Text style={styles.pickText}>
                  {def.name} · {def.plantCost}G
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function FarmScreen({ world, active, onBack }: { world: World; active: boolean; onBack: () => void }) {
  const [, setVersion] = useState(0);
  const [picking, setPicking] = useState<number | null>(null);
  const bump = () => setVersion((v) => v + 1);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!active) return;
    const id = setInterval(bump, 1000);
    return () => clearInterval(id);
  }, [active]);

  return (
    <View style={styles.root}>
      <Image source={backgroundLayers.panorama} resizeMode="cover" style={StyleSheet.absoluteFill} />
      <View style={styles.tint} />
      <EdgeArrow side="right" label="기니도시" onPress={onBack} />
      <View style={[styles.topBar, { top: 10 + insets.top, left: 14 + insets.left, right: 14 + insets.right }]}>
        <View style={styles.goldPill}>
          <Image source={icons.gold} style={styles.goldIcon} />
          <Text style={styles.goldText}>{formatGold(spendableGold(world))}</Text>
        </View>
      </View>
      <StrokedText style={styles.farmTitle} strokeColor="#5a3d16" strokeWidth={2}>
        농장
      </StrokedText>
      <View style={styles.plotGrid}>
        {world.save.farm.plots.map((_, i) => (
          <PlotCard key={i} world={world} index={i} picking={picking === i} onPick={(open) => setPicking(open ? i : null)} bump={bump} />
        ))}
      </View>
      <Portrait source={cityPortraits.plain} frames={4} size={64} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: "#2fa3f7" },
  tint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(40,55,15,0.22)" },
  topBar: { position: "absolute", top: 10, left: 14, right: 14, flexDirection: "row", alignItems: "center", justifyContent: "flex-end" },
  goldPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(40,30,15,0.55)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  goldIcon: { width: 18, height: 18 },
  goldText: { fontFamily: fonts.bold, color: "#ffe27a", fontSize: 14 },
  farmTitle: { fontFamily: fonts.bold, fontSize: 24, color: "#ffd34e", marginTop: 20 },
  plotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 14, justifyContent: "center", padding: 10 },
  plot: { width: 120, height: 110, ...shadow },
  plotBody: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 6 },
  plotLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  plotHint: { fontFamily: fonts.light, fontSize: 11, color: colors.brown },
  plotBtn: { minWidth: 70, minHeight: 28, paddingHorizontal: 10, paddingTop: 2, paddingBottom: 5 },
  progressTrack: { width: 86, height: 8, borderRadius: 4, backgroundColor: "rgba(0,0,0,0.15)", overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#8cc063" },
  picker: { position: "absolute", top: -4, left: "100%", marginLeft: 6, backgroundColor: "rgba(30,25,15,0.92)", borderRadius: 10, paddingVertical: 4, minWidth: 120, zIndex: 10 },
  pickRow: { paddingHorizontal: 10, paddingVertical: 6 },
  pickText: { fontFamily: fonts.bold, fontSize: 12, color: colors.cream },
});
