import React from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import type {
  CategoryDefinition,
  CategoryId,
  Project,
  SelectedEntity,
  Skill,
} from '../types/portfolio';
import { getSkillsForProject } from '../utils/portfolioHelpers';

interface ProjectSideCardProps {
  project: Project;
  skills: Skill[];
  categories: CategoryDefinition[];
  selectedEntity: SelectedEntity;
  onSelectSkill: (skillId: string) => void;
  onSelectProject: (projectId: string) => void;
  onHoverSkill: (skillId: string | null) => void;
}

export const ProjectSideCard: React.FC<ProjectSideCardProps> = ({
  project,
  skills,
  categories,
  selectedEntity,
  onSelectSkill,
  onSelectProject,
  onHoverSkill,
}) => {
  const categoryMap = React.useMemo(() => {
    const map = new Map<CategoryId, CategoryDefinition>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const appliedSkills = React.useMemo(
    () => getSkillsForProject(skills, project.id),
    [skills, project.id]
  );

  const groupedSkills = React.useMemo(() => {
    return categories
      .map((cat) => ({
        category: cat,
        items: appliedSkills.filter((entry) => entry.skill.categoryId === cat.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, appliedSkills]);

  return (
    <aside className="w-full lg:w-[370px] xl:w-[396px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col lg:h-full overflow-y-auto">
      <div className="p-6 border-b border-[#E5E7EB]">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] font-mono tabular-nums">
          <span>{project.dates}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{project.organization}</span>
        </div>

        <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-[#111827] leading-snug">
          {project.title}
        </h2>

        <p className="mt-1.5 text-xs font-medium text-[#4B5563]">{project.role}</p>

        <p className="mt-4 text-sm text-[#374151] leading-relaxed">{project.summary}</p>

        {project.publications && project.publications.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#111827]">
              <BookOpen className="w-3.5 h-3.5 text-[#059669]" />
              <span>Publications</span>
            </div>
            <ul className="mt-2.5 space-y-2">
              {project.publications.map((pub) => (
                <li key={pub.venue} className="text-xs leading-relaxed">
                  <div className="font-medium text-[#111827]">{pub.venue}</div>
                  <div className="text-[#6B7280]">
                    {pub.role} <span aria-hidden="true">·</span> {pub.status}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <span className="text-xs font-mono tabular-nums text-[#6B7280]">
            {appliedSkills.length} applied skills
          </span>
          <button
            type="button"
            onClick={() => onSelectProject(project.id)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#111827] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            <span>Open full dossier</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-6 space-y-5 flex-1">
        <div className="text-xs font-medium text-[#6B7280]">
          Skills isolated in this subgraph
        </div>

        {groupedSkills.map(({ category, items }) => {
          const catDef = categoryMap.get(category.id);
          return (
            <div key={category.id}>
              <div className="flex items-center gap-2 text-xs font-medium text-[#111827] mb-2">
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: catDef?.color }}
                />
                <span>{category.label}</span>
                <span className="text-[#9CA3AF] font-mono tabular-nums">({items.length})</span>
              </div>

              <div className="divide-y divide-[#F3F4F6] border-t border-b border-[#F3F4F6]">
                {items.map(({ skill, context }) => {
                  const isSelected =
                    selectedEntity?.type === 'skill' && selectedEntity.id === skill.id;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => onSelectSkill(skill.id)}
                      onMouseEnter={() => onHoverSkill(skill.id)}
                      onMouseLeave={() => onHoverSkill(null)}
                      className={`w-full text-left py-2.5 px-2 -mx-2 rounded-md transition-colors ${
                        isSelected ? 'bg-[#F3F4F6]' : 'hover:bg-[#FAFAFA]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#111827]">{skill.name}</span>
                        <span className="text-[11px] font-mono tabular-nums text-[#9CA3AF]">
                          {skill.applications.length}{' '}
                          {skill.applications.length === 1 ? 'proj' : 'projs'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B7280] leading-snug line-clamp-2">
                        {context}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
