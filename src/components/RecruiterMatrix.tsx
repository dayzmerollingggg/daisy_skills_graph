import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Search, X } from 'lucide-react';
import type {
  CategoryDefinition,
  CategoryId,
  Project,
  SelectedEntity,
  Skill,
} from '../types/portfolio';

interface RecruiterMatrixProps {
  skills: Skill[];
  projects: Project[];
  categories: CategoryDefinition[];
  selectedEntity: SelectedEntity;
  onSelectSkill: (skillId: string) => void;
  onSelectProject: (projectId: string) => void;
  onIsolateProject: (projectId: string) => void;
}

export const RecruiterMatrix: React.FC<RecruiterMatrixProps> = ({
  skills,
  projects,
  categories,
  selectedEntity,
  onSelectSkill,
  onSelectProject,
  onIsolateProject,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('all');

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSkills = useMemo(() => {
    return skills.filter((skill) => {
      if (activeCategory !== 'all' && skill.categoryId !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;

      if (skill.name.toLowerCase().includes(normalizedQuery)) return true;
      if (skill.summary.toLowerCase().includes(normalizedQuery)) return true;

      return skill.applications.some((app) => {
        const proj = projectMap.get(app.projectId);
        return (
          app.context.toLowerCase().includes(normalizedQuery) ||
          proj?.title.toLowerCase().includes(normalizedQuery) ||
          proj?.organization.toLowerCase().includes(normalizedQuery)
        );
      });
    });
  }, [skills, activeCategory, normalizedQuery, projectMap]);

  const groupedSkills = useMemo(() => {
    return categories
      .map((category) => ({
        category,
        items: filteredSkills.filter((skill) => skill.categoryId === category.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, filteredSkills]);

  return (
    <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Top 4-column Project Index for rapid recruiter scanning */}
      <section aria-labelledby="projects-overview-heading">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#E5E7EB]">
          <div>
            <h2
              id="projects-overview-heading"
              className="text-lg font-semibold tracking-tight text-[#111827]"
            >
              Research &amp; Leadership Projects
            </h2>
            <p className="text-sm text-[#6B7280] mt-0.5">
              Select any project to inspect full outcomes or isolate its skills subgraph.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#6B7280]">
            {projects.length} projects · {skills.length} mapped skills
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {projects.map((project, index) => {
            const count = skills.filter((s) =>
              s.applications.some((a) => a.projectId === project.id)
            ).length;
            const isSelected =
              selectedEntity?.type === 'project' && selectedEntity.id === project.id;

            return (
              <div
                key={project.id}
                className={`bg-white border rounded-lg p-5 flex flex-col justify-between transition-colors ${
                  isSelected
                    ? 'border-[#111827] ring-1 ring-[#111827]'
                    : 'border-[#E5E7EB] hover:border-[#9CA3AF]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-[#6B7280]">
                    <span>0{index + 1}</span>
                    <span>{project.dates}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectProject(project.id)}
                    className="mt-2.5 text-left block w-full group"
                  >
                    <h3 className="text-[15px] font-semibold text-[#111827] leading-snug group-hover:underline underline-offset-4">
                      {project.title}
                    </h3>
                  </button>
                  <div className="mt-1.5 text-xs text-[#6B7280]">
                    {project.organization}
                  </div>
                  <p className="mt-3 text-xs text-[#4B5563] leading-relaxed line-clamp-3">
                    {project.summary}
                  </p>
                  {project.publications && project.publications.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#F3F4F6] text-xs text-[#059669] font-medium">
                      {project.publications.map((p) => p.venue).join(' · ')}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#F3F4F6] flex items-center justify-between gap-2">
                  <span className="text-xs font-mono tabular-nums text-[#6B7280]">
                    {count} skills
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onIsolateProject(project.id)}
                      className="text-xs font-medium text-[#4B5563] hover:text-[#111827] transition-colors whitespace-nowrap shrink-0"
                    >
                      Graph
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id)}
                      className="inline-flex items-center gap-0.5 text-xs font-medium text-[#111827] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Skills × Projects Matrix Section */}
      <section aria-labelledby="skills-matrix-heading">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
          <div>
            <h2
              id="skills-matrix-heading"
              className="text-lg font-semibold tracking-tight text-[#111827]"
            >
              Skills &amp; Project Application Matrix
            </h2>
            <p className="text-sm text-[#6B7280] mt-0.5">
              Keyword-searchable breakdown of technical, neuroimaging, hardware, and leadership capabilities.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter skills, tools, or venues..."
                aria-label="Filter skills, tools, or venues"
                className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827] transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111827]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Category Filter Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by skill category">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              activeCategory === 'all'
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:text-[#111827] hover:border-[#D1D5DB]'
            }`}
          >
            All Categories ({skills.length})
          </button>
          {categories.map((cat) => {
            const count = skills.filter((s) => s.categoryId === cat.id).length;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(isActive ? 'all' : cat.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:text-[#111827] hover:border-[#D1D5DB]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.label}</span>
                <span className={`font-mono tabular-nums ${isActive ? 'text-[#D1D5DB]' : 'text-[#9CA3AF]'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Structured Cross-Matrix Table */}
        <div className="mt-5 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          {groupedSkills.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-[#111827]">No matching skills found</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Try clearing the search query or selecting all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveCategory('all');
                }}
                className="mt-4 px-3.5 py-2 text-xs font-medium bg-[#111827] text-white rounded-md hover:bg-[#1F2937] transition-colors"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left min-w-[820px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA]">
                    <th className="py-3.5 px-5 text-xs font-semibold text-[#111827] w-[240px]">
                      Skill
                    </th>
                    <th className="py-3.5 px-3 text-xs font-semibold text-[#6B7280] text-center w-[72px]">
                      Count
                    </th>
                    {projects.map((project) => (
                      <th key={project.id} className="py-3.5 px-4 text-xs font-semibold text-[#111827]">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project.id)}
                          className="text-left group"
                        >
                          <div className="group-hover:underline underline-offset-4">
                            {project.shortTitle}
                          </div>
                          <div className="text-[11px] font-mono font-normal tabular-nums text-[#6B7280] mt-0.5">
                            {project.dates}
                          </div>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {groupedSkills.map(({ category, items }) => (
                    <React.Fragment key={category.id}>
                      <tr className="bg-[#FAFAFA]/80 border-t border-b border-[#E5E7EB]">
                        <td colSpan={projects.length + 2} className="py-2.5 px-5">
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                                style={{ backgroundColor: category.color }}
                              />
                              <span className="text-xs font-semibold text-[#111827]">
                                {category.label}
                              </span>
                              <span className="text-xs text-[#6B7280] hidden md:inline">
                                — {category.description}
                              </span>
                            </div>
                            <span className="text-xs font-mono tabular-nums text-[#6B7280] shrink-0">
                              {items.length} {items.length === 1 ? 'skill' : 'skills'}
                            </span>
                          </div>
                        </td>
                      </tr>

                      {items.map((skill) => {
                        const isSelected =
                          selectedEntity?.type === 'skill' && selectedEntity.id === skill.id;
                        return (
                          <tr
                            key={skill.id}
                            onClick={() => onSelectSkill(skill.id)}
                            className={`border-b border-[#F3F4F6] transition-colors cursor-pointer ${
                              isSelected ? 'bg-[#F3F4F6]/80' : 'hover:bg-[#FAFAFA]'
                            }`}
                          >
                            <td className="py-3.5 px-5 align-top">
                              <div className="text-sm font-medium text-[#111827]">
                                {skill.name}
                              </div>
                              <div className="text-xs text-[#6B7280] mt-0.5 line-clamp-1">
                                {skill.summary}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-top text-center">
                              <span className="text-xs font-mono tabular-nums font-medium text-[#4B5563]">
                                {skill.applications.length}
                              </span>
                            </td>

                            {projects.map((project) => {
                              const app = skill.applications.find(
                                (a) => a.projectId === project.id
                              );
                              return (
                                <td key={project.id} className="py-3.5 px-4 align-top">
                                  {app ? (
                                    <div className="flex items-start gap-2">
                                      <Check
                                        className="w-3.5 h-3.5 mt-0.5 shrink-0"
                                        style={{ color: category.color }}
                                      />
                                      <span className="text-xs text-[#374151] leading-snug">
                                        {app.context}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-[#D1D5DB] select-none">—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
