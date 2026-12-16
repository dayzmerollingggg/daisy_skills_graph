import portfolioJson from '../data/portfolioData.json';
import type {
  CategoryDefinition,
  CategoryId,
  PortfolioData,
  Project,
  Skill,
} from '../types/portfolio';

export const portfolioData: PortfolioData = portfolioJson as PortfolioData;

export function getCategoryMap(
  categories: CategoryDefinition[]
): Record<CategoryId, CategoryDefinition> {
  return categories.reduce(
    (acc, category) => {
      acc[category.id] = category;
      return acc;
    },
    {} as Record<CategoryId, CategoryDefinition>
  );
}

export function getProjectMap(projects: Project[]): Record<string, Project> {
  return projects.reduce(
    (acc, project) => {
      acc[project.id] = project;
      return acc;
    },
    {} as Record<string, Project>
  );
}

export function getSkillMap(skills: Skill[]): Record<string, Skill> {
  return skills.reduce(
    (acc, skill) => {
      acc[skill.id] = skill;
      return acc;
    },
    {} as Record<string, Skill>
  );
}

export function getSkillsForProject(
  skills: Skill[],
  projectId: string
): Array<{ skill: Skill; context: string }> {
  const results: Array<{ skill: Skill; context: string }> = [];
  for (const skill of skills) {
    const app = skill.applications.find((item) => item.projectId === projectId);
    if (app) {
      results.push({ skill, context: app.context });
    }
  }
  return results;
}

export function getProjectsForSkill(
  skill: Skill,
  projectMap: Record<string, Project>
): Array<{ project: Project; context: string }> {
  return skill.applications
    .map((app) => {
      const project = projectMap[app.projectId];
      if (!project) return null;
      return { project, context: app.context };
    })
    .filter((entry): entry is { project: Project; context: string } => entry !== null);
}
