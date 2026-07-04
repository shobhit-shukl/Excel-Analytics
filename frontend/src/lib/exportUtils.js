import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

/* ------------------------------------------------------------------ PNG */

/**
 * Export the first SVG inside a container (a Recharts chart) as a PNG.
 * Serializes the SVG, draws it onto a 2x canvas over a solid background.
 */
export function exportChartPNG(container, filename = 'chart') {
  return new Promise((resolve, reject) => {
    const svg = container?.querySelector('svg');
    if (!svg) return reject(new Error('No chart SVG found to export'));

    const rect = svg.getBoundingClientRect();
    const clone = svg.cloneNode(true);
    clone.setAttribute('width', rect.width);
    clone.setAttribute('height', rect.height);

    // Inline CSS-variable-driven colors so they survive serialization
    const styles = getComputedStyle(document.documentElement);
    const inlined = new XMLSerializer()
      .serializeToString(clone)
      .replaceAll('var(--chart-grid)', styles.getPropertyValue('--chart-grid').trim() || '#e1e0d9')
      .replaceAll('var(--chart-axis)', styles.getPropertyValue('--chart-axis').trim() || '#898781')
      .replaceAll('hsl(var(--card))', document.documentElement.classList.contains('dark') ? '#1a1a19' : '#fcfcfb');

    const blob = new Blob([inlined], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = rect.width * 2;
      canvas.height = rect.height * 2;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#1a1a19' : '#fcfcfb';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((png) => {
        saveAs(png, `${filename}.png`);
        resolve();
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not rasterize chart'));
    };
    img.src = url;
  });
}

/* ---------------------------------------------------------- Excel / CSV */

/** Export rows as an .xlsx workbook. */
export function exportExcel(rows, filename = 'data') {
  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Data');
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

/** Export rows as CSV. */
export function exportCSV(rows, filename = 'data') {
  const sheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(sheet);
  saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${filename}.csv`);
}

/* ------------------------------------------------------------------ PDF */

/**
 * Build a full PDF report: scores, executive summary, key findings,
 * insights, risks, opportunities, recommendations and top records.
 */
export function exportPDFReport({ fileName, insights, analytics }) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 18;

  const heading = (text) => {
    if (y > 260) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30);
    doc.text(text, margin, y);
    y += 7;
  };

  const paragraph = (text) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(60);
    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
    for (const line of lines) {
      if (y > 280) {
        doc.addPage();
        y = 18;
      }
      doc.text(line, margin, y);
      y += 5;
    }
    y += 2;
  };

  const bullets = (items) => items.forEach((item) => paragraph(`•  ${item}`));

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(20);
  doc.text('Analytics Report', margin, y);
  y += 8;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(110);
  doc.text(`${fileName} — generated ${new Date().toLocaleString()}`, margin, y);
  y += 10;

  // Scores table
  if (insights?.scores) {
    autoTable(doc, {
      startY: y,
      head: [['Business Health', 'Performance', 'Data Quality']],
      body: [[`${insights.scores.businessHealth}/100`, `${insights.scores.performance}/100`, `${insights.scores.dataQuality}/100`]],
      theme: 'grid',
      headStyles: { fillColor: [42, 120, 214] },
      margin: { left: margin, right: margin },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  const c = insights?.conclusion || {};
  if (c.executiveSummary) {
    heading('Executive Summary');
    paragraph(c.executiveSummary);
  }
  if (c.keyFindings?.length) {
    heading('Key Findings');
    bullets(c.keyFindings);
  }
  if (c.businessInsights?.length) {
    heading('Business Insights');
    bullets(c.businessInsights);
  }
  if (c.riskFactors?.length) {
    heading('Risk Factors');
    bullets(c.riskFactors);
  }
  if (c.growthOpportunities?.length) {
    heading('Growth Opportunities');
    bullets(c.growthOpportunities);
  }
  if (c.recommendations?.length) {
    heading('Recommendations');
    bullets(c.recommendations);
  }
  if (c.finalConclusion) {
    heading('Final Conclusion');
    paragraph(c.finalConclusion);
  }

  // Numeric statistics table
  if (analytics?.numericStats?.length) {
    heading('Column Statistics');
    autoTable(doc, {
      startY: y,
      head: [['Column', 'Mean', 'Median', 'Min', 'Max', 'Std Dev', 'Outliers']],
      body: analytics.numericStats.map((s) => [s.column, s.mean, s.median, s.min, s.max, s.stdDev, s.outlierCount]),
      theme: 'striped',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [42, 120, 214] },
      margin: { left: margin, right: margin },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // Top records table
  if (analytics?.topRecords?.length) {
    heading('Top 10 Records');
    const cols = Object.keys(analytics.topRecords[0]).slice(0, 7);
    autoTable(doc, {
      startY: y,
      head: [cols],
      body: analytics.topRecords.map((r) => cols.map((col) => String(r[col] ?? ''))),
      theme: 'striped',
      styles: { fontSize: 7 },
      headStyles: { fillColor: [42, 120, 214] },
      margin: { left: margin, right: margin },
    });
  }

  doc.save(`${fileName}-report.pdf`);
}
