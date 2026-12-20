import { jsPDF } from 'jspdf';
import { formatFcfa, formatShortDate } from './format';

export interface QuoteLineItem {
  category?: string;
  name: string;
  sku: string;
  specsSummary?: string;
  quantity: number;
  unitPriceFcfa: number;
  totalPriceFcfa: number;
}

export interface QuoteTechnicalSummary {
  estimatedWattage: number;
  recommendedPsuWatts: number;
  psuWatts?: number;
  isComplete: boolean;
  hasErrors: boolean;
  issues: Array<{ severity: 'error' | 'warning'; title: string; detail: string }>;
}

export interface OfficialQuoteData {
  quoteNumber: string;
  documentType: 'devis' | 'proforma';
  issuedAt: string;
  validUntilDays: number;
  projectLabel?: string;
  store: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
  customer: {
    name: string;
    company?: string;
    phone: string;
    email?: string;
    commune?: string;
    address?: string;
  };
  items: QuoteLineItem[];
  subtotalFcfa: number;
  assemblyFeeFcfa: number;
  includeAssemblyLine: boolean;
  deliveryLabel?: string;
  deliveryFeeFcfa: number;
  totalFcfa: number;
  notes?: string;
  technicalSummary?: QuoteTechnicalSummary;
  paymentLabel?: string;
  statusLabel?: string;
}

export function generateQuoteNumber(prefix = 'DEV'): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${num}`;
}

export function computeValidityDate(issuedIso: string, validDays: number): string {
  const d = new Date(issuedIso);
  d.setDate(d.getDate() + validDays);
  return d.toISOString();
}

export function computeVatBreakdown(ttcFcfa: number): { ht: number; tva: number; ttc: number } {
  const ttc = Math.round(ttcFcfa);
  const ht = Math.round(ttc / 1.18);
  const tva = ttc - ht;
  return { ht, tva, ttc };
}

function sanitizePdfText(value: string | undefined | null): string {
  if (!value) return '';
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[«»]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/×/g, 'x')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/…/g, '...');
}

export function downloadOfficialQuotePdf(data: OfficialQuoteData): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 15;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 20;

  // Color palette matching Lagune Tech 60-30-10 architectural system
  const slate900: [number, number, number] = [15, 23, 42];
  const slate700: [number, number, number] = [51, 65, 85];
  const slate500: [number, number, number] = [100, 116, 139];
  const slate200: [number, number, number] = [226, 232, 240];
  const slate50: [number, number, number] = [248, 250, 252];
  const cobalt: [number, number, number] = [29, 78, 216];
  const green: [number, number, number] = [21, 128, 61];
  const amber: [number, number, number] = [180, 83, 9];
  const red: [number, number, number] = [185, 28, 28];

  const drawFooter = (pageNum: number, totalPages: number) => {
    doc.setDrawColor(...slate200);
    doc.setLineWidth(0.3);
    doc.line(marginX, pageHeight - 14, pageWidth - marginX, pageHeight - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...slate500);
    doc.text(
      sanitizePdfText(
        `${data.store.name} - ${data.store.address} - Tel : ${data.store.phone} - ${data.store.email}`
      ),
      marginX,
      pageHeight - 9.5
    );
    doc.text(`Page ${pageNum} / ${totalPages}`, pageWidth - marginX, pageHeight - 9.5, {
      align: 'right',
    });
  };

  let y = 0;

  // Header bar (Slate + subtle cobalt top rule)
  doc.setFillColor(...slate900);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(...cobalt);
  doc.rect(0, 0, pageWidth, 2.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(255, 255, 255);
  doc.text(sanitizePdfText(data.store.name), marginX, 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(sanitizePdfText(data.store.address), marginX, 22);
  doc.text(sanitizePdfText(`${data.store.phone}  |  ${data.store.email}`), marginX, 27);

  const docTitle =
    data.documentType === 'proforma' ? 'FACTURE PRO FORMA' : 'DEVIS OFFICIEL';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(docTitle, pageWidth - marginX, 14.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(sanitizePdfText(`N° ${data.quoteNumber}`), pageWidth - marginX, 21, {
    align: 'right',
  });
  const issuedStr = formatShortDate(data.issuedAt);
  const validStr = formatShortDate(computeValidityDate(data.issuedAt, data.validUntilDays));
  doc.text(
    sanitizePdfText(`Émis le ${issuedStr}  |  Valable jusqu'au ${validStr}`),
    pageWidth - marginX,
    26.5,
    { align: 'right' }
  );

  y = 43;

  // Two-column Sender / Customer info block
  const colGap = 6;
  const colWidth = (contentWidth - colGap) / 2;

  const boxHeight = 31;
  doc.setFillColor(...slate50);
  doc.setDrawColor(...slate200);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, colWidth, boxHeight, 2, 2, 'FD');
  doc.roundedRect(marginX + colWidth + colGap, y, colWidth, boxHeight, 2, 2, 'FD');

  // Left: Emetteur / Metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...cobalt);
  doc.text('ÉMETTEUR & CONDITIONS', marginX + 4, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...slate900);
  doc.text(sanitizePdfText(data.store.name), marginX + 4, y + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...slate700);
  doc.text(sanitizePdfText('Matériel informatique & PC sur mesure'), marginX + 4, y + 16.5);
  doc.text(
    sanitizePdfText(`Paiement : ${data.paymentLabel || 'Espèces à la livraison (COD)'}`),
    marginX + 4,
    y + 21.5
  );
  doc.text(
    sanitizePdfText(`Devise : Franc CFA (FCFA)  |  Validité : ${data.validUntilDays} jours`),
    marginX + 4,
    y + 26.5
  );

  // Right: Client
  const rightX = marginX + colWidth + colGap + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...cobalt);
  doc.text('DESTINATAIRE / CLIENT', rightX, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...slate900);
  const clientHeadline = data.customer.company
    ? `${data.customer.company} (${data.customer.name || 'Client'})`
    : data.customer.name || 'Client particulier / Entreprise';
  doc.text(sanitizePdfText(clientHeadline).slice(0, 48), rightX, y + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...slate700);
  doc.text(
    sanitizePdfText(
      `Tel : ${data.customer.phone || 'Non renseigné'}${data.customer.email ? `  |  ${data.customer.email}` : ''}`
    ).slice(0, 56),
    rightX,
    y + 16.5
  );
  const locLine = [data.customer.commune, data.customer.address].filter(Boolean).join(' - ');
  doc.text(
    sanitizePdfText(locLine || 'Abidjan, Côte d\'Ivoire').slice(0, 56),
    rightX,
    y + 21.5
  );
  if (data.projectLabel) {
    doc.setTextColor(...slate500);
    doc.text(sanitizePdfText(`Projet : ${data.projectLabel}`).slice(0, 56), rightX, y + 26.5);
  } else if (data.statusLabel) {
    doc.setTextColor(...slate500);
    doc.text(sanitizePdfText(`Statut : ${data.statusLabel}`).slice(0, 56), rightX, y + 26.5);
  }

  y += boxHeight + 8;

  // Table header helper
  const colDesigX = marginX + 2.5;
  const colSkuX = marginX + 99;
  const colQtyX = marginX + 128;
  const colUnitX = marginX + 153;
  const colTotalX = pageWidth - marginX - 2.5;

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(...slate900);
    doc.rect(marginX, topY, contentWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(255, 255, 255);
    doc.text('DÉSIGNATION & SPÉCIFICATIONS', colDesigX, topY + 5.2);
    doc.text('RÉF. / SKU', colSkuX, topY + 5.2);
    doc.text('QTÉ', colQtyX, topY + 5.2, { align: 'right' });
    doc.text('PU TTC', colUnitX, topY + 5.2, { align: 'right' });
    doc.text('TOTAL TTC', colTotalX, topY + 5.2, { align: 'right' });
    return topY + 8;
  };

  const ensureSpace = (neededMm: number, redrawTable = false) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = 16;
      if (redrawTable) {
        y = drawTableHeader(y);
      }
    }
  };

  y = drawTableHeader(y);

  // Table rows
  data.items.forEach((item, index) => {
    const titleLines = doc.splitTextToSize(sanitizePdfText(item.name), 91);
    const metaParts = [item.category, item.specsSummary].filter(Boolean).join(' - ');
    const metaLines = metaParts
      ? doc.splitTextToSize(sanitizePdfText(metaParts), 91)
      : [];
    const rowHeight = Math.max(9.5, 4 + titleLines.length * 3.8 + metaLines.length * 3.2);

    ensureSpace(rowHeight + 2, true);

    if (index % 2 === 1) {
      doc.setFillColor(...slate50);
      doc.rect(marginX, y, contentWidth, rowHeight, 'F');
    }

    doc.setDrawColor(...slate200);
    doc.setLineWidth(0.2);
    doc.line(marginX, y + rowHeight, pageWidth - marginX, y + rowHeight);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(...slate900);
    doc.text(titleLines, colDesigX, y + 4.5);

    if (metaLines.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...slate500);
      doc.text(metaLines, colDesigX, y + 4.5 + titleLines.length * 3.8);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...slate500);
    doc.text(sanitizePdfText(item.sku).slice(0, 18), colSkuX, y + 4.7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...slate900);
    doc.text(String(item.quantity), colQtyX, y + 4.7, { align: 'right' });
    doc.text(formatFcfa(item.unitPriceFcfa).replace(' FCFA', ''), colUnitX, y + 4.7, {
      align: 'right',
    });
    doc.setFont('helvetica', 'bold');
    doc.text(formatFcfa(item.totalPriceFcfa), colTotalX, y + 4.7, { align: 'right' });

    y += rowHeight;
  });

  // Optional assembly line
  if (data.includeAssemblyLine) {
    const rowHeight = 9.5;
    ensureSpace(rowHeight + 2, true);
    doc.setDrawColor(...slate200);
    doc.line(marginX, y + rowHeight, pageWidth - marginX, y + rowHeight);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(...slate900);
    doc.text(
      sanitizePdfText('Montage atelier, câblage soigné, mise à jour BIOS & tests'),
      colDesigX,
      y + 4.5
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...slate500);
    doc.text('Service atelier - Marcory Zone 4', colDesigX, y + 7.9);
    doc.setFontSize(7.5);
    doc.text('SVC-ASSM-PC', colSkuX, y + 4.7);
    doc.setFontSize(8.2);
    doc.setTextColor(...slate900);
    doc.text('1', colQtyX, y + 4.7, { align: 'right' });
    doc.text(
      data.assemblyFeeFcfa > 0 ? formatFcfa(data.assemblyFeeFcfa).replace(' FCFA', '') : '0',
      colUnitX,
      y + 4.7,
      { align: 'right' }
    );
    doc.setFont('helvetica', 'bold');
    doc.text(
      data.assemblyFeeFcfa > 0 ? formatFcfa(data.assemblyFeeFcfa) : 'Inclus (Offert)',
      colTotalX,
      y + 4.7,
      { align: 'right' }
    );
    y += rowHeight;
  }

  y += 6;

  // Lower block: Technical summary (left) + Totals box (right)
  const totalsWidth = 76;
  const totalsX = pageWidth - marginX - totalsWidth;
  const leftWidth = totalsX - marginX - 6;

  const vat = computeVatBreakdown(data.subtotalFcfa + data.assemblyFeeFcfa + data.deliveryFeeFcfa);
  const techLines: string[] = [];
  if (data.technicalSummary) {
    techLines.push(
      `Consommation estimée : ${data.technicalSummary.estimatedWattage} W | PSU recommandée : ${
        data.technicalSummary.recommendedPsuWatts || '-'
      } W${data.technicalSummary.psuWatts ? ` | Choisie : ${data.technicalSummary.psuWatts} W` : ''}`
    );
    if (data.technicalSummary.issues.length > 0) {
      data.technicalSummary.issues.slice(0, 3).forEach((issue) => {
        techLines.push(`- ${issue.title} : ${issue.detail}`);
      });
    }
  }

  const wrappedNotes = data.notes
    ? doc.splitTextToSize(sanitizePdfText(data.notes), leftWidth - 6)
    : [];
  const wrappedTech = techLines.flatMap((line) =>
    doc.splitTextToSize(sanitizePdfText(line), leftWidth - 6)
  );
  const leftBoxHeight =
    (data.technicalSummary ? 11 + wrappedTech.length * 3.4 : 0) +
    (wrappedNotes.length > 0 ? 10 + wrappedNotes.length * 3.4 : 0) +
    (data.technicalSummary || wrappedNotes.length > 0 ? 4 : 0);

  const totalsRowCount = 3 + (data.includeAssemblyLine && data.assemblyFeeFcfa > 0 ? 1 : 0) + (data.deliveryFeeFcfa > 0 ? 1 : 0);
  const totalsHeight = 19 + totalsRowCount * 6;
  const blockHeight = Math.max(totalsHeight, leftBoxHeight);

  ensureSpace(blockHeight + 48, false);

  // Left: Technical verification / notes
  if (data.technicalSummary || wrappedNotes.length > 0) {
    let ly = y;
    if (data.technicalSummary) {
      const statusColor = data.technicalSummary.hasErrors
        ? red
        : data.technicalSummary.issues.length > 0
          ? amber
          : green;
      const statusText = data.technicalSummary.hasErrors
        ? 'ATTENTION : Incompatibilité détectée'
        : data.technicalSummary.issues.length > 0
          ? 'Compatibilité validée avec remarques'
          : 'Compatibilité matérielle vérifiée';

      doc.setFillColor(...slate50);
      doc.setDrawColor(...slate200);
      const tHeight = 11 + wrappedTech.length * 3.4;
      doc.roundedRect(marginX, ly, leftWidth, tHeight, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...statusColor);
      doc.text(sanitizePdfText(statusText), marginX + 3.5, ly + 5.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.3);
      doc.setTextColor(...slate700);
      doc.text(wrappedTech, marginX + 3.5, ly + 9.5);
      ly += tHeight + 4;
    }

    if (wrappedNotes.length > 0) {
      doc.setFillColor(...slate50);
      doc.setDrawColor(...slate200);
      const nHeight = 9 + wrappedNotes.length * 3.4;
      doc.roundedRect(marginX, ly, leftWidth, nHeight, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...slate900);
      doc.text('Observations / Instructions', marginX + 3.5, ly + 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.3);
      doc.setTextColor(...slate700);
      doc.text(wrappedNotes, marginX + 3.5, ly + 9);
    }
  }

  // Right: Totals summary card
  doc.setFillColor(...slate50);
  doc.setDrawColor(...slate200);
  doc.roundedRect(totalsX, y, totalsWidth, totalsHeight, 2, 2, 'FD');

  let ty = y + 6;
  const drawTotalRow = (label: string, val: string, muted = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(muted ? 7.5 : 8.2);
    doc.setTextColor(...(muted ? slate500 : slate700));
    doc.text(sanitizePdfText(label), totalsX + 4, ty);
    doc.setFont('helvetica', muted ? 'normal' : 'bold');
    doc.setTextColor(...(muted ? slate500 : slate900));
    doc.text(sanitizePdfText(val), totalsX + totalsWidth - 4, ty, { align: 'right' });
    ty += 6;
  };

  drawTotalRow('Sous-total matériel TTC', formatFcfa(data.subtotalFcfa));
  if (data.includeAssemblyLine && data.assemblyFeeFcfa > 0) {
    drawTotalRow('Forfait montage & tests', formatFcfa(data.assemblyFeeFcfa));
  }
  if (data.deliveryFeeFcfa > 0) {
    drawTotalRow(
      data.deliveryLabel ? `Livraison (${data.deliveryLabel})` : 'Livraison',
      formatFcfa(data.deliveryFeeFcfa)
    );
  }
  drawTotalRow('Dont total HT (indicatif)', formatFcfa(vat.ht), true);
  drawTotalRow('Dont TVA 18% (incluse)', formatFcfa(vat.tva), true);

  // Highlighted final total band
  doc.setFillColor(...slate900);
  doc.roundedRect(totalsX, y + totalsHeight - 11.5, totalsWidth, 11.5, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text('TOTAL NET TTC', totalsX + 4, y + totalsHeight - 4.3);
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(formatFcfa(data.totalFcfa), totalsX + totalsWidth - 4, y + totalsHeight - 4.3, {
    align: 'right',
  });

  y += blockHeight + 8;

  // Commercial terms
  doc.setDrawColor(...slate200);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...slate900);
  doc.text('Conditions commerciales & garanties', marginX, y);
  y += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...slate500);
  const terms = [
    `1. Validité : ce devis est valable ${data.validUntilDays} jours à compter de sa date d'émission, sous réserve de disponibilité des stocks à Abidjan.`,
    `2. Paiement : règlement exclusivement en espèces à la livraison (Cash on Delivery) après vérification visuelle de la marchandise.`,
    `3. Garantie : matériel neuf garanti constructeur avec prise en charge locale au showroom ${data.store.name} (${data.store.address}).`,
    `4. Montage & livraison : assemblage sur demande sous 24 à 48 h ouvrées ; livraison Abidjan sous 24 h et expédition vers l'intérieur du pays.`,
  ];
  terms.forEach((line) => {
    const wrapped = doc.splitTextToSize(sanitizePdfText(line), contentWidth);
    doc.text(wrapped, marginX, y);
    y += wrapped.length * 3.5 + 0.8;
  });

  y += 6;

  // Signatures section
  const sigWidth = (contentWidth - 10) / 2;
  doc.setDrawColor(...slate200);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(marginX, y, sigWidth, 24, 2, 2, 'FD');
  doc.roundedRect(marginX + sigWidth + 10, y, sigWidth, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...slate900);
  doc.text('Bon pour accord - Le client', marginX + 4, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...slate500);
  doc.text('Nom, date, signature & cachet (entreprise)', marginX + 4, y + 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...slate900);
  doc.text(`Pour ${sanitizePdfText(data.store.name)}`, marginX + sigWidth + 14, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...slate500);
  doc.text('Service Commercial - Abidjan', marginX + sigWidth + 14, y + 10);
  doc.text(`Édité le ${issuedStr}`, marginX + sigWidth + 14, y + 20.5);

  // Draw footers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    drawFooter(i, totalPages);
  }

  const safeNumber = data.quoteNumber.replace(/[^A-Za-z0-9-_]/g, '');
  const filename = `Devis-LaguneTech-${safeNumber}.pdf`;
  doc.save(filename);
  return filename;
}
