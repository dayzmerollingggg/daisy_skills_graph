import React, { useEffect } from 'react';
import { ArrowUpRight, BookOpen, ExternalLink, Filter, X } from 'lucide-react';
import type {
  CategoryDefinition,
  CategoryId,
  Project,
  SelectedEntity,
  Skill,
  ViewMode,
} from '../types/portfolio';
import { getProjectsForSkill, getSkillsForProject } from '../utils/portfolioHelpers';

interface DetailDrawerProps {
  selectedEntity: SelectedEntity;
  skills: Skill[];
  projects: Project[];
  categories: CategoryDefinition[];
  currentView: ViewMode;
  onClose: () => void;
  onSelectSkill: (skillId: string) => void;
  onSelectProject: (projectId: string) => void;
  onIsolateProject: (projectId: string) => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  selectedEntity,
  skills,
  projects,
  categories,
  currentView,
  onClose,
  onSelectSkill,
  onSelectProject,
  onIsolateProject,
}) => {
  useEffect(() => {
    if (!selectedEntity) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedEntity, onClose]);

  if (!selectedEntity) return null;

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

  const isSkill = selectedEntity.type === 'skill';
  const skill = isSkill ? skills.find((s) => s.id === selectedEntity.id) : undefined;
  const project = !isSkill ? projects.find((p) => p.id === selectedEntity.id) : undefined;

  if (!skill && !project) return null;

  return (
    <>
      {/* Subtle mobile backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#111827]/15 z-30 lg:hidden"
        aria-hidden="true"
      />

      <aside
        aria-label="Pinned node details"
        className="fixed top-0 right-0 bottom-0 w-full max-w-[420px] bg-white border-l border-[#E5E7EB] shadow-lg z-40 flex flex-col"
      >
        {/* Top Drawer Bar */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-4 shrink-0">
          <div className="text-xs font-mono text-[#6B7280]">
            {isSkill ? 'Skill Dossier' : 'Project Dossier'}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="p-1.5 -mr-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {skill && (
            <>
              <div>
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                    style={{ backgroundColor: categoryMap[skill.categoryId]?.color }}
                  />
                  <span style={{ color: categoryMap[skill.categoryId]?.color }}>
                    {categoryMap[skill.categoryId]?.label}
                  </span>
                  <span className="text-[#D1D5DB]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#6B7280]">
                    {skill.applications.length}{' '}
                    {skill.applications.length === 1 ? 'project' : 'projects'}
                  </span>
                </div>

                <h2 className="mt-2.5 text-xl font-semibold tracking-tight text-[#111827]">
                  {skill.name}
                </h2>
                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">{skill.summary}</p>
              </div>

              <div className="pt-5 border-t border-[#E5E7EB]">
                <h3 className="text-xs font-semibold text-[#111827]">
                  Where &amp; how it was applied
                </h3>

                <div className="mt-3 space-y-4">
                  {getProjectsForSkill(skill, projectMap).map(({ project: proj, context }) => (
                    <div
                      key={proj.id}
                      className="p-4 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-[#6B7280]">
                        <span>{proj.dates}</span>
                        <span className="truncate">{proj.organization}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProject(proj.id)}
                        className="mt-1.5 text-left block group"
                      >
                        <div className="text-sm font-semibold text-[#111827] group-hover:underline underline-offset-4 leading-snug">
                          {proj.title}
                        </div>
                      </button>

                      <p className="mt-2 text-xs text-[#374151] leading-relaxed">{context}</p>

                      {proj.publications && proj.publications.length > 0 && (
                        <div className="mt-2.5 pt-2.5 border-t border-[#E5E7EB] text-xs text-[#059669]">
                          {proj.publications.map((p) => `${p.venue} (${p.status})`).join(' · ')}
                        </div>
                      )}

                      <div className="mt-3 pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectProject(proj.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#111827] hover:underline underline-offset-4"
                        >
                          <span>View project</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onIsolateProject(proj.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
                        >
                          <Filter className="w-3 h-3" />
                          <span>Isolate subgraph</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {project && (
            <>
              <div>
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#6B7280]">
                  <span>{project.dates}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.organization}</span>
                </div>

                <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#111827] leading-snug">
                  {project.title}
                </h2>
                <p className="mt-1.5 text-xs font-medium text-[#4B5563]">{project.role}</p>

                <p className="mt-4 text-sm text-[#374151] leading-relaxed">{project.summary}</p>

                {currentView !== 'project' && (
                  <button
                    type="button"
                    onClick={() => onIsolateProject(project.id)}
                    className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#111827] rounded-md hover:bg-[#1F2937] transition-colors"
                  >
                    <Filter className="w-3.5 h-3.5" />
                    <span>Isolate in Project View</span>
                  </button>
                )}
              </div>

              {/* Outcomes */}
              <div className="pt-5 border-t border-[#E5E7EB]">
                <h3 className="text-xs font-semibold text-[#111827]">Key Outcomes</h3>
                <ul className="mt-3 space-y-2.5">
                  {project.outcomes.map((outcome, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-[#374151] leading-relaxed flex items-start gap-2.5"
                    >
                      <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF] mt-0.5">
                        0{idx + 1}
                      </span>
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Publications */}
              {project.publications && project.publications.length > 0 && (
                <div className="pt-5 border-t border-[#E5E7EB]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                    <BookOpen className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Publications</span>
                  </div>
                  <div className="mt-3 space-y-3">
                    {project.publications.map((pub) => (
                      <div
                        key={pub.venue}
                        className="p-3.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA]"
                      >
                        <div className="text-xs font-semibold text-[#111827]">{pub.title}</div>
                        <div className="mt-1 text-xs text-[#4B5563]">
                          {pub.venue} <span aria-hidden="true">·</span> {pub.role}
                        </div>
                        <div className="mt-1 text-[11px] font-medium text-[#059669]">
                          {pub.status}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Applied Skills */}
              <div className="pt-5 border-t border-[#E5E7EB]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#111827]">Applied Skills</h3>
                  <span className="text-xs font-mono tabular-nums text-[#6B7280]">
                    {getSkillsForProject(skills, project.id).length} total
                  </span>
                </div>

                <div className="mt-3 divide-y divide-[#F3F4F6] border-t border-b border-[#F3F4F6]">
                  {getSkillsForProject(skills, project.id).map(({ skill: s, context }) => {
                    const cat = categoryMap[s.categoryId];
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectSkill(s.id)}
                        className="w-full text-left py-2.5 hover:bg-[#FAFAFA] transition-colors flex items-start gap-2.5"
                      >
                        <span
                          className="w-2 h-2 rounded-[2px] mt-1.5 shrink-0"
                          style={{ backgroundColor: cat?.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium text-[#111827]">{s.name}</div>
                          <div className="text-xs text-[#6B7280] leading-snug mt-0.5">
                            {context}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Links */}
              {project.links && project.links.length > 0 && (
                <div className="pt-5 border-t border-[#E5E7EB]">
                  <h3 className="text-xs font-semibold text-[#111827]">Links</h3>
                  <div className="mt-2.5 flex flex-wrap gap-3">
                    {project.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111827] hover:underline underline-offset-4"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#6B7280]" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
};
