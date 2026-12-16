import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Check, Download, Github, Mail } from 'lucide-react';
import type { CategoryId, HoverPreview, SelectedEntity, ViewMode } from './types/portfolio';
import { portfolioData } from './utils/portfolioHelpers';
import { downloadCvPdf } from './utils/generateCvPdf';
import { SkillsGraph } from './components/SkillsGraph';
import { ProjectSideCard } from './components/ProjectSideCard';
import { RecruiterMatrix } from './components/RecruiterMatrix';
import { FloatingTooltip } from './components/FloatingTooltip';
import { DetailDrawer } from './components/DetailDrawer';

const VIEW_TABS: Array<{ id: ViewMode; label: string }> = [
  { id: 'constellation', label: 'Constellation' },
  { id: 'project', label: 'Project Filter' },
  { id: 'matrix', label: 'Recruiter Matrix' },
];

export default function App() {
  const { profile, categories, projects, skills } = portfolioData;

  const [viewMode, setViewMode] = useState<ViewMode>('constellation');
  const [activeProjectId, setActiveProjectId] = useState<string>(projects[0]?.id ?? '');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<CategoryId | null>(null);
  const [expandedSkillIds, setExpandedSkillIds] = useState<string[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity>(null);
  const [hoverPreview, setHoverPreview] = useState<HoverPreview | null>(null);
  const [sideHoveredSkillId, setSideHoveredSkillId] = useState<string | null>(null);
  const [cvDownloaded, setCvDownloaded] = useState(false);
  const cvTimeoutRef = useRef<number | null>(null);

  const handleDownloadCv = useCallback(() => {
    downloadCvPdf(portfolioData);
    setCvDownloaded(true);
    if (cvTimeoutRef.current !== null) {
      window.clearTimeout(cvTimeoutRef.current);
    }
    cvTimeoutRef.current = window.setTimeout(() => {
      setCvDownloaded(false);
    }, 1800);
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const allExpanded = expandedSkillIds.length === skills.length && skills.length > 0;

  const handleSkillClick = useCallback(
    (skillId: string) => {
      setSelectedEntity({ type: 'skill', id: skillId });
      setHoverPreview(null);
      if (viewMode === 'constellation') {
        setExpandedSkillIds((prev) =>
          prev.includes(skillId) ? prev : [...prev, skillId]
        );
      }
    },
    [viewMode]
  );

  const handleProjectClick = useCallback((projectId: string) => {
    setSelectedEntity({ type: 'project', id: projectId });
    setHoverPreview(null);
  }, []);

  const handleIsolateProject = useCallback((projectId: string) => {
    setActiveProjectId(projectId);
    setViewMode('project');
    setActiveCategoryFilter(null);
    setHoverPreview(null);
  }, []);

  const handleToggleExpandAll = useCallback(() => {
    setExpandedSkillIds((prev) =>
      prev.length === skills.length ? [] : skills.map((s) => s.id)
    );
  }, [skills]);

  const handleViewChange = useCallback((nextView: ViewMode) => {
    setViewMode(nextView);
    setHoverPreview(null);
    setSideHoveredSkillId(null);
    if (nextView !== 'constellation') {
      setActiveCategoryFilter(null);
    }
  }, []);

  const handleBackgroundClick = useCallback(() => {
    setSelectedEntity(null);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedEntity(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111827]">
      {/* Primary Top Navigation Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-[#E5E7EB]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
          {/* Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleViewChange('constellation');
              setSelectedEntity(null);
            }}
            className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            {profile.name}
          </a>

          {/* Segmented View Switcher */}
          <nav
            aria-label="Portfolio views"
            className="flex items-center p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg"
          >
            {VIEW_TABS.map((tab) => {
              const isActive = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleViewChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-2.5 sm:px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Direct Links & 1-Click CV Download */}
          <div className="hidden md:flex items-center gap-4 text-xs font-medium text-[#4B5563] shrink-0">
            <a
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadCv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-md hover:border-[#111827] hover:bg-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
              title="Download ATS-friendly PDF resume"
            >
              {cvDownloaded ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#059669]" />
                  <span>CV Downloaded</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-[#4B5563]" />
                  <span>Download CV (PDF)</span>
                </>
              )}
            </button>
            <a
              href={`mailto:${profile.email}`}
              className="hidden xl:inline-flex items-center gap-1.5 hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{profile.email}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Editorial Bio & Category Legend Sub-Header */}
      <div className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 min-w-0">
            <p className="text-xs sm:text-[13px] text-[#374151] leading-snug">
              <span className="font-medium text-[#111827]">{profile.affiliation}</span>
              <span className="mx-2 text-[#D1D5DB]" aria-hidden="true">
                |
              </span>
              <span className="text-[#4B5563]">{profile.researchFocus}</span>
            </p>
            {/* Mobile contact & CV links */}
            <div className="flex md:hidden items-center flex-wrap gap-4 text-xs text-[#4B5563] pt-0.5">
              <a
                href={profile.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#111827] underline underline-offset-2"
              >
                <Github className="w-3 h-3" />
                <span>GitHub</span>
              </a>
              <button
                type="button"
                onClick={handleDownloadCv}
                className="inline-flex items-center gap-1 text-[#111827] font-medium underline underline-offset-2"
              >
                {cvDownloaded ? <Check className="w-3 h-3 text-[#059669]" /> : <Download className="w-3 h-3" />}
                <span>{cvDownloaded ? 'CV Downloaded' : 'Download CV (PDF)'}</span>
              </button>
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex items-center gap-1 hover:text-[#111827] underline underline-offset-2"
              >
                <Mail className="w-3 h-3" />
                <span>Email</span>
              </a>
            </div>
          </div>

          {/* Interactive Category Legend (shown on graph views) */}
          {viewMode !== 'matrix' && (
            <div
              className="flex flex-wrap items-center gap-x-4 gap-y-1.5 shrink-0"
              role="group"
              aria-label="Skill category legend"
            >
              {categories.map((cat) => {
                const isSelected = activeCategoryFilter === cat.id;
                const isDimmed = activeCategoryFilter !== null && !isSelected;
                const canToggle = viewMode === 'constellation';
                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={!canToggle}
                    onClick={() =>
                      canToggle &&
                      setActiveCategoryFilter((prev) => (prev === cat.id ? null : cat.id))
                    }
                    className={`inline-flex items-center gap-1.5 text-xs transition-opacity whitespace-nowrap shrink-0 ${
                      canToggle ? 'hover:opacity-100' : 'cursor-default'
                    } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
                    title={
                      canToggle
                        ? isSelected
                          ? `Show all categories`
                          : `Focus ${cat.label}`
                        : cat.label
                    }
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span
                      className={`${
                        isSelected
                          ? 'font-semibold text-[#111827] underline underline-offset-4'
                          : 'text-[#4B5563]'
                      }`}
                    >
                      {cat.label}
                    </span>
                  </button>
                );
              })}

              {viewMode === 'constellation' && expandedSkillIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setExpandedSkillIds([])}
                  className="text-xs font-mono text-[#6B7280] hover:text-[#111827] underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Reset branches ({expandedSkillIds.length})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Project Selector Strip (only in Project-Filtered View) */}
      {viewMode === 'project' && (
        <div className="bg-[#FAFAFA] border-b border-[#E5E7EB]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
            <div className="hidden md:flex items-center gap-2 overflow-x-auto" role="tablist" aria-label="Select project">
              {projects.map((project) => {
                const isActive = project.id === activeProject?.id;
                return (
                  <button
                    key={project.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveProjectId(project.id);
                      setHoverPreview(null);
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#111827] text-white border-[#111827] font-medium'
                        : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:text-[#111827] hover:border-[#D1D5DB]'
                    }`}
                  >
                    <span>{project.shortTitle}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'text-[#D1D5DB]' : 'text-[#9CA3AF]'
                      }`}
                    >
                      {project.dates}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Mobile dropdown selector */}
            <div className="flex md:hidden items-center gap-2 w-full">
              <label htmlFor="project-select-mobile" className="text-xs font-medium text-[#6B7280] shrink-0">
                Project
              </label>
              <select
                id="project-select-mobile"
                value={activeProject?.id ?? ''}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="flex-1 bg-white border border-[#E5E7EB] rounded-md px-3 py-1.5 text-xs text-[#111827]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortTitle} ({p.dates})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {viewMode === 'constellation' && (
          <div className="flex-1 h-[calc(100vh-112px)] min-h-[580px] relative">
            <SkillsGraph
              mode="constellation"
              skills={skills}
              projects={projects}
              categories={categories}
              activeProjectId={activeProject?.id ?? ''}
              activeCategoryFilter={activeCategoryFilter}
              expandedSkillIds={expandedSkillIds}
              selectedEntity={selectedEntity}
              onSkillClick={handleSkillClick}
              onProjectClick={handleProjectClick}
              onBackgroundClick={handleBackgroundClick}
              onHoverNode={setHoverPreview}
              onToggleExpandAll={handleToggleExpandAll}
              allExpanded={allExpanded}
            />
          </div>
        )}

        {viewMode === 'project' && activeProject && (
          <div className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-160px)] min-h-[600px]">
            <ProjectSideCard
              project={activeProject}
              skills={skills}
              categories={categories}
              selectedEntity={selectedEntity}
              onSelectSkill={handleSkillClick}
              onSelectProject={handleProjectClick}
              onHoverSkill={setSideHoveredSkillId}
            />
            <div className="flex-1 min-h-[480px] lg:min-h-0 relative">
              <SkillsGraph
                mode="project"
                skills={skills}
                projects={projects}
                categories={categories}
                activeProjectId={activeProject.id}
                activeCategoryFilter={null}
                expandedSkillIds={[]}
                selectedEntity={selectedEntity}
                externalHoveredSkillId={sideHoveredSkillId}
                onSkillClick={handleSkillClick}
                onProjectClick={handleProjectClick}
                onBackgroundClick={handleBackgroundClick}
                onHoverNode={setHoverPreview}
                onToggleExpandAll={handleToggleExpandAll}
                allExpanded={false}
              />
            </div>
          </div>
        )}

        {viewMode === 'matrix' && (
          <div className="flex-1">
            <RecruiterMatrix
              skills={skills}
              projects={projects}
              categories={categories}
              selectedEntity={selectedEntity}
              onSelectSkill={handleSkillClick}
              onSelectProject={handleProjectClick}
              onIsolateProject={handleIsolateProject}
            />
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white border-t border-[#E5E7EB]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#6B7280]">
          <div>
            {profile.name} <span aria-hidden="true">·</span> UT Dallas
          </div>
          <div className="flex items-center gap-4">
            <a
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111827] transition-colors"
            >
              github.com/dayzmerollingggg
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={`mailto:${profile.email}`}
              className="hover:text-[#111827] transition-colors"
            >
              {profile.email}
            </a>
          </div>
        </div>
      </footer>

      {/* Floating Hover Tooltip */}
      <FloatingTooltip
        preview={hoverPreview}
        skills={skills}
        projects={projects}
        categories={categories}
      />

      {/* Right-hand Pinned Detail Drawer */}
      <DetailDrawer
        selectedEntity={selectedEntity}
        skills={skills}
        projects={projects}
        categories={categories}
        currentView={viewMode}
        onClose={handleCloseDrawer}
        onSelectSkill={handleSkillClick}
        onSelectProject={handleProjectClick}
        onIsolateProject={handleIsolateProject}
      />
    </div>
  );
}
