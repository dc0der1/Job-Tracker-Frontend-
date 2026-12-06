/** Colours for a column's name chip; the user picks one per column. */
export const COLUMN_COLORS = ["BLUE", "YELLOW", "GREEN", "PURPLE", "ORANGE", "PINK", "RED", "BROWN", "GRAY", "BLACK", "WHITE"] as const;
export type ColumnColor = (typeof COLUMN_COLORS)[number];

export const COLUMN_COLOR_LABELS: Record<ColumnColor, string> = {
  BLUE: "Blue",
  YELLOW: "Yellow",
  GREEN: "Green",
  PURPLE: "Purple",
  ORANGE: "Orange",
  PINK: "Pink",
  RED: "Red",
  BROWN: "Brown",
  GRAY: "Gray",
  BLACK: "Black",
  WHITE: "White",
};

/**
 * Background and text for each chip. Written out in full so Tailwind sees the
 * class names. White gets a hairline so it shows on a white card.
 */
const CHIP_CLASSES: Record<ColumnColor, string> = {
  BLUE: "bg-chip-blue text-ink",
  YELLOW: "bg-chip-yellow text-ink",
  GREEN: "bg-chip-green text-ink",
  PURPLE: "bg-chip-purple text-ink",
  ORANGE: "bg-chip-orange text-ink",
  PINK: "bg-chip-pink text-ink",
  RED: "bg-chip-red text-ink",
  BROWN: "bg-chip-brown text-ink",
  GRAY: "bg-chip-gray text-ink",
  BLACK: "bg-chip-black text-chip-black-ink dark:ring-1 dark:ring-border dark:ring-inset",
  WHITE: "bg-chip-white text-chip-white-ink ring-1 ring-border ring-inset",
};

/** The colour a column at this position gets by default (the backend uses the same order). */
export const colorForPosition = (position: number): ColumnColor =>
  COLUMN_COLORS[((position % COLUMN_COLORS.length) + COLUMN_COLORS.length) % COLUMN_COLORS.length];

/** Chip classes for a column: its picked colour, or the one for its position. */
export const chipClass = (column: { color?: ColumnColor | null; position: number }) =>
  CHIP_CLASSES[column.color ?? colorForPosition(column.position)];

export const chipClassForColor = (color: ColumnColor) => CHIP_CLASSES[color];
