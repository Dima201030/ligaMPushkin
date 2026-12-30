export type NewsFeedPlacement = {
  column: 0 | 1;
  top: number;
};

/** Place each card under the shorter column, leaving `gap` between cards. */
export function packNewsFeedColumns(heights: number[], gap: number): NewsFeedPlacement[] {
  const columns: [number, number] = [0, 0];
  return heights.map((height) => {
    const column: 0 | 1 = columns[0] <= columns[1] ? 0 : 1;
    const top = columns[column];
    columns[column] += height + gap;
    return { column, top };
  });
}

export function packedNewsFeedHeight(placements: NewsFeedPlacement[], heights: number[], gap: number): number {
  if (placements.length === 0) return 0;
  let bottom = 0;
  placements.forEach((placement, index) => {
    bottom = Math.max(bottom, placement.top + heights[index]);
  });
  return bottom;
}
