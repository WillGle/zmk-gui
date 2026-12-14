// Pick the largest font size (in half-steps) at which `text` wraps by
// whole words into at most `maxLines` lines within `pixelWidth`, without
// any single word overflowing the width. Used to keep keycap labels
// readable: shrink the text to fit instead of truncating or breaking
// words mid-way.
export const fitTextFontSize = (
  text: string,
  pixelWidth: number,
  maxLines: number,
  maxFontSize: number,
  minFontSize: number
): number => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return maxFontSize;

  const availableWidth = Math.max(pixelWidth - 6, 1);
  for (
    let halfSize = Math.round(maxFontSize * 2);
    halfSize >= Math.round(minFontSize * 2);
    halfSize--
  ) {
    const fontSize = halfSize / 2;
    // 0.64 is a conservative average glyph width for Inter at these
    // sizes; going lower let long words overflow and break mid-word.
    const charsPerLine = Math.max(
      1,
      Math.floor(availableWidth / (fontSize * 0.64))
    );
    if (words.some((word) => word.length > charsPerLine)) continue;

    let lines = 1;
    let lineLength = 0;
    for (const word of words) {
      const needed = lineLength === 0 ? word.length : lineLength + 1 + word.length;
      if (needed > charsPerLine) {
        lines++;
        lineLength = word.length;
        if (lines > maxLines) break;
      } else {
        lineLength = needed;
      }
    }
    if (lines <= maxLines) return fontSize;
  }
  return minFontSize;
};
