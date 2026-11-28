// Palette + fonts carried over from 기니 키우기 (src/theme.ts) so both games feel the same.
export const colors = {
  ink: "#382d25",
  paper: "#f5edda",
  cream: "#fff9e9",
  brown: "#74523a",
  green: "#667957",
  greenDark: "#3d513a",
  lime: "#a9bb6b",
  gold: "#e9aa3a",
  red: "#c8553d",
  line: "#4a392d",
  muted: "#9f927e",
  appBackground: "#2e392d",
};

export const fonts = {
  bold: "Maplestory-Bold",
  light: "Binggrae",
};

// Soft contact shadow for floating UI (panels/buttons sitting over the game scene).
// Kept subtle — this is lift, not a glow.
export const shadow = {
  shadowColor: "#1c1308",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.28,
  shadowRadius: 6,
  elevation: 6,
};

export const shadowSm = {
  shadowColor: "#1c1308",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.22,
  shadowRadius: 3,
  elevation: 3,
};
