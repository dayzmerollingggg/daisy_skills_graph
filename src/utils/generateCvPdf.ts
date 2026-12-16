import { jsPDF } from 'jspdf';
import type { PortfolioData } from '../types/portfolio';

/**
 * Generates a clean, single-column, selectable-text ATS-friendly PDF resume
 * directly from src/data/portfolioData.json so the downloadable CV always stays
 * in sync with portfolio updates.
 */
export function downloadCvPdf(data: PortfolioData): void {
  const { profile, categories, projects, skills } = data;

  // If a static custom PDF path is configured in portfolioData.json, download it directly.
  if (profile.cvPdfUrl) {
    const link = document.createElement('a');
    link.href = profile.cvPdfUrl;
    link.download = `${profile.name.replace(/\s+/g, '_')}_CV.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const marginTop = 44;
  const marginBottom = 42;
  const contentWidth = pageWidth - marginX * 2;

  let y = marginTop;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - marginBottom) {
      doc.addPage();
      y = marginTop;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(28);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(17, 24, 39); // #111827
    doc.text(title.toUpperCase(), marginX, y);
    y += 5;
    doc.setDrawColor(209, 213, 219); // #D1D5DB
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 13;
  };

  // --- Header ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(17, 24, 39);
  doc.text(profile.name, marginX, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81); // #374151
  const bioLines = doc.splitTextToSize(profile.bio, contentWidth) as string[];
  doc.text(bioLines, marginX, y);
  y += bioLines.length * 12.5 + 3;

  // Contact line with clickable hyperlinks
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(75, 85, 99); // #4B5563
  const githubDisplay = profile.github.replace(/^https?:\/\//, '');
  const sep = '   |   ';

  let cx = marginX;
  if (profile.location) {
    doc.text(profile.location, cx, y);
    cx += doc.getTextWidth(profile.location);
    doc.text(sep, cx, y);
    cx += doc.getTextWidth(sep);
  }

  doc.setTextColor(37, 99, 235);
  doc.textWithLink(profile.email, cx, y, { url: `mailto:${profile.email}` });
  cx += doc.getTextWidth(profile.email);

  doc.setTextColor(75, 85, 99);
  doc.text(sep, cx, y);
  cx += doc.getTextWidth(sep);

  doc.setTextColor(37, 99, 235);
  doc.textWithLink(githubDisplay, cx, y, { url: profile.github });
  y += 10;

  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(1);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 6;

  // --- Education ---
  drawSectionHeading('Education');
  ensureSpace(26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text('The University of Texas at Dallas', marginX, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text(profile.location, pageWidth - marginX, y, { align: 'right' });
  y += 12.5;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.2);
  doc.setTextColor(55, 65, 81);
  doc.text(`M.S. Applied Cognition & Neuroscience — ${profile.researchFocus}`, marginX, y);
  y += 12;

  // --- Publications (collected dynamically from projects) ---
  const allPublications = projects.flatMap((project) =>
    (project.publications ?? []).map((pub) => ({ ...pub, projectOrg: project.organization }))
  );

  if (allPublications.length > 0) {
    drawSectionHeading('Publications');
    allPublications.forEach((pub) => {
      const pubLine = `${pub.title} — ${pub.venue} (${pub.role}, ${pub.status})`;
      const wrapped = doc.splitTextToSize(pubLine, contentWidth - 12) as string[];
      ensureSpace(wrapped.length * 12 + 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(17, 24, 39);
      doc.text('•', marginX + 2, y);
      doc.text(wrapped, marginX + 12, y);
      y += wrapped.length * 12 + 3;
    });
  }

  // --- Research & Leadership Experience ---
  drawSectionHeading('Research, Projects & Leadership');
  projects.forEach((project, projIdx) => {
    ensureSpace(44);

    // Title & Dates row
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(17, 24, 39);
    const maxTitleWidth = contentWidth - 90;
    const titleLines = doc.splitTextToSize(project.title, maxTitleWidth) as string[];
    doc.text(titleLines, marginX, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(75, 85, 99);
    doc.text(project.dates, pageWidth - marginX, y, { align: 'right' });
    y += titleLines.length * 12.5;

    // Role & Organization
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(75, 85, 99);
    doc.text(`${project.role}  ·  ${project.organization}`, marginX, y);
    y += 13;

    // Bulleted outcomes
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(31, 41, 55);
    project.outcomes.forEach((outcome) => {
      const bulletLines = doc.splitTextToSize(outcome, contentWidth - 14) as string[];
      ensureSpace(bulletLines.length * 11.8 + 3);
      doc.text('•', marginX + 3, y);
      doc.text(bulletLines, marginX + 14, y);
      y += bulletLines.length * 11.8 + 2.5;
    });

    if (projIdx < projects.length - 1) {
      y += 6;
    }
  });

  // --- Technical & Research Skills ---
  drawSectionHeading('Technical & Research Skills');
  categories.forEach((category) => {
    const categorySkills = skills
      .filter((skill) => skill.categoryId === category.id)
      .map((skill) => skill.name);
    if (categorySkills.length === 0) return;

    const label = `${category.label}: `;
    const skillText = categorySkills.join(', ');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const labelWidth = doc.getTextWidth(label);

    doc.setFont('helvetica', 'normal');
    const firstLineWidth = contentWidth - labelWidth;
    const allWords = skillText.split(', ');
    const lines: string[] = [];
    let currentLine = '';

    allWords.forEach((item, idx) => {
      const token = idx === 0 ? item : `, ${item}`;
      const limit = lines.length === 0 ? firstLineWidth : contentWidth;
      if (doc.getTextWidth(currentLine + token) > limit && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = item;
      } else {
        currentLine += token;
      }
    });
    if (currentLine) lines.push(currentLine);

    ensureSpace(lines.length * 12 + 4);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 24, 39);
    doc.text(label, marginX, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(55, 65, 81);
    lines.forEach((line, idx) => {
      const xPos = idx === 0 ? marginX + labelWidth : marginX;
      doc.text(line, xPos, y + idx * 12);
    });

    y += lines.length * 12 + 4;
  });

  const safeFilename = `${profile.name.replace(/\s+/g, '_')}_CV.pdf`;
  doc.save(safeFilename);
}
