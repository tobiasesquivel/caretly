import { ClinicSettings } from '../../../core/clinic/clinic-settings';
import { ClinicalHistory } from '../patients-api';

interface PdfText {
  title: string;
  issued: string;
  nationalId: string;
  insurance: string;
  birthDate: string;
  review: string;
  height: string;
  weight: string;
  temperature: string;
  bloodPressure: string;
  empty: string;
  yes: string;
  no: string;
}

export async function buildHistoryPdf(
  history: ClinicalHistory,
  clinic: ClinicSettings | null,
  text: PdfText,
  formatDate: (iso: string) => string,
): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 48;
  const brand = clinic?.brandColor ?? '#0A6CF1';
  const rgb = [1, 3, 5].map((i) => Number.parseInt(brand.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  let y = margin;

  const logo = clinic?.logoUrl ? await toDataUrl(clinic.logoUrl) : null;
  if (logo) {
    doc.addImage(logo, 'PNG', margin, y, 40, 40);
  } else {
    doc.setFillColor(...rgb);
    doc.roundedRect(margin, y, 40, 40, 10, 10, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(margin + 17, y + 9, 6, 22, 'F');
    doc.rect(margin + 9, y + 17, 22, 6, 'F');
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(11, 18, 32);
  doc.text(clinic?.name ?? '', margin + 54, y + 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(86, 96, 116);
  doc.text(
    [clinic?.address, clinic?.phone, clinic?.email].filter(Boolean).join('  ·  '),
    margin + 54,
    y + 33,
  );
  doc.text(text.issued, width - margin, y + 17, { align: 'right' });
  y += 72;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(11, 18, 32);
  doc.text(text.title, margin, y);
  y += 26;
  doc.setFontSize(14);
  doc.text(history.patient.fullName, margin, y);
  y += 17;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(86, 96, 116);
  const insurance = history.patient.insurance
    ? `${text.insurance}: ${history.patient.insurance}${history.patient.insuranceNumber ? ' · ' + history.patient.insuranceNumber : ''}`
    : '';
  doc.text(
    [`${text.nationalId}`, `${text.birthDate}`, insurance].filter(Boolean).join('   ·   '),
    margin,
    y,
  );
  y += 16;
  doc.setDrawColor(...rgb);
  doc.setLineWidth(2);
  doc.line(margin, y, width - margin, y);
  y += 26;

  if (history.entries.length === 0) {
    doc.setFontSize(11);
    doc.text(text.empty, margin, y);
  }

  for (const entry of history.entries) {
    const reviewLines = doc.splitTextToSize(
      entry.review ?? '',
      width - margin * 2 - 16,
    ) as string[];
    const extras = [
      ...(entry.record?.extras ?? []).map((e) => `${e.key}: ${e.value}`),
      ...(entry.record?.fields ?? []).map(
        (f) =>
          `${f.label}: ${f.kind === 'boolean' ? (f.value ? text.yes : text.no) : `${f.value}${f.unit ? ' ' + f.unit : ''}`}`,
      ),
    ];
    const extraLines = extras.length
      ? (doc.splitTextToSize(extras.join('   ·   '), width - margin * 2 - 16) as string[])
      : [];
    const blockHeight =
      44 + reviewLines.length * 13 + (entry.record ? 34 : 0) + extraLines.length * 12 + 18;
    if (y + blockHeight > height - margin) {
      doc.addPage();
      y = margin;
    }
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(margin, y, width - margin * 2, blockHeight - 10, 10, 10, 'F');
    doc.setFillColor(...rgb);
    doc.circle(margin + 14, y + 18, 3.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(11, 18, 32);
    doc.text(`${entry.specialty.name}`, margin + 26, y + 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(86, 96, 116);
    doc.text(
      `${formatDate(entry.startsAt)}  ·  ${entry.specialist.fullName}`,
      width - margin - 14,
      y + 22,
      { align: 'right' },
    );
    let inner = y + 42;
    doc.setFontSize(10);
    doc.setTextColor(56, 65, 82);
    doc.text(reviewLines, margin + 14, inner);
    inner += reviewLines.length * 13;
    if (entry.record) {
      const r = entry.record;
      const cells = [
        `${text.height}: ${r.heightCm} cm`,
        `${text.weight}: ${r.weightKg} kg`,
        `${text.temperature}: ${r.temperatureC} °C`,
        `${text.bloodPressure}: ${r.bloodPressure}`,
      ];
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(11, 18, 32);
      const cellWidth = (width - margin * 2 - 28) / 4;
      cells.forEach((cell, index) => doc.text(cell, margin + 14 + index * cellWidth, inner + 10));
      inner += 24;
      if (extraLines.length) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(86, 96, 116);
        doc.text(extraLines, margin + 14, inner + 6);
      }
    }
    y += blockHeight;
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFontSize(8.5);
    doc.setTextColor(138, 148, 166);
    doc.text(`${history.patient.fullName} · ${page}/${pages}`, width - margin, height - 24, {
      align: 'right',
    });
  }
  return doc.output('blob');
}

async function toDataUrl(url: string): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
