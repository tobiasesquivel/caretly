export async function buildReportPdf(options: {
  clinic: string;
  title: string;
  subtitle: string;
  image: Blob | null;
  rows: [string, string][];
  brand: string;
}): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const width = doc.internal.pageSize.getWidth();
  const margin = 48;
  const rgb = [1, 3, 5].map((i) => Number.parseInt(options.brand.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  doc.setFillColor(...rgb);
  doc.rect(0, 0, width, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...rgb);
  doc.text(options.clinic, margin, 44);
  doc.setFontSize(22);
  doc.setTextColor(11, 18, 32);
  doc.text(options.title, margin, 74);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(86, 96, 116);
  doc.text(options.subtitle, margin, 92);
  let y = 116;
  if (options.image) {
    const url = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(options.image!);
    });
    const props = doc.getImageProperties(url);
    const w = width - margin * 2;
    const h = (props.height / props.width) * w;
    doc.addImage(url, 'PNG', margin, y, w, h);
    y += h + 24;
  }
  doc.setFontSize(10);
  for (const [label, value] of options.rows) {
    if (y > doc.internal.pageSize.getHeight() - margin) {
      doc.addPage();
      y = margin;
    }
    doc.setTextColor(56, 65, 82);
    doc.text(label, margin, y);
    doc.setTextColor(11, 18, 32);
    doc.setFont('helvetica', 'bold');
    doc.text(value, width - margin, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setDrawColor(230, 234, 240);
    doc.line(margin, y + 7, width - margin, y + 7);
    y += 20;
  }
  return doc.output('blob');
}
