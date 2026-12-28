/** A label on the screen: its middle and its size, in pixels. */
export interface LabelBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function overlap(a: LabelBox, b: LabelBox) {
  return (
    Math.abs(a.x - b.x) * 2 < a.width + b.width && Math.abs(a.y - b.y) * 2 < a.height + b.height
  );
}

/** Which labels can be written without covering each other; the first ones go first. */
export function labelsWithRoom(boxes: LabelBox[]) {
  const written: LabelBox[] = [];
  for (const box of boxes) {
    if (!written.some((other) => overlap(box, other))) {
      written.push(box);
    }
  }

  return new Set(written.map(({ id }) => id));
}
