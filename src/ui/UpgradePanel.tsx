// Bottom sheet with the four independent growth tracks:
// 소환(유닛) · 성벽(재질 강화/진화) · 층(층 확장) · 시설(성문/망루/포탑/대포).
// Reads the world's save directly; every button routes through `act` → economy.ts.
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as eco from "../game/engine/economy";
import { KNIGHT, RANGED } from "../game/config/units";
import { FACILITIES, LEVELS_PER_TIER, TIER_MAX_FLOORS, TIER_NAMES, maxKnights } from "../game/config/wall";
import { maxFloors } from "../game/wall/wallModel";
import { spendableGold } from "../game/engine/world";
import type { FacilityKind, SlotUnitKind, World, WallTier } from "../game/types";
import { GameButton } from "./GameButton";
import { NineSlice } from "./NineSlice";
import { Portrait } from "./Portrait";
import { formatGold } from "./HUD";
import { kit, portraits } from "./kit";
import { colors, fonts } from "./theme";

export type PanelTab = "units" | "wall" | "floors" | "facilities";
const TABS: { id: PanelTab; label: string }[] = [
  { id: "units", label: "유닛 소환" },
  { id: "wall", label: "성벽 강화" },
  { id: "floors", label: "층 확장" },
  { id: "facilities", label: "방어시설" },
];

type Props = {
  world: World;
  tab: PanelTab;
  onTab: (t: PanelTab) => void;
  selectedSlot: string | null;
  onSelectSlot: (id: string | null) => void;
  moving: string | null;
  onMove: (id: string | null) => void;
  act: (fn: (w: World) => boolean, sound?: "levelup" | "toggle") => void;
  onClose: () => void;
};

function CostButton({ cost, gold, label, onPress, variant = "green", nullLabel = "MAX" }: { cost: number | null; gold: number; label: string; onPress: () => void; variant?: "green" | "cream"; nullLabel?: string }) {
  const disabled = cost === null || gold < cost;
  return (
    <GameButton variant={cost === null ? "gray" : variant} disabled={disabled} onPress={onPress} style={styles.costBtn} silent>
      <Text style={[styles.costLabel, variant === "cream" && { color: colors.ink }]}>{label}</Text>
      <Text style={[styles.costValue, variant === "cream" && { color: colors.brown }]}>{cost === null ? nullLabel : `${formatGold(cost)}G`}</Text>
    </GameButton>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return (
    <View style={[styles.card, style]}>
      <NineSlice slice={kit.panel} scale={0.3} />
      {children}
    </View>
  );
}

function slotLabel(id: string) {
  if (id === "tower") return "망루";
  const [f, i] = id.slice(1).split("-").map(Number);
  return `${f + 1}층 ${i === 0 ? "왼쪽" : "오른쪽"}`;
}

function UnitsTab({ world, selectedSlot, onSelectSlot, moving, onMove, act }: Props) {
  const save = world.save;
  const gold = spendableGold(world);
  const slot = selectedSlot ? world.layout.slots.find((s) => s.id === selectedSlot) : null;
  const assigned = selectedSlot ? save.slots[selectedSlot] : undefined;
  const kinds: SlotUnitKind[] = ["archer", "cannoneer", "mage"];
  const knightMax = maxKnights(save.wall.facilities.gate);
  // Summon target: the tapped empty slot, or else the first empty one — so summoning
  // never depends on hitting the small + marker.
  const target = slot ? (assigned ? null : slot) : world.layout.slots.find((s) => !save.slots[s.id]) ?? null;
  const usedCount = world.layout.slots.filter((s) => save.slots[s.id]).length;

  return (
    <View style={styles.tabBody}>
      <Card style={{ flex: 1.4 }}>
        {slot && assigned ? (
          <View style={styles.rowWrap}>
            <Portrait source={portraits[assigned.kind]} frames={4} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {RANGED[assigned.kind].name} Lv.{assigned.level}
              </Text>
              <Text style={styles.desc}>{slotLabel(slot.id)} · {RANGED[assigned.kind].desc}</Text>
              <View style={styles.btnRow}>
                <CostButton cost={eco.slotUpgradeCost(save, slot.id)} gold={gold} label="레벨업" onPress={() => act((w) => eco.upgradeSlot(w, slot.id), "levelup")} />
                <GameButton variant={moving ? "green" : "cream"} style={styles.costBtn} onPress={() => onMove(moving ? null : slot.id)}>
                  {moving ? "옮길 자리 탭" : "자리 이동"}
                </GameButton>
              </View>
            </View>
          </View>
        ) : (
          <View>
            <Text style={styles.title}>
              {target ? `${slotLabel(target.id)}에 소환` : "빈 자리가 없어요"}
              <Text style={styles.titleLv}>  {usedCount}/{world.layout.slots.length} 자리</Text>
            </Text>
            <Text style={styles.desc}>
              {!target ? "층을 확장하거나 망루를 지으면 자리가 늘어나요." : slot ? "다른 자리를 원하면 성벽의 + 를 탭하세요." : "성벽의 + 를 탭해 자리를 직접 고를 수도 있어요."}
            </Text>
            <View style={styles.btnRow}>
              {kinds.map((k) => {
                const cost = eco.summonCost(save, k);
                const disabled = !target || gold < cost;
                return (
                  <Pressable key={k} disabled={disabled} onPress={() => target && act((w) => eco.summonToSlot(w, target.id, k), "levelup")} style={({ pressed }) => [styles.unitPick, disabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.96 }] }]}>
                    <NineSlice slice={kit.panelSmall} scale={0.25} />
                    <Portrait source={portraits[k]} frames={4} size={40} />
                    <View>
                      <Text style={styles.unitName}>{RANGED[k].name}</Text>
                      <Text style={styles.unitCost}>{formatGold(cost)}G</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
        {slot && (
          <Pressable onPress={() => onSelectSlot(null)} style={styles.deselect}>
            <Text style={styles.deselectText}>✕</Text>
          </Pressable>
        )}
      </Card>
      <Card style={{ flex: 1 }}>
        <View style={styles.rowWrap}>
          <Portrait source={portraits.knight} frames={4} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {KNIGHT.name} {save.knights.count}/{knightMax} · Lv.{save.knights.level}
            </Text>
            <Text style={styles.desc}>{knightMax === 0 ? "성문을 지어야 출격할 수 있어요" : KNIGHT.desc}</Text>
          </View>
        </View>
        <View style={styles.btnRow}>
          <CostButton cost={eco.knightCost(save)} gold={gold} label="출격" nullLabel={knightMax === 0 ? "성문 필요" : "MAX"} onPress={() => act(eco.buyKnight, "levelup")} />
          <CostButton cost={eco.knightUpgradeCost(save)} gold={gold} label="훈련" variant="cream" nullLabel={save.knights.count === 0 ? "기사 없음" : "MAX"} onPress={() => act(eco.upgradeKnights, "levelup")} />
        </View>
      </Card>
    </View>
  );
}

function TierDots({ tier, level }: { tier: WallTier; level: number }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: LEVELS_PER_TIER }, (_, i) => (
        <View key={i} style={[styles.dot, i <= level && { backgroundColor: tier === 3 ? "#f0c65a" : colors.lime }]} />
      ))}
    </View>
  );
}

function WallTab({ world, act }: Props) {
  const save = world.save;
  const { tier, level } = save.wall;
  const evolve = eco.willEvolve(save);
  const nextTier = Math.min(3, tier + 1) as WallTier;
  return (
    <View style={styles.tabBody}>
      <Card style={{ flex: 1 }}>
        <Text style={styles.kicker}>현재 재질</Text>
        <Text style={styles.titleBig}>
          {TIER_NAMES[tier]} <Text style={styles.titleLv}>Lv.{level + 1}</Text>
        </Text>
        <TierDots tier={tier} level={level} />
        <Text style={styles.desc}>
          체력 {world.layout.maxHp} · 방어 {world.layout.armor} · 최대 {TIER_MAX_FLOORS[tier]}층
        </Text>
      </Card>
      <Card style={{ flex: 1.2 }}>
        <Text style={styles.kicker}>{evolve ? "진화!" : "다음 강화"}</Text>
        <Text style={styles.title}>{evolve ? `${TIER_NAMES[tier]} → ${TIER_NAMES[nextTier]}` : `${TIER_NAMES[tier]} Lv.${level + 2}`}</Text>
        <Text style={styles.desc}>{evolve ? `외형이 바뀌고 체력·방어가 크게 오르며 최대 층수가 ${TIER_MAX_FLOORS[nextTier]}층으로 늘어납니다. 새 방어시설도 해금돼요.` : "성벽 체력이 증가합니다."}</Text>
        <View style={styles.btnRow}>
          <CostButton cost={eco.wallUpgradeCost(save)} gold={spendableGold(world)} label={evolve ? "진화" : "강화"} onPress={() => act(eco.upgradeWall, "levelup")} />
        </View>
      </Card>
    </View>
  );
}

function FloorsTab({ world, act }: Props) {
  const save = world.save;
  const cap = maxFloors(save.wall);
  return (
    <View style={styles.tabBody}>
      <Card style={{ flex: 1 }}>
        <Text style={styles.kicker}>성벽 높이</Text>
        <Text style={styles.titleBig}>
          {save.wall.floors}층 <Text style={styles.titleLv}>/ 최대 {cap}층</Text>
        </Text>
        <View style={styles.floorStack}>
          {Array.from({ length: 4 }, (_, i) => 3 - i).map((f) => (
            <View key={f} style={[styles.floorBlock, f < save.wall.floors ? styles.floorBuilt : f < cap ? styles.floorOpen : styles.floorLocked]}>
              <Text style={styles.floorText}>{f + 1}층</Text>
            </View>
          ))}
        </View>
      </Card>
      <Card style={{ flex: 1.2 }}>
        <Text style={styles.title}>층 확장</Text>
        <Text style={styles.desc}>
          층마다 배치 자리 2개가 추가되고 성벽 체력이 오릅니다. 성벽이 높아지면 카메라가 자동으로 물러나 전장을 계속 보여줘요.
          {save.wall.floors >= cap && cap < 4 ? `\n더 높이 쌓으려면 성벽을 ${TIER_NAMES[(save.wall.tier + 1) as WallTier]}로 진화하세요.` : ""}
        </Text>
        <View style={styles.btnRow}>
          <CostButton cost={eco.addFloorCost(save)} gold={spendableGold(world)} label="층 올리기" onPress={() => act(eco.addFloor, "levelup")} />
        </View>
      </Card>
    </View>
  );
}

function FacilitiesTab({ world, act }: Props) {
  const save = world.save;
  const kinds: FacilityKind[] = ["gate", "tower", "turret", "cannon"];
  return (
    <ScrollView horizontal contentContainerStyle={styles.facRow} showsHorizontalScrollIndicator={false}>
      {kinds.map((k) => {
        const def = FACILITIES[k];
        const lv = save.wall.facilities[k];
        const locked = save.wall.tier < def.unlockTier;
        return (
          <Card key={k} style={styles.facCard}>
            <Text style={styles.title}>
              {def.name} <Text style={styles.titleLv}>{lv > 0 ? `Lv.${lv}` : "미건설"}</Text>
            </Text>
            <Text style={styles.desc} numberOfLines={3}>
              {locked ? `${TIER_NAMES[def.unlockTier]}부터 건설 가능` : def.desc}
            </Text>
            <CostButton cost={locked ? null : eco.facilityUpgradeCost(save, k)} gold={spendableGold(world)} label={lv > 0 ? "강화" : "건설"} onPress={() => act((w) => eco.upgradeFacility(w, k), "levelup")} />
          </Card>
        );
      })}
    </ScrollView>
  );
}

export function UpgradePanel(props: Props) {
  const { tab, onTab, onClose } = props;
  return (
    <View style={styles.sheet}>
      <NineSlice slice={kit.panelLarge} scale={0.4} />
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Pressable key={t.id} onPress={() => onTab(t.id)} style={styles.tab}>
            <NineSlice slice={t.id === tab ? kit.buttonGreen : kit.buttonBeige} scale={0.32} />
            <Text style={[styles.tabText, t.id === tab && { color: colors.cream }]}>{t.label}</Text>
          </Pressable>
        ))}
        <Pressable onPress={onClose} style={[styles.tab, { marginLeft: "auto", minWidth: 44 }]}>
          <NineSlice slice={kit.buttonCream} scale={0.32} />
          <Text style={styles.tabText}>▼</Text>
        </Pressable>
      </View>
      {tab === "units" && <UnitsTab {...props} />}
      {tab === "wall" && <WallTab {...props} />}
      {tab === "floors" && <FloorsTab {...props} />}
      {tab === "facilities" && <FacilitiesTab {...props} />}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, gap: 6, flex: 1 },
  tabs: { flexDirection: "row", gap: 6 },
  tab: { paddingHorizontal: 12, height: 30, alignItems: "center", justifyContent: "center", paddingBottom: 3 },
  tabText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  tabBody: { flexDirection: "row", gap: 8, flex: 1 },
  card: { paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  center: { flex: 1, justifyContent: "center", gap: 4 },
  rowWrap: { flexDirection: "row", gap: 8, alignItems: "center" },
  btnRow: { flexDirection: "row", gap: 6, marginTop: 4, flexWrap: "wrap" },
  kicker: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  titleBig: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  titleLv: { fontFamily: fonts.bold, fontSize: 13, color: colors.brown },
  desc: { fontFamily: fonts.light, fontSize: 12, color: colors.brown, letterSpacing: -0.36 },
  costBtn: { minWidth: 88, minHeight: 34, paddingHorizontal: 12, paddingTop: 3, paddingBottom: 6 },
  costLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  costValue: { fontFamily: fonts.bold, fontSize: 11, color: "#ffe9a8" },
  unitPick: { flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 6, paddingRight: 12, paddingVertical: 4 },
  unitName: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  unitCost: { fontFamily: fonts.bold, fontSize: 11, color: colors.brown },
  deselect: { position: "absolute", right: 8, top: 6, padding: 4 },
  deselectText: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted },
  dots: { flexDirection: "row", gap: 5, marginVertical: 4 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: "#e3d3b4", borderWidth: 2, borderColor: colors.line },
  floorStack: { gap: 2, marginTop: 2, width: 120 },
  floorBlock: { height: 12, borderRadius: 4, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  floorBuilt: { backgroundColor: "#a9bb6b", borderColor: colors.line },
  floorOpen: { backgroundColor: "#fff5df", borderColor: colors.muted, borderStyle: "dashed" },
  floorLocked: { backgroundColor: "#d9cfbf", borderColor: "#b9ad99" },
  floorText: { fontFamily: fonts.bold, fontSize: 8, color: colors.ink },
  facRow: { gap: 8, paddingRight: 8 },
  facCard: { width: 190, justifyContent: "space-between" },
});
