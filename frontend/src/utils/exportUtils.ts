import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';

export const sanitizeFilename = (title: string, fallback: string = 'omnigen_content'): string => {
  return (
    title
      .replace(/[^a-zA-Z0-9_\- ]+/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .toLowerCase() || fallback
  );
};

export const downloadAsTxt = (title: string, content: string): void => {
  try {
    const filename = `${sanitizeFilename(title)}.txt`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded as ${filename}`);
  } catch (e) {
    toast.error('Failed to download TXT file');
  }
};

export const downloadAsMarkdown = (title: string, content: string): void => {
  try {
    const filename = `${sanitizeFilename(title)}.md`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded as ${filename}`);
  } catch (e) {
    toast.error('Failed to download Markdown file');
  }
};

export const downloadAsPdf = (
  title: string,
  content: string,
  metadata?: { author?: string; toolType?: string; wordCount?: number }
): void => {
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const filename = `${sanitizeFilename(title)}.pdf`;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 18;
    const contentWidth = pageWidth - margin * 2;
    let cursorY = margin;

    // Header Branding
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(99, 102, 241); // Indigo
    doc.text('OMNIGEN AI • SAAS CONTENT STUDIO', margin, cursorY);
    cursorY += 6;

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 8;

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42); // Slate 900
    const titleLines = doc.splitTextToSize(title, contentWidth);
    doc.text(titleLines, margin, cursorY);
    cursorY += titleLines.length * 7 + 4;

    // Metadata Subheader
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // Slate 500
    const dateStr = new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const metaParts = [`Created: ${dateStr}`];
    if (metadata?.toolType) metaParts.push(`Tool: ${metadata.toolType}`);
    if (metadata?.wordCount) metaParts.push(`Words: ${metadata.wordCount}`);
    doc.text(metaParts.join('  •  '), margin, cursorY);
    cursorY += 8;

    // Separator
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 8;

    // Main Body Text
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85); // Slate 700

    const cleanContent = content.replace(/[\u200B-\u200D\uFEFF]/g, '');
    const paragraphs = cleanContent.split('\n');

    for (let p of paragraphs) {
      const trimmed = p.trim();
      if (!trimmed) {
        cursorY += 4;
        continue;
      }

      // Handle Markdown headers
      if (trimmed.startsWith('# ')) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(30, 41, 59);
        const headerText = trimmed.replace(/^#\s+/, '');
        const lines = doc.splitTextToSize(headerText, contentWidth);
        if (cursorY + lines.length * 6 > pageHeight - margin - 10) {
          doc.addPage();
          cursorY = margin;
        }
        doc.text(lines, margin, cursorY);
        cursorY += lines.length * 6 + 3;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(51, 65, 85);
        continue;
      }

      if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(30, 41, 59);
        const headerText = trimmed.replace(/^#{2,3}\s+/, '');
        const lines = doc.splitTextToSize(headerText, contentWidth);
        if (cursorY + lines.length * 5 > pageHeight - margin - 10) {
          doc.addPage();
          cursorY = margin;
        }
        doc.text(lines, margin, cursorY);
        cursorY += lines.length * 5 + 2;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(51, 65, 85);
        continue;
      }

      // Normal paragraph / bullet lines
      const splitLines = doc.splitTextToSize(trimmed, contentWidth);
      for (let line of splitLines) {
        if (cursorY + 5 > pageHeight - margin - 10) {
          doc.addPage();
          cursorY = margin;
        }
        doc.text(line, margin, cursorY);
        cursorY += 5;
      }
      cursorY += 2;
    }

    // Page numbers
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Generated by OmniGen AI • Page ${i} of ${totalPages}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: 'center' }
      );
    }

    doc.save(filename);
    toast.success(`Downloaded as PDF: ${filename}`);
  } catch (e) {
    console.error('PDF generation error:', e);
    toast.error('Failed to generate PDF');
  }
};
