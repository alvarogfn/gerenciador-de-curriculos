import { useCallback, useMemo, type MouseEvent, type ReactNode } from 'react';
import {
  computeEdgePath,
  computeGraphHeight,
  GRAPH_LEFT_X,
  GRAPH_RIGHT_X,
  GRAPH_WIDTH,
  positionNodes,
  truncateLabel,
  type BipartiteEdge,
  type BipartiteNode,
} from '../../core/layout';

export interface BipartiteGraphProps {
  readonly activeEdgeId?: null | string;
  readonly ariaLabel: string;
  readonly edges: readonly BipartiteEdge[];
  readonly leftNodes: readonly BipartiteNode[];
  readonly onSelectEdge: (edgeId: string) => void;
  readonly onSelectLeft: (nodeId: string) => void;
  readonly onSelectRight: (nodeId: string) => void;
  readonly rightNodes: readonly BipartiteNode[];
  readonly selectedLeftId?: null | string;
  readonly selectedRightId?: null | string;
}

function BipartiteGraph({
  activeEdgeId = null,
  ariaLabel,
  edges,
  leftNodes,
  onSelectEdge,
  onSelectLeft,
  onSelectRight,
  rightNodes,
  selectedLeftId = null,
  selectedRightId = null,
}: BipartiteGraphProps): ReactNode {
  const height = computeGraphHeight(leftNodes.length, rightNodes.length);
  const leftPos = useMemo(() => positionNodes(leftNodes, GRAPH_LEFT_X), [leftNodes]);
  const rightPos = useMemo(() => positionNodes(rightNodes, GRAPH_RIGHT_X), [rightNodes]);

  const handleEdgeClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const id = event.currentTarget.dataset.edgeId;
      if (id) onSelectEdge(id);
    },
    [onSelectEdge],
  );

  const handleLeftClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const id = event.currentTarget.dataset.nodeId;
      if (id) onSelectLeft(id);
    },
    [onSelectLeft],
  );

  const handleRightClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      const id = event.currentTarget.dataset.nodeId;
      if (id) onSelectRight(id);
    },
    [onSelectRight],
  );

  return (
    <svg
      aria-label={ariaLabel}
      className="w-full min-w-[600px] select-none"
      role="img"
      viewBox={`0 0 ${GRAPH_WIDTH} ${height}`}
    >
      {edges.map((edge) => {
        const from = leftPos.get(edge.fromId);
        const to = rightPos.get(edge.toId);
        if (!from || !to) return null;

        const isActive = activeEdgeId === edge.id;
        const stroke = edge.color ?? '#0f766e';
        const { d, labelX, labelY } = computeEdgePath(from, to);

        return (
          <g
            className="cursor-pointer"
            data-edge-id={edge.id}
            key={edge.id}
            onClick={handleEdgeClick}
          >
            <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
            <path
              className="transition-all"
              d={d}
              fill="none"
              stroke={stroke}
              strokeOpacity={isActive ? 1 : 0.45}
              strokeWidth={isActive ? 4 : Math.max(1.5, edge.weight / 28)}
            />
            <g transform={`translate(${labelX}, ${labelY})`}>
              <rect
                fill={isActive ? stroke : '#ffffff'}
                height={20}
                rx={10}
                stroke={stroke}
                strokeWidth={isActive ? 2 : 1}
                width={40}
                x={-20}
                y={-10}
              />
              <text
                dominantBaseline="central"
                fill={isActive ? '#ffffff' : stroke}
                fontSize={10}
                fontWeight={700}
                textAnchor="middle"
              >
                {edge.label}
              </text>
            </g>
          </g>
        );
      })}

      {leftNodes.map((node) => {
        const pos = leftPos.get(node.id);
        if (!pos) return null;
        const isSelected = selectedLeftId === node.id;
        const isDimmed = selectedLeftId !== null && !isSelected;

        return (
          <g
            className="cursor-pointer"
            data-node-id={node.id}
            key={node.id}
            onClick={handleLeftClick}
            opacity={isDimmed ? 0.35 : 1}
          >
            <rect
              fill={isSelected ? '#f0fdfa' : '#ffffff'}
              height={40}
              rx={10}
              stroke={isSelected ? '#0f766e' : '#cbd5e1'}
              strokeWidth={isSelected ? 2 : 1}
              width={GRAPH_LEFT_X - 18}
              x={12}
              y={pos.y - 20}
            />
            <text
              dominantBaseline="central"
              fill="#0f172a"
              fontSize={12}
              fontWeight={600}
              x={24}
              y={pos.y}
            >
              {truncateLabel(node.title, 24)}
            </text>
            <circle
              cx={GRAPH_LEFT_X}
              cy={pos.y}
              fill={isSelected ? '#0f766e' : '#14b8a6'}
              r={6}
              stroke="#ffffff"
              strokeWidth={2}
            />
          </g>
        );
      })}

      {rightNodes.map((node) => {
        const pos = rightPos.get(node.id);
        if (!pos) return null;
        const isSelected = selectedRightId === node.id;
        const isDimmed = selectedRightId !== null && !isSelected;

        return (
          <g
            className="cursor-pointer"
            data-node-id={node.id}
            key={node.id}
            onClick={handleRightClick}
            opacity={isDimmed ? 0.35 : 1}
          >
            <rect
              fill={isSelected ? '#f8fafc' : '#ffffff'}
              height={40}
              rx={10}
              stroke={isSelected ? '#0f172a' : '#cbd5e1'}
              strokeWidth={isSelected ? 2 : 1}
              width={GRAPH_WIDTH - GRAPH_RIGHT_X - 18}
              x={GRAPH_RIGHT_X + 6}
              y={pos.y - 20}
            />
            <text
              dominantBaseline="central"
              fill="#0f172a"
              fontSize={12}
              fontWeight={600}
              x={GRAPH_RIGHT_X + 18}
              y={node.subtitle ? pos.y - 6 : pos.y}
            >
              {truncateLabel(node.title, 22)}
            </text>
            {node.subtitle && (
              <text
                dominantBaseline="central"
                fill="#64748b"
                fontSize={10}
                x={GRAPH_RIGHT_X + 18}
                y={pos.y + 9}
              >
                {truncateLabel(node.subtitle, 24)}
              </text>
            )}
            <circle
              cx={GRAPH_RIGHT_X}
              cy={pos.y}
              fill={isSelected ? '#0f172a' : '#475569'}
              r={6}
              stroke="#ffffff"
              strokeWidth={2}
            />
          </g>
        );
      })}
    </svg>
  );
}

export { BipartiteGraph };
