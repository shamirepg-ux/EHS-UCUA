import { jsPDF } from 'jspdf';
import { ObservationRecord, ProjectConfig } from '../types/safety';
import { getImageDimensions, resolveImageToDataUrl } from './imageUtils';

export interface ReportMetadata {
  periodLabel: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
}

async function resolveAllRecordImages(records: ObservationRecord[]) {
  const resolvedMap = new Map<string, string>();
  const urls = new Set<string>();
  for (const r of records) {
    r.beforePhotos.forEach((p) => urls.add(p.dataUrl));
  }
  await Promise.all(
    Array.from(urls).map(async (url) => {
      const dataUrl = await resolveImageToDataUrl(url);
      if (dataUrl) resolvedMap.set(url, dataUrl);
    })
  );
  return resolvedMap;
}

export async function exportReportToWord(
  records: ObservationRecord[],
  config: ProjectConfig,
  meta: ReportMetadata
): Promise<void> {
  const imageMap = await resolveAllRecordImages(records);

  const total = records.length;
  const openCount = records.filter((r) => r.status === 'Open').length;
  const closedCount = records.filter((r) => r.status === 'Closed').length;
  const highRiskCount = records.filter((r) => r.isHighRisk).length;
  const goodPracticeCount = records.filter((r) => r.classification === 'Good Practice').length;

  const summaryRows = records
    .map(
      (r, idx) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;font-family:Consolas,monospace;font-weight:bold;word-wrap:break-word;">${escapeHtml(r.refNo)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;word-wrap:break-word;">${escapeHtml(r.date)} ${escapeHtml(r.time)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;word-wrap:break-word;">${escapeHtml(r.classification)}${r.isHighRisk ? ' (High Risk)' : ''}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;word-wrap:break-word;">${escapeHtml(r.category)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;word-wrap:break-word;">${escapeHtml(r.subcontractorCompany)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;word-wrap:break-word;">${escapeHtml(r.location)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;font-weight:bold;color:${r.status === 'Closed' ? '#15803d' : '#b91c1c'};">${escapeHtml(r.status)}</td>
      </tr>`
    )
    .join('');

  const detailCards = records
    .map((r, idx) => {
      const beforeImgs = r.beforePhotos
        .map((p) => {
          const data = imageMap.get(p.dataUrl) || p.dataUrl;
          return `
            <div style="margin-bottom:8px;">
              <img src="${data}" width="235" style="width:100%;max-width:235px;height:auto;border:1px solid #e2e8f0;" />
              ${p.caption ? `<div style="font-size:9.5pt;color:#475569;margin-top:2px;word-wrap:break-word;">${escapeHtml(p.caption)}</div>` : ''}
            </div>`;
        })
        .join('');

      return `
      <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:16px;page-break-inside:avoid;">
        <tr style="background:#f1f5f9;color:#0f172a;">
          <td style="width:75%;padding:8px 10px;border:1px solid #cbd5e1;border-right:none;font-weight:bold;word-wrap:break-word;">
            #${idx + 1} · ${escapeHtml(r.refNo)} — ${escapeHtml(r.classification)}${r.isHighRisk ? ' [HIGH RISK]' : ''} · ${escapeHtml(r.category)}
          </td>
          <td style="width:25%;padding:8px 10px;border:1px solid #cbd5e1;border-left:none;text-align:right;font-weight:bold;color:${r.status === 'Closed' ? '#15803d' : '#b91c1c'};">
            STATUS: ${escapeHtml(r.status.toUpperCase())}
          </td>
        </tr>
        <tr>
          <td style="width:50%;border:1px solid #cbd5e1;padding:8px;vertical-align:top;background:#f8fafc;word-wrap:break-word;">
            <div><strong>Observation Date &amp; Time:</strong> ${escapeHtml(r.date)} ${escapeHtml(r.time)}</div>
            <div><strong>Category:</strong> ${escapeHtml(r.category)}</div>
            <div><strong>Site Location / Zone:</strong> ${escapeHtml(r.location || '-')}</div>
          </td>
          <td style="width:50%;border:1px solid #cbd5e1;padding:8px;vertical-align:top;background:#f8fafc;word-wrap:break-word;">
            <div><strong>Main Contractor:</strong> ${escapeHtml(r.mainContractor || config.mainContractor)}</div>
            <div><strong>Subcontractor Company:</strong> ${escapeHtml(r.subcontractorCompany)}</div>
            <div><strong>Subcontractor PIC:</strong> ${escapeHtml(r.subcontractorPic || '-')}</div>
          </td>
        </tr>
        <tr>
          <td style="width:50%;border:1px solid #cbd5e1;padding:10px;vertical-align:top;background:#ffffff;word-wrap:break-word;overflow-wrap:break-word;">
            <div style="font-weight:bold;color:#0f172a;margin-bottom:4px;">Hazard / Observation Identification</div>
            <p style="margin:0 0 10px 0;line-height:1.45;color:#334155;">${escapeHtml(r.description)}</p>
            <div style="font-weight:bold;font-size:9.5pt;color:#334155;margin-bottom:4px;">Before-Action Photo Proof:</div>
            ${beforeImgs || '<div style="font-size:9.5pt;color:#64748b;">No photo attached.</div>'}
          </td>
          <td style="width:50%;border:1px solid #cbd5e1;padding:10px;vertical-align:top;background:#ffffff;word-wrap:break-word;overflow-wrap:break-word;">
            <div style="font-weight:bold;color:#0f172a;margin-bottom:4px;">Subcontractor Reply &amp; Corrective Action</div>
            <div style="font-size:9.5pt;color:#334155;margin-bottom:6px;">
              &#9744; Pending for Action &nbsp;&nbsp;&nbsp; &#9744; Closed
            </div>
            <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:8px;">
              <tr>
                <td style="border:1px solid #cbd5e1;height:95px;padding:6px;vertical-align:bottom;font-size:9pt;color:#64748b;background:#ffffff;">
                  <br /><br /><br />
                  Action By / Date: __________________________________
                </td>
              </tr>
            </table>

            <div style="font-weight:bold;font-size:9.5pt;color:#0f172a;margin-bottom:4px;">Supervisor Comment:</div>
            <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:8px;">
              <tr>
                <td style="border:1px solid #cbd5e1;height:68px;padding:6px;vertical-align:top;background:#ffffff;">&nbsp;</td>
              </tr>
            </table>

            <div style="font-weight:bold;font-size:9.5pt;color:#0f172a;margin-bottom:4px;">After-Action Photo Proof:</div>
            <table style="width:100%;table-layout:fixed;border-collapse:collapse;">
              <tr>
                <td style="border:1px dashed #94a3b8;height:140px;padding:8px;text-align:center;vertical-align:middle;color:#94a3b8;font-size:9.5pt;background:#f8fafc;">
                  (Attach / insert after-action photo here)
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`;
    })
    .join('');

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(config.reportTitle)}</title>
    <style>
      body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; color: #0f172a; background: #ffffff; }
      h1, h2, h3 { margin: 0; }
      table { font-size: 9.5pt; }
    </style>
  </head>
  <body>
    <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:14px;">
      <tr style="background:#f8fafc;color:#0f172a;">
        <td style="width:65%;padding:12px 14px;border:1px solid #cbd5e1;border-top:3px solid #d97706;">
          <div style="font-size:15pt;font-weight:bold;color:#0f172a;">${escapeHtml(config.projectName)}</div>
          <div style="font-size:10pt;color:#475569;margin-top:2px;">${escapeHtml(config.siteLocation)} · ${escapeHtml(config.companySystem)}</div>
        </td>
        <td style="width:35%;padding:12px 14px;border:1px solid #cbd5e1;border-top:3px solid #d97706;text-align:right;vertical-align:middle;">
          <div style="font-size:11.5pt;font-weight:bold;color:#b45309;">U SEE U ACT</div>
          <div style="font-size:9pt;color:#475569;margin-top:2px;">${escapeHtml(meta.periodLabel)}</div>
        </td>
      </tr>
      <tr>
        <td colspan="2" style="padding:8px 14px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;">
          <strong>Report Title:</strong> ${escapeHtml(config.reportTitle)} &nbsp;|&nbsp;
          <strong>Safety Supervisor:</strong> ${escapeHtml(config.safetyOfficer)} &nbsp;|&nbsp;
          <strong>Generated:</strong> ${escapeHtml(meta.generatedAt)}
        </td>
      </tr>
    </table>

    <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:16px;">
      <tr style="background:#f8fafc;">
        <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;"><strong>Total Entries</strong><br /><span style="font-size:13pt;color:#0f172a;">${total}</span></td>
        <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;"><strong>Open</strong><br /><span style="font-size:13pt;color:#b91c1c;">${openCount}</span></td>
        <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;"><strong>Closed</strong><br /><span style="font-size:13pt;color:#15803d;">${closedCount}</span></td>
        <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;"><strong>High Risk</strong><br /><span style="font-size:13pt;color:#b45309;">${highRiskCount}</span></td>
        <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;"><strong>Good Practice</strong><br /><span style="font-size:13pt;color:#0369a1;">${goodPracticeCount}</span></td>
      </tr>
    </table>

    <h3 style="margin-bottom:6px;font-size:11.5pt;color:#0f172a;">Summary Register</h3>
    <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:18px;">
      <thead>
        <tr style="background:#f1f5f9;color:#334155;">
          <th style="width:5%;border:1px solid #cbd5e1;padding:6px;">No.</th>
          <th style="width:13%;border:1px solid #cbd5e1;padding:6px;">Ref No.</th>
          <th style="width:13%;border:1px solid #cbd5e1;padding:6px;">Date</th>
          <th style="width:12%;border:1px solid #cbd5e1;padding:6px;">Type</th>
          <th style="width:18%;border:1px solid #cbd5e1;padding:6px;">Category</th>
          <th style="width:16%;border:1px solid #cbd5e1;padding:6px;">Subcontractor</th>
          <th style="width:14%;border:1px solid #cbd5e1;padding:6px;">Location</th>
          <th style="width:9%;border:1px solid #cbd5e1;padding:6px;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${summaryRows || '<tr><td colspan="8" style="border:1px solid #cbd5e1;padding:12px;text-align:center;color:#64748b;">No observations recorded for this period.</td></tr>'}
      </tbody>
    </table>

    <h3 style="margin-bottom:8px;font-size:11.5pt;color:#0f172a;">Detailed Observation &amp; Subcontractor Action Form</h3>
    ${detailCards}
  </body>
  </html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFilename(config.referencePrefix)}_${sanitizeFilename(config.projectName)}_${sanitizeFilename(meta.startDate)}_to_${sanitizeFilename(meta.endDate)}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportReportToPdf(
  records: ObservationRecord[],
  config: ProjectConfig,
  meta: ReportMetadata
): Promise<void> {
  const imageMap = await resolveAllRecordImages(records);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  const drawProjectHeader = (pageNumber: number) => {
    // Light, clean header surface with subtle border and top amber accent rule
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, 10, contentWidth, 18, 'FD');

    // Thin top accent line
    doc.setFillColor(217, 119, 6);
    doc.rect(margin, 10, contentWidth, 1.2, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(config.projectName || 'DayOne BTP', margin + 4, 17.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${config.siteLocation}  |  ${config.companySystem}`, margin + 4, 24);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(180, 83, 9);
    doc.text('U SEE U ACT', pageWidth - margin - 4, 17.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`${meta.periodLabel}  ·  Page ${pageNumber}`, pageWidth - margin - 4, 24, { align: 'right' });
  };

  let pageNum = 1;
  drawProjectHeader(pageNum);
  let y = 31;

  // Light report sub-header info bar
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  const subHeaderInfoLines = doc.splitTextToSize(
    `Main Contractor: ${config.mainContractor}   |   Supervisor: ${config.safetyOfficer}   |   Generated: ${meta.generatedAt}`,
    contentWidth - 8
  );
  const subHeaderH = 8 + subHeaderInfoLines.length * 3.8;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, subHeaderH, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(config.reportTitle, margin + 3.5, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text(subHeaderInfoLines, margin + 3.5, y + 9.5);
  y += subHeaderH + 4;

  // Light Summary metrics bar
  const total = records.length;
  const openCount = records.filter((r) => r.status === 'Open').length;
  const closedCount = records.filter((r) => r.status === 'Closed').length;
  const highRiskCount = records.filter((r) => r.isHighRisk).length;
  const goodPracticeCount = records.filter((r) => r.classification === 'Good Practice').length;

  const metrics = [
    { label: 'Total Entries', value: String(total), color: [15, 23, 42] as [number, number, number] },
    { label: 'Open Actions', value: String(openCount), color: [185, 28, 28] as [number, number, number] },
    { label: 'Closed', value: String(closedCount), color: [21, 128, 61] as [number, number, number] },
    { label: 'High Risk', value: String(highRiskCount), color: [180, 83, 9] as [number, number, number] },
    { label: 'Good Practice', value: String(goodPracticeCount), color: [3, 105, 161] as [number, number, number] },
  ];

  const colW = contentWidth / metrics.length;
  metrics.forEach((m, i) => {
    const x = margin + i * colW;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(x, y, colW, 13, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(m.label, x + colW / 2, y + 4.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...m.color);
    doc.text(m.value, x + colW / 2, y + 10.5, { align: 'center' });
  });
  y += 18;

  if (records.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No observation records found within the selected date range and filters.', margin, y + 6);
  }

  for (let idx = 0; idx < records.length; idx++) {
    const r = records[idx];
    const halfW = contentWidth / 2;
    const leftTextMaxW = halfW - 8; // 3.5mm left pad + 4.5mm right pad

    // Set exact font BEFORE splitTextToSize so line wrapping matches rendered text width!
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    const headerTitleRaw = `#${idx + 1}  ${r.refNo}  ·  ${r.classification}${r.isHighRisk ? ' [HIGH RISK]' : ''}  ·  ${r.category}`;
    const headerTitleLines = doc.splitTextToSize(headerTitleRaw, contentWidth - 44);
    const cardHeaderH = Math.max(8, headerTitleLines.length * 4 + 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const metaLine1 = doc.splitTextToSize(`Date: ${r.date} ${r.time}   |   Location: ${r.location || '-'}`, contentWidth - 8);
    const metaLine2 = doc.splitTextToSize(
      `Subcontractor: ${r.subcontractorCompany}${r.subcontractorPic ? ` (PIC: ${r.subcontractorPic})` : ''}   |   Main Contractor: ${r.mainContractor || config.mainContractor}`,
      contentWidth - 8
    );
    const metaStripH = (metaLine1.length + metaLine2.length) * 3.8 + 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const descLines = doc.splitTextToSize(r.description || '-', leftTextMaxW);

    const hasBefore = r.beforePhotos.length > 0;
    const beforePhotoDims = hasBefore
      ? await (async () => {
          const imgData = imageMap.get(r.beforePhotos[0].dataUrl);
          if (!imgData) return null;
          const dims = await getImageDimensions(imgData);
          const maxW = halfW - 8;
          const maxH = 54;
          const ratio = Math.min(maxW / dims.width, maxH / dims.height);
          return { imgData, drawW: dims.width * ratio, drawH: dims.height * ratio };
        })()
      : null;

    const leftHeight = 13 + descLines.length * 3.8 + (beforePhotoDims ? beforePhotoDims.drawH + 10 : 10);
    const rightMinHeight = 112;
    const bodyHeight = Math.max(leftHeight, rightMinHeight);
    const cardHeight = cardHeaderH + metaStripH + bodyHeight + 6;

    if (y + cardHeight > pageHeight - 14) {
      doc.addPage();
      pageNum += 1;
      drawProjectHeader(pageNum);
      y = 32;
    }

    // Light Card header bar
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, contentWidth, cardHeaderH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(headerTitleLines, margin + 3.5, y + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    if (r.status === 'Closed') {
      doc.setTextColor(21, 128, 61);
    } else {
      doc.setTextColor(185, 28, 28);
    }
    doc.text(`STATUS: ${r.status.toUpperCase()}`, pageWidth - margin - 3.5, y + 5.2, { align: 'right' });
    y += cardHeaderH;

    // Light Metadata strip
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, contentWidth, metaStripH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(51, 65, 85);
    doc.text(metaLine1, margin + 3.5, y + 4.5);
    doc.text(metaLine2, margin + 3.5, y + 4.5 + metaLine1.length * 3.8 + 0.8);
    y += metaStripH;

    // Two columns body: Left = Observation & Before Photo, Right = Empty Fillable Subcontractor Reply Form
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, halfW, bodyHeight, 'FD');
    doc.rect(margin + halfW, y, halfW, bodyHeight, 'FD');

    // Left Column
    let leftY = y + 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('Hazard / Observation Identification', margin + 3.5, leftY);
    leftY += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(descLines, margin + 3.5, leftY);
    leftY += descLines.length * 3.8 + 4;

    if (beforePhotoDims) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text('Before-Action Photo Proof:', margin + 3.5, leftY);
      doc.addImage(beforePhotoDims.imgData, 'JPEG', margin + 3.5, leftY + 2, beforePhotoDims.drawW, beforePhotoDims.drawH);
    }

    // Right Column (Empty Fillable Sections for Subcontractor)
    const rightX = margin + halfW + 3.5;
    const boxW = halfW - 7;
    let rightY = y + 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('Subcontractor Reply & Corrective Action', rightX, rightY);
    rightY += 4.2;

    // Status checkboxes (Pending for Action / Closed)
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(51, 65, 85);
    doc.setDrawColor(148, 163, 184);
    doc.rect(rightX, rightY - 2.6, 2.8, 2.8);
    doc.text('Pending for Action', rightX + 4, rightY);
    doc.rect(rightX + 34, rightY - 2.6, 2.8, 2.8);
    doc.text('Closed', rightX + 38, rightY);
    rightY += 3;

    // Expanded empty box for corrective action
    doc.setDrawColor(203, 213, 225);
    doc.rect(rightX, rightY, boxW, 28);
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text('Action By / Date:', rightX + 2, rightY + 25.5);
    doc.setDrawColor(203, 213, 225);
    doc.line(rightX + 23, rightY + 25.8, rightX + boxW - 2.5, rightY + 25.8);
    rightY += 32.5;

    // Empty Supervisor Comment box
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text('Supervisor Comment:', rightX, rightY);
    rightY += 2;
    doc.setDrawColor(203, 213, 225);
    doc.rect(rightX, rightY, boxW, 20);
    rightY += 24.5;

    // Empty After-Action Photo Proof frame
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text('After-Action Photo Proof:', rightX, rightY);
    rightY += 2;
    const remainingPhotoH = Math.max(34, y + bodyHeight - rightY - 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(rightX, rightY, boxW, remainingPhotoH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(148, 163, 184);
    doc.text('(Attach after-action photo here)', rightX + boxW / 2, rightY + remainingPhotoH / 2 + 1, {
      align: 'center',
    });

    y += bodyHeight + 6;
  }

  const filename = `${sanitizeFilename(config.referencePrefix)}_${sanitizeFilename(config.projectName)}_${sanitizeFilename(meta.startDate)}_to_${sanitizeFilename(meta.endDate)}.pdf`;
  doc.save(filename);
}
