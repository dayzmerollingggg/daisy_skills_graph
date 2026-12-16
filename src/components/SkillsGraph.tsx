import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Maximize2, Minus, Plus, GitBranch, Layers } from 'lucide-react';
import type {
  CategoryDefinition,
  CategoryId,
  HoverPreview,
  Project,
  SelectedEntity,
  Skill,
} from '../types/portfolio';

interface SkillsGraphProps {
  mode: 'constellation' | 'project';
  skills: Skill[];
  projects: Project[];
  categories: CategoryDefinition[];
  activeProjectId: string;
  activeCategoryFilter: CategoryId | null;
  expandedSkillIds: string[];
  selectedEntity: SelectedEntity;
  externalHoveredSkillId?: string | null;
  onSkillClick: (skillId: string) => void;
  onProjectClick: (projectId: string) => void;
  onBackgroundClick: () => void;
  onHoverNode: (preview: HoverPreview | null) => void;
  onToggleExpandAll: () => void;
  allExpanded: boolean;
}

interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  entityId: string;
  nodeType: 'skill' | 'project';
  label: string;
  sublabel?: string;
  categoryId?: CategoryId;
  color: string;
  tint: string;
  count: number;
  radius: number;
  targetX: number;
  targetY: number;
}

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  source: string | SimNode;
  target: string | SimNode;
  linkType: 'constellation' | 'branch' | 'project-hub';
  color: string;
  context?: string;
}

const CLUSTER_CENTERS: Record<CategoryId, { rx: number; ry: number; labelRx: number; labelRy: number }> = {
  'coding-engineering': { rx: 0.28, ry: 0.34, labelRx: 0.08, labelRy: 0.1 },
  'neuroimaging-research': { rx: 0.72, ry: 0.34, labelRx: 0.92, labelRy: 0.1 },
  'hardware-physiological': { rx: 0.28, ry: 0.74, labelRx: 0.08, labelRy: 0.91 },
  'leadership-soft-skills': { rx: 0.72, ry: 0.74, labelRx: 0.92, labelRy: 0.91 },
};

export const SkillsGraph: React.FC<SkillsGraphProps> = ({
  mode,
  skills,
  projects,
  categories,
  activeProjectId,
  activeCategoryFilter,
  expandedSkillIds,
  selectedEntity,
  externalHoveredSkillId,
  onSkillClick,
  onProjectClick,
  onBackgroundClick,
  onHoverNode,
  onToggleExpandAll,
  allExpanded,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const zoomTransformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
  const positionCacheRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const [dimensions, setDimensions] = useState({ width: 960, height: 640 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Reset zoom transform when switching between Constellation and Project modes or changing active project
  useEffect(() => {
    zoomTransformRef.current = d3.zoomIdentity;
  }, [mode, activeProjectId]);

  // Refs for latest callbacks so D3 listeners stay fresh without rebuilding simulation unnecessarily
  const callbacksRef = useRef({
    onSkillClick,
    onProjectClick,
    onBackgroundClick,
    onHoverNode,
  });
  callbacksRef.current = {
    onSkillClick,
    onProjectClick,
    onBackgroundClick,
    onHoverNode,
  };

  const categoryMap = useMemo(() => {
    const map = new Map<CategoryId, CategoryDefinition>();
    categories.forEach((cat) => map.set(cat.id, cat));
    return map;
  }, [categories]);

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  // ResizeObserver for crisp full-bleed viewport sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDimensions({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Build graph nodes & links based on mode, activeProjectId, and expandedSkillIds
  const graphData = useMemo(() => {
    const { width, height } = dimensions;
    const nodes: SimNode[] = [];
    const links: SimLink[] = [];

    if (mode === 'constellation') {
      const expandedSet = new Set(expandedSkillIds);
      const skillsByCategory = new Map<CategoryId, Skill[]>();

      skills.forEach((skill) => {
        const list = skillsByCategory.get(skill.categoryId) ?? [];
        list.push(skill);
        skillsByCategory.set(skill.categoryId, list);
      });

      // Create Skill Nodes arranged around their category quadrant attractors
      skillsByCategory.forEach((catSkills, categoryId) => {
        const cat = categoryMap.get(categoryId);
        const center = CLUSTER_CENTERS[categoryId];
        const cx = width * center.rx;
        const cy = height * center.ry;
        const spread = Math.min(width, height) * (catSkills.length > 6 ? 0.145 : 0.095);

        catSkills.forEach((skill, idx) => {
          const angle = (idx / Math.max(catSkills.length, 1)) * Math.PI * 2 - Math.PI / 2;
          const ringRadius = catSkills.length > 7 && idx % 2 === 0 ? spread * 1.12 : spread * 0.85;
          const initX = cx + Math.cos(angle) * ringRadius;
          const initY = cy + Math.sin(angle) * ringRadius;
          const cached = positionCacheRef.current.get(`skill:${skill.id}`);

          nodes.push({
            id: `skill:${skill.id}`,
            entityId: skill.id,
            nodeType: 'skill',
            label: skill.name,
            categoryId: skill.categoryId,
            color: cat?.color ?? '#111827',
            tint: cat?.tint ?? '#F3F4F6',
            count: skill.applications.length,
            radius: 12 + skill.applications.length * 3.5,
            targetX: cx,
            targetY: cy,
            x: cached?.x ?? initX,
            y: cached?.y ?? initY,
          });
        });

        // Subtle geometric constellation backbone within each category
        for (let i = 0; i < catSkills.length - 1; i++) {
          links.push({
            id: `constellation:${catSkills[i].id}-${catSkills[i + 1].id}`,
            source: `skill:${catSkills[i].id}`,
            target: `skill:${catSkills[i + 1].id}`,
            linkType: 'constellation',
            color: cat?.color ?? '#CBD5E1',
          });
        }
        if (catSkills.length > 3) {
          links.push({
            id: `constellation-close:${catSkills[catSkills.length - 1].id}-${catSkills[0].id}`,
            source: `skill:${catSkills[catSkills.length - 1].id}`,
            target: `skill:${catSkills[0].id}`,
            linkType: 'constellation',
            color: cat?.color ?? '#CBD5E1',
          });
        }
      });

      // Add branched Project Nodes for every expanded skill
      const activeProjectIds = new Set<string>();
      const projectAnchorSum = new Map<string, { x: number; y: number; count: number }>();

      skills.forEach((skill) => {
        if (!expandedSet.has(skill.id)) return;
        const skillNode = nodes.find((n) => n.id === `skill:${skill.id}`);
        skill.applications.forEach((app) => {
          activeProjectIds.add(app.projectId);
          const prev = projectAnchorSum.get(app.projectId) ?? { x: 0, y: 0, count: 0 };
          projectAnchorSum.set(app.projectId, {
            x: prev.x + (skillNode?.x ?? width * 0.5),
            y: prev.y + (skillNode?.y ?? height * 0.5),
            count: prev.count + 1,
          });
        });
      });

      const activeProjectsList = Array.from(activeProjectIds);
      activeProjectsList.forEach((projectId, idx) => {
        const project = projectMap.get(projectId);
        if (!project) return;
        const anchor = projectAnchorSum.get(projectId);
        const avgX = anchor ? anchor.x / anchor.count : width * 0.5;
        const avgY = anchor ? anchor.y / anchor.count : height * 0.5;
        // Gently pull expanded project nodes toward the center corridor so they frame cleanly
        const targetX = avgX * 0.52 + width * 0.5 * 0.48;
        const targetY = avgY * 0.52 + height * 0.5 * 0.48 + (idx - (activeProjectsList.length - 1) / 2) * 18;
        const cached = positionCacheRef.current.get(`project:${project.id}`);

        const connectedSkillsCount = skills.filter((s) =>
          s.applications.some((a) => a.projectId === project.id)
        ).length;

        nodes.push({
          id: `project:${project.id}`,
          entityId: project.id,
          nodeType: 'project',
          label: project.shortTitle,
          sublabel: project.dates,
          color: '#111827',
          tint: '#FFFFFF',
          count: connectedSkillsCount,
          radius: 44,
          targetX,
          targetY,
          x: cached?.x ?? targetX,
          y: cached?.y ?? targetY,
        });
      });

      // Add edges between expanded skills and their project branch nodes
      skills.forEach((skill) => {
        const isExpanded = expandedSet.has(skill.id);
        const cat = categoryMap.get(skill.categoryId);
        skill.applications.forEach((app) => {
          if (!activeProjectIds.has(app.projectId)) return;
          // Show solid branch edge for explicitly expanded skills, or if this project is currently selected
          const isProjectSelected =
            selectedEntity?.type === 'project' && selectedEntity.id === app.projectId;
          if (isExpanded || isProjectSelected) {
            links.push({
              id: `branch:${skill.id}->${app.projectId}`,
              source: `skill:${skill.id}`,
              target: `project:${app.projectId}`,
              linkType: 'branch',
              color: cat?.color ?? '#111827',
              context: app.context,
            });
          }
        });
      });
    } else {
      // Project-Filtered Subgraph Mode
      const project = projectMap.get(activeProjectId) ?? projects[0];
      if (project) {
        const cx = width * 0.5;
        const cy = height * 0.5;

        const matchingSkills = skills.filter((s) =>
          s.applications.some((a) => a.projectId === project.id)
        );

        // Sort skills by category order for clean radial grouping
        const categoryOrder = new Map(categories.map((c, i) => [c.id, i]));
        matchingSkills.sort(
          (a, b) => (categoryOrder.get(a.categoryId) ?? 0) - (categoryOrder.get(b.categoryId) ?? 0)
        );

        nodes.push({
          id: `project:${project.id}`,
          entityId: project.id,
          nodeType: 'project',
          label: project.shortTitle,
          sublabel: project.dates,
          color: '#111827',
          tint: '#FFFFFF',
          count: matchingSkills.length,
          radius: 58,
          targetX: cx,
          targetY: cy,
          x: cx,
          y: cy,
          fx: cx,
          fy: cy,
        });

        const orbitRadius = Math.min(width, height) * 0.31;

        matchingSkills.forEach((skill, idx) => {
          const cat = categoryMap.get(skill.categoryId);
          const angle = (idx / Math.max(matchingSkills.length, 1)) * Math.PI * 2 - Math.PI / 2;
          const tx = cx + Math.cos(angle) * orbitRadius;
          const ty = cy + Math.sin(angle) * orbitRadius;
          const app = skill.applications.find((a) => a.projectId === project.id);

          nodes.push({
            id: `skill:${skill.id}`,
            entityId: skill.id,
            nodeType: 'skill',
            label: skill.name,
            categoryId: skill.categoryId,
            color: cat?.color ?? '#111827',
            tint: cat?.tint ?? '#F3F4F6',
            count: skill.applications.length,
            radius: 14 + skill.applications.length * 3,
            targetX: tx,
            targetY: ty,
            x: tx,
            y: ty,
          });

          links.push({
            id: `hub:${project.id}->${skill.id}`,
            source: `project:${project.id}`,
            target: `skill:${skill.id}`,
            linkType: 'project-hub',
            color: cat?.color ?? '#111827',
            context: app?.context,
          });
        });
      }
    }

    return { nodes, links };
  }, [
    mode,
    skills,
    projects,
    categories,
    categoryMap,
    projectMap,
    activeProjectId,
    expandedSkillIds,
    selectedEntity,
    dimensions,
  ]);

  // Render & simulate D3 graph
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const { width, height } = dimensions;
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    // Subtle definitions (clean shadow for project nodes)
    const defs = svg.append('defs');
    const filter = defs
      .append('filter')
      .attr('id', 'project-node-shadow')
      .attr('x', '-20%')
      .attr('y', '-20%')
      .attr('width', '140%')
      .attr('height', '140%');
    filter
      .append('feDropShadow')
      .attr('dx', 0)
      .attr('dy', 3)
      .attr('stdDeviation', 4)
      .attr('flood-color', '#111827')
      .attr('flood-opacity', 0.08);

    const rootG = svg.append('g').attr('class', 'graph-root');

    // Zoom & Pan setup (preserving current zoom/pan when branching skills)
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.45, 2.5])
      .on('zoom', (event) => {
        zoomTransformRef.current = event.transform;
        rootG.attr('transform', event.transform.toString());
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom).on('dblclick.zoom', null);
    if (zoomTransformRef.current && zoomTransformRef.current !== d3.zoomIdentity) {
      svg.call(zoom.transform, zoomTransformRef.current);
    }

    // Clicking empty background clears selection
    svg.on('click', (event) => {
      if (event.target === svgEl) {
        callbacksRef.current.onBackgroundClick();
      }
    });

    // Quadrant category labels in constellation mode (clean editorial headers, never giant watermarks)
    if (mode === 'constellation') {
      const labelLayer = rootG.append('g').attr('class', 'quadrant-labels');
      categories.forEach((cat) => {
        const pos = CLUSTER_CENTERS[cat.id];
        const isRight = pos.labelRx > 0.5;
        const x = width * pos.labelRx;
        const y = height * pos.labelRy;
        const count = skills.filter((s) => s.categoryId === cat.id).length;

        const g = labelLayer
          .append('g')
          .attr('transform', `translate(${x}, ${y})`)
          .style(
            'opacity',
            activeCategoryFilter && activeCategoryFilter !== cat.id ? 0.25 : 0.9
          );

        g.append('rect')
          .attr('x', isRight ? -8 : 0)
          .attr('y', -11)
          .attr('width', 8)
          .attr('height', 8)
          .attr('rx', 1.5)
          .attr('fill', cat.color);

        g.append('text')
          .attr('x', isRight ? -16 : 15)
          .attr('y', -3)
          .attr('text-anchor', isRight ? 'end' : 'start')
          .attr('font-family', 'var(--font-display)')
          .attr('font-size', '12px')
          .attr('font-weight', '600')
          .attr('fill', '#111827')
          .text(cat.label);

        g.append('text')
          .attr('x', isRight ? -16 : 15)
          .attr('y', 13)
          .attr('text-anchor', isRight ? 'end' : 'start')
          .attr('font-family', 'var(--font-mono)')
          .attr('font-size', '10.5px')
          .attr('fill', '#6B7280')
          .text(`${count} skills`);
      });
    }

    const linkLayer = rootG.append('g').attr('class', 'links');
    const nodeLayer = rootG.append('g').attr('class', 'nodes');

    const nodes = graphData.nodes.map((n) => ({ ...n }));
    const links = graphData.links.map((l) => ({ ...l }));

    // Draw links
    const linkSelection = linkLayer
      .selectAll<SVGPathElement, SimLink>('path')
      .data(links, (d) => d.id)
      .join('path')
      .attr('fill', 'none')
      .attr('stroke', (d) => (d.linkType === 'constellation' ? '#E5E7EB' : d.color))
      .attr('stroke-width', (d) => {
        if (d.linkType === 'constellation') return 1;
        if (d.linkType === 'project-hub') return 1.75;
        return 1.75;
      })
      .attr('stroke-opacity', (d) => {
        if (d.linkType === 'constellation') return 0.75;
        return 0.6;
      })
      .attr('stroke-dasharray', (d) => (d.linkType === 'constellation' ? '2 3' : 'none'))
      .attr('stroke-linecap', 'round');

    // Draw nodes
    const nodeSelection = nodeLayer
      .selectAll<SVGGElement, SimNode>('g.node')
      .data(nodes, (d) => d.id)
      .join('g')
      .attr('class', 'node')
      .style('cursor', 'pointer');

    const expandedSet = new Set(expandedSkillIds);

    // Skill nodes
    const skillNodes = nodeSelection.filter((d) => d.nodeType === 'skill');

    // Outer orbital ring for expanded or selected skills
    skillNodes
      .append('circle')
      .attr('class', 'skill-ring')
      .attr('r', (d) => d.radius + 5.5)
      .attr('fill', 'none')
      .attr('stroke', (d) => d.color)
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', (d) =>
        selectedEntity?.type === 'skill' && selectedEntity.id === d.entityId ? 'none' : '3 2.5'
      )
      .attr('opacity', (d) => {
        const isSelected = selectedEntity?.type === 'skill' && selectedEntity.id === d.entityId;
        const isExpanded = expandedSet.has(d.entityId) && mode === 'constellation';
        return isSelected || isExpanded ? 0.95 : 0;
      });

    // Main circular node
    skillNodes
      .append('circle')
      .attr('class', 'skill-circle')
      .attr('r', (d) => d.radius)
      .attr('fill', (d) => d.color)
      .attr('stroke', '#FAFAFA')
      .attr('stroke-width', 2.5);

    // Project count numeral inside node
    skillNodes
      .append('text')
      .attr('class', 'skill-count')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-family', 'var(--font-mono)')
      .attr('font-size', '10px')
      .attr('font-weight', '500')
      .attr('fill', '#FFFFFF')
      .style('pointer-events', 'none')
      .text((d) => String(d.count));

    // Skill label below circle with crisp background halo
    skillNodes
      .append('text')
      .attr('class', 'skill-label')
      .attr('y', (d) => d.radius + 14)
      .attr('text-anchor', 'middle')
      .attr('font-family', 'var(--font-sans)')
      .attr('font-size', '11.5px')
      .attr('font-weight', '500')
      .attr('fill', '#111827')
      .attr('stroke', '#FAFAFA')
      .attr('stroke-width', 3.5)
      .attr('paint-order', 'stroke')
      .style('pointer-events', 'none')
      .text((d) => d.label);

    // Project Branch / Hub Nodes (Architectural rectangular Swiss cards)
    const projectNodes = nodeSelection.filter((d) => d.nodeType === 'project');
    const cardWidth = mode === 'project' ? 186 : 152;
    const cardHeight = mode === 'project' ? 62 : 52;

    projectNodes
      .append('rect')
      .attr('class', 'project-card')
      .attr('x', -cardWidth / 2)
      .attr('y', -cardHeight / 2)
      .attr('width', cardWidth)
      .attr('height', cardHeight)
      .attr('rx', 6)
      .attr('fill', mode === 'project' ? '#111827' : '#FFFFFF')
      .attr('stroke', (d) =>
        selectedEntity?.type === 'project' && selectedEntity.id === d.entityId
          ? '#111827'
          : mode === 'project'
            ? '#111827'
            : '#D1D5DB'
      )
      .attr('stroke-width', (d) =>
        selectedEntity?.type === 'project' && selectedEntity.id === d.entityId ? 2 : 1.25
      )
      .attr('filter', 'url(#project-node-shadow)');

    // Top tiny editorial kicker inside project node
    projectNodes
      .append('text')
      .attr('x', 0)
      .attr('y', -cardHeight / 2 + 18)
      .attr('text-anchor', 'middle')
      .attr('font-family', 'var(--font-mono)')
      .attr('font-size', '9.5px')
      .attr('fill', mode === 'project' ? '#9CA3AF' : '#6B7280')
      .style('pointer-events', 'none')
      .text((d) => `${d.sublabel ?? ''} · ${d.count} skills`);

    // Project short title inside card
    projectNodes
      .append('text')
      .attr('x', 0)
      .attr('y', cardHeight / 2 - 14)
      .attr('text-anchor', 'middle')
      .attr('font-family', 'var(--font-display)')
      .attr('font-size', mode === 'project' ? '13px' : '12px')
      .attr('font-weight', '600')
      .attr('fill', mode === 'project' ? '#FFFFFF' : '#111827')
      .style('pointer-events', 'none')
      .text((d) => d.label);

    // Simulation physics
    const simulation = d3
      .forceSimulation<SimNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance((d) => {
            if (d.linkType === 'constellation') return 68;
            if (d.linkType === 'project-hub') return Math.min(width, height) * 0.3;
            return 132;
          })
          .strength((d) => {
            if (d.linkType === 'constellation') return 0.14;
            if (d.linkType === 'project-hub') return 0.38;
            return 0.28;
          })
      )
      .force(
        'charge',
        d3.forceManyBody<SimNode>().strength((d) => {
          if (d.nodeType === 'project') return mode === 'project' ? -520 : -340;
          return mode === 'project' ? -240 : -155;
        })
      )
      .force(
        'x',
        d3
          .forceX<SimNode>((d) => d.targetX)
          .strength((d) => (d.nodeType === 'project' ? 0.16 : mode === 'project' ? 0.25 : 0.22))
      )
      .force(
        'y',
        d3
          .forceY<SimNode>((d) => d.targetY)
          .strength((d) => (d.nodeType === 'project' ? 0.16 : mode === 'project' ? 0.25 : 0.22))
      )
      .force(
        'collide',
        d3
          .forceCollide<SimNode>()
          .radius((d) => (d.nodeType === 'project' ? (mode === 'project' ? 105 : 88) : d.radius + 26))
          .iterations(3)
      )
      .alphaDecay(0.045);

    // Drag interactions with click disambiguation
    let dragDistance = 0;
    let isDragging = false;

    const drag = d3
      .drag<SVGGElement, SimNode>()
      .on('start', (event, d) => {
        dragDistance = 0;
        isDragging = false;
        if (!event.active) simulation.alphaTarget(0.24).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        dragDistance += Math.hypot(event.dx, event.dy);
        if (dragDistance > 4) {
          isDragging = true;
          callbacksRef.current.onHoverNode(null);
        }
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        // Keep central hub fixed in project mode, release all other nodes smoothly
        if (!(mode === 'project' && d.nodeType === 'project')) {
          d.fx = null;
          d.fy = null;
        }
        if (!isDragging) {
          if (d.nodeType === 'skill') {
            callbacksRef.current.onSkillClick(d.entityId);
          } else {
            callbacksRef.current.onProjectClick(d.entityId);
          }
        }
        isDragging = false;
      });

    nodeSelection.call(drag);

    // Hover interactions
    nodeSelection
      .on('mouseenter', (event: MouseEvent, d) => {
        if (isDragging) return;
        setHoveredNodeId(d.id);
        callbacksRef.current.onHoverNode({
          type: d.nodeType,
          id: d.entityId,
          x: event.clientX,
          y: event.clientY,
        });
      })
      .on('mousemove', (event: MouseEvent, d) => {
        if (isDragging) return;
        callbacksRef.current.onHoverNode({
          type: d.nodeType,
          id: d.entityId,
          x: event.clientX,
          y: event.clientY,
        });
      })
      .on('mouseleave', () => {
        setHoveredNodeId(null);
        callbacksRef.current.onHoverNode(null);
      });

    simulation.on('tick', () => {
      nodes.forEach((n) => {
        if (typeof n.x === 'number' && typeof n.y === 'number') {
          positionCacheRef.current.set(n.id, { x: n.x, y: n.y });
        }
      });

      linkSelection.attr('d', (d) => {
        const s = d.source as SimNode;
        const t = d.target as SimNode;
        const sx = s.x ?? 0;
        const sy = s.y ?? 0;
        const tx = t.x ?? 0;
        const ty = t.y ?? 0;

        if (d.linkType === 'branch') {
          const mx = (sx + tx) / 2;
          const my = (sy + ty) / 2;
          const dx = tx - sx;
          const dy = ty - sy;
          const curveOffset = 0.08;
          const cx = mx - dy * curveOffset;
          const cy = my + dx * curveOffset;
          return `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`;
        }

        return `M ${sx} ${sy} L ${tx} ${ty}`;
      });

      nodeSelection.attr('transform', (d) => `translate(${d.x ?? 0}, ${d.y ?? 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [graphData, dimensions, mode, categories, skills, expandedSkillIds, selectedEntity, activeCategoryFilter]);

  // Lightweight visual highlight update (hover / category filter / external hover) without restarting physics
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const svg = d3.select(svgEl);

    const activeHoverId =
      externalHoveredSkillId ? `skill:${externalHoveredSkillId}` : hoveredNodeId;

    const connectedNodeIds = new Set<string>();
    if (activeHoverId) {
      connectedNodeIds.add(activeHoverId);
      svg.selectAll<SVGPathElement, SimLink>('g.links path').each((l) => {
        const sid = typeof l.source === 'string' ? l.source : l.source.id;
        const tid = typeof l.target === 'string' ? l.target : l.target.id;
        if (sid === activeHoverId) connectedNodeIds.add(tid);
        if (tid === activeHoverId) connectedNodeIds.add(sid);
      });
    }

    svg.selectAll<SVGGElement, SimNode>('g.node').each(function (d) {
      const g = d3.select(this);
      let opacity = 1;

      if (activeCategoryFilter && d.nodeType === 'skill' && d.categoryId !== activeCategoryFilter) {
        opacity = 0.16;
      }

      if (activeHoverId && !connectedNodeIds.has(d.id)) {
        opacity = Math.min(opacity, 0.25);
      }

      g.transition().duration(140).style('opacity', opacity);

      if (d.nodeType === 'skill') {
        const isHovered = activeHoverId === d.id;
        g.select('circle.skill-circle')
          .transition()
          .duration(140)
          .attr('r', isHovered ? d.radius + 2.5 : d.radius);
      }
    });

    svg.selectAll<SVGPathElement, SimLink>('g.links path').each(function (l) {
      const path = d3.select(this);
      const sid = typeof l.source === 'string' ? l.source : l.source.id;
      const tid = typeof l.target === 'string' ? l.target : l.target.id;
      const isConnected = activeHoverId ? sid === activeHoverId || tid === activeHoverId : false;

      let strokeOpacity = l.linkType === 'constellation' ? 0.7 : 0.6;
      let strokeWidth = l.linkType === 'constellation' ? 1 : 1.75;

      if (activeHoverId) {
        strokeOpacity = isConnected ? 0.95 : 0.1;
        strokeWidth = isConnected ? (l.linkType === 'constellation' ? 1.5 : 2.6) : strokeWidth;
      } else if (activeCategoryFilter && l.linkType === 'constellation') {
        const sourceNode = l.source as SimNode;
        if (sourceNode.categoryId && sourceNode.categoryId !== activeCategoryFilter) {
          strokeOpacity = 0.12;
        }
      }

      path
        .transition()
        .duration(140)
        .attr('stroke-opacity', strokeOpacity)
        .attr('stroke-width', strokeWidth);
    });
  }, [hoveredNodeId, externalHoveredSkillId, activeCategoryFilter]);

  const handleZoom = (factor: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(220)
      .call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const handleResetView = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(260)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[540px] bg-[#FAFAFA] editorial-grid-bg overflow-hidden select-none"
    >
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="block w-full h-full"
        role="img"
        aria-label={
          mode === 'constellation'
            ? 'Interactive skills constellation graph grouped by category'
            : 'Interactive project-filtered skills subgraph'
        }
      />

      {/* Bottom-left Graph Controls HUD */}
      <div className="absolute bottom-4 left-4 flex items-center gap-2 z-10">
        <div className="flex items-center bg-white border border-[#E5E7EB] rounded-lg shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => handleZoom(1.22)}
            aria-label="Zoom in"
            title="Zoom in"
            className="p-2 text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-[#E5E7EB]" />
          <button
            type="button"
            onClick={() => handleZoom(0.82)}
            aria-label="Zoom out"
            title="Zoom out"
            className="p-2 text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-[#E5E7EB]" />
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset zoom and position"
            title="Reset view"
            className="p-2 text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {mode === 'constellation' && (
          <button
            type="button"
            onClick={onToggleExpandAll}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              allExpanded
                ? 'bg-[#111827] text-white border-[#111827] hover:bg-[#1F2937]'
                : 'bg-white text-[#111827] border-[#E5E7EB] hover:bg-[#F3F4F6]'
            }`}
          >
            {allExpanded ? (
              <>
                <Layers className="w-3.5 h-3.5" />
                <span>Collapse branches</span>
              </>
            ) : (
              <>
                <GitBranch className="w-3.5 h-3.5" />
                <span>Branch all projects</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Bottom-right subtle interaction legend */}
      <div className="hidden sm:flex items-center gap-3 absolute bottom-4 right-4 px-3 py-1.5 bg-white/90 backdrop-blur-xs border border-[#E5E7EB] rounded-lg text-[11px] text-[#6B7280] z-10 pointer-events-none">
        {mode === 'constellation' ? (
          <span>Click skill to branch projects</span>
        ) : (
          <span>Click any node for details</span>
        )}
        <span aria-hidden="true">·</span>
        <span>Drag nodes</span>
        <span aria-hidden="true">·</span>
        <span>Scroll to zoom</span>
      </div>
    </div>
  );
};
