export interface BipartiteNode {
  readonly id: string;
  readonly subtitle?: string;
  readonly title: string;
}

export interface BipartiteEdge {
  readonly color?: string;
  readonly fromId: string;
  readonly id: string;
  readonly label: string;
  readonly toId: string;
  readonly weight: number;
}

export interface PositionedNode {
  readonly node: BipartiteNode;
  readonly x: number;
  readonly y: number;
}

export const GRAPH_WIDTH = 760;
export const GRAPH_LEFT_X = 210;
export const GRAPH_RIGHT_X = 550;
const ROW_HEIGHT = 68;
const PAD_Y = 44;

export function truncateLabel(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

export function computeGraphHeight(leftCount: number, rightCount: number): number {
  const maxNodes = Math.max(leftCount, rightCount, 1);
  return Math.max(260, PAD_Y * 2 + (maxNodes - 1) * ROW_HEIGHT + 36);
}

export function positionNodes(
  nodes: readonly BipartiteNode[],
  x: number,
): Map<string, PositionedNode> {
  const map = new Map<string, PositionedNode>();
  nodes.forEach((node, idx) => {
    map.set(node.id, { node, x, y: PAD_Y + idx * ROW_HEIGHT });
  });
  return map;
}

export function computeEdgePath(
  from: PositionedNode,
  to: PositionedNode,
): { readonly d: string; readonly labelX: number; readonly labelY: number } {
  const midX = (from.x + to.x) / 2;
  return {
    d: `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`,
    labelX: midX,
    labelY: (from.y + to.y) / 2,
  };
}
