import React from 'react';
import type {
  CategoryDefinition,
  CategoryId,
  HoverPreview,
  Project,
  Skill,
} from '../types/portfolio';
import { getProjectsForSkill, getSkillsForProject } from '../utils/portfolioHelpers';

interface FloatingTooltipProps {
  preview: HoverPreview | null;
  skills: Skill[];
  projects: Project[];
  categories: CategoryDefinition[];
}

export const FloatingTooltip: React.FC<FloatingTooltipProps> = ({
  preview,
  skills,
  projects,
  categories,
}) => {
  if (!preview) return null;

  const categoryMap = categories.reduce(
    (acc, cat) => {
      acc[cat.id] = cat;
      return acc;
    },
    {} as Record<CategoryId, CategoryDefinition>
  );

  const projectMap = projects.reduce(
    (acc, proj) => {
      acc[proj.id] = proj;
      return acc;
    },
    {} as Record<string, Project>
  );

  const tooltipWidth = 316;
  const estimatedHeight = 220;
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 900;

  let left = preview.x + 18;
  let top = preview.y + 16;

  if (left + tooltipWidth > viewportWidth - 16) {
    left = Math.max(16, preview.x - tooltipWidth - 18);
  }
  if (top + estimatedHeight > viewportHeight - 16) {
    top = Math.max(16, preview.y - estimatedHeight - 12);
  }

  if (preview.type === 'skill') {
    const skill = skills.find((s) => s.id === preview.id);
    if (!skill) return null;
    const category = categoryMap[skill.categoryId];
    const appliedProjects = getProjectsForSkill(skill, projectMap);

    return (
      <div
        role="tooltip"
        style={{
          transform: `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`,
          width: `${tooltipWidth}px`,
        }}
        className="fixed top-0 left-0 z-50 pointer-events-none bg-white border border-[#E5E7EB] rounded-lg shadow-md p-4 transition-opacity duration-100"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#111827] leading-snug">{skill.name}</h3>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#6B7280]">
              <span
                className="w-2 h-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: category?.color }}
              />
              <span style={{ color: category?.color }} className="font-medium">
                {category?.label}
              </span>
            </div>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-[#6B7280] shrink-0 pt-0.5">
            {appliedProjects.length} {appliedProjects.length === 1 ? 'project' : 'projects'}
          </span>
        </div>

        <ul className="mt-3 pt-3 border-t border-[#F3F4F6] space-y-2">
          {appliedProjects.map(({ project, context }) => (
            <li key={project.id} className="text-xs leading-snug">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-[#111827]">{project.shortTitle}</span>
                <span className="text-[11px] font-mono tabular-nums text-[#9CA3AF] shrink-0">
                  {project.dates}
                </span>
              </div>
              <p className="text-[#4B5563] mt-0.5">{context}</p>
            </li>
          ))}
        </ul>

        <div className="mt-3 pt-2 border-t border-[#F3F4F6] text-[11px] text-[#9CA3AF]">
          Click node to branch projects &amp; pin details
        </div>
      </div>
    );
  }

  const project = projects.find((p) => p.id === preview.id);
  if (!project) return null;
  const appliedSkills = getSkillsForProject(skills, project.id);

  return (
    <div
      role="tooltip"
      style={{
        transform: `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`,
        width: `${tooltipWidth}px`,
      }}
      className="fixed top-0 left-0 z-50 pointer-events-none bg-white border border-[#E5E7EB] rounded-lg shadow-md p-4 transition-opacity duration-100"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#6B7280]">
        <span>{project.dates}</span>
        <span className="truncate">{project.organization}</span>
      </div>

      <h3 className="mt-1.5 text-sm font-semibold text-[#111827] leading-snug">{project.title}</h3>
      <p className="mt-0.5 text-xs text-[#6B7280]">{project.role}</p>

      <ul className="mt-3 pt-3 border-t border-[#F3F4F6] space-y-1.5">
        {project.outcomes.slice(0, 3).map((outcome, index) => (
          <li key={index} className="text-xs text-[#374151] leading-snug flex items-start gap-2">
            <span className="text-[#9CA3AF] select-none">·</span>
            <span>{outcome}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 pt-2 border-t border-[#F3F4F6] flex items-center justify-between text-[11px] text-[#9CA3AF]">
        <span className="font-mono tabular-nums">{appliedSkills.length} linked skills</span>
        <span>Click to pin full dossier</span>
      </div>
    </div>
  );
};
