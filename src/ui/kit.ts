// UI art reused from 기니 키우기 (assets/shared/ui). Slice sizes/insets copied verbatim
// from that project's src/assets.ts so frames look identical.
export type UiSlice = { source: number; width: number; height: number; insets: [number, number, number, number]; centerColor?: string };

const slice = (source: number, width: number, height: number, insets: UiSlice["insets"], centerColor?: string): UiSlice => ({
  source,
  width,
  height,
  insets,
  centerColor,
});

export const kit = {
  panelLarge: slice(require("../../assets/shared/ui/panel-xl.webp"), 421, 145, [26, 26, 28, 26], "#feebbe"),
  panel: slice(require("../../assets/shared/ui/card.webp"), 176, 97, [24, 24, 26, 24], "#fbebcc"),
  panelSmall: slice(require("../../assets/shared/ui/panel-square.webp"), 133, 151, [26, 26, 28, 26], "#fdf0d6"),
  panelBrown: slice(require("../../assets/shared/ui/plank.webp"), 179, 59, [18, 24, 20, 24], "#deab6f"),
  buttonCream: slice(require("../../assets/shared/ui/btn-cream.webp"), 147, 48, [16, 22, 18, 22]),
  buttonGreen: slice(require("../../assets/shared/ui/btn-green.webp"), 145, 49, [16, 22, 18, 22]),
  buttonBeige: slice(require("../../assets/shared/ui/btn-tan-2.webp"), 145, 48, [16, 22, 18, 22]),
  buttonGray: slice(require("../../assets/shared/ui/btn-gray.webp"), 134, 47, [16, 22, 18, 22]),
  buttonBrown: slice(require("../../assets/shared/ui/plank.webp"), 179, 59, [18, 24, 20, 24]),
  tabGreen: slice(require("../../assets/shared/ui/green-panel.webp"), 204, 95, [26, 28, 30, 28], "#82be3b"),
};

export const frameKit = {
  barFrame: slice(require("../../assets/shared/ui/bar-frame.webp"), 495, 40, [10, 22, 10, 22], "#fde6be"),
  fillGold: slice(require("../../assets/shared/ui/fill-gold.webp"), 275, 36, [14, 18, 14, 18]),
  fillGreen: slice(require("../../assets/shared/ui/fill-green.webp"), 277, 36, [14, 18, 14, 18]),
  fillRed: slice(require("../../assets/shared/ui/fill-red.webp"), 275, 34, [14, 18, 14, 18]),
  fillBlue: slice(require("../../assets/shared/ui/fill-blue.webp"), 276, 36, [14, 18, 14, 18]),
};

export const icons = {
  coins: require("../../assets/shared/icons/icon-coins.webp"),
  heart: require("../../assets/shared/icons/icon-heart.webp"),
  settings: require("../../assets/shared/icons/icon-settings-gear.webp"),
  trophy: require("../../assets/shared/icons/icon-trophy.webp"),
  shield: require("../../assets/shared/ui/emblem-shield.webp"),
  swords: require("../../assets/shared/ui/emblem-swords.webp"),
  crown: require("../../assets/shared/ui/emblem-crown.webp"),
  gold: require("../../assets/shared/currency/gold-3.webp"),
};

export const portraits = {
  archer: require("../../assets/defense/units/archer/archer-idle-strip.webp"),
  cannoneer: require("../../assets/defense/units/cannoneer/cannoneer-idle-strip.webp"),
  mage: require("../../assets/defense/units/mage/mage-idle-strip.webp"),
  knight: require("../../assets/defense/units/knight/knight-idle-strip.webp"),
};

// Guinea City mascots + expedition-discoverable variants — reused from the 기니 키우기
// character set (assets/shared/guinea/), previously unused ("레퍼런스용" in docs/ASSETS.md).
// Each is a 4-frame 160px idle strip, same shape as `portraits` above.
export const cityPortraits = {
  witch: require("../../assets/shared/guinea/witch-gini-idle-strip.webp"),
  chef: require("../../assets/shared/guinea/guinea-chef-idle-strip.webp"),
  plain: require("../../assets/shared/guinea/plain-gini-idle-strip.webp"),
  cowboy: require("../../assets/shared/guinea/cowboy-gini-idle-strip.webp"),
  detective: require("../../assets/shared/guinea/detective-gini-idle-strip.webp"),
  explorer: require("../../assets/shared/guinea/guinea-explorer-hamster-idle-strip.webp"),
  samurai: require("../../assets/shared/guinea/guinea-samurai-idle-strip.webp"),
  boxer: require("../../assets/shared/guinea/guinea-boxer-idle-strip.webp"),
  nurse: require("../../assets/shared/guinea/nurse-gini-idle-strip.webp"),
};
