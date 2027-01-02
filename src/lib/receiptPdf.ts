import { extractOrderDisplayCode, extractSlugFromOrderCatatan } from './orderCodes';
import { getOrderCatatanDisplayText } from './orderPayload';
import { STUDIO_NAME } from '../data/seed';
import type { OrderItem } from './supabase';

export interface ReceiptPdfPayload {
  orderCode: string;
  receiptNumber?: string;
  clientName: string;
  clientPhone?: string;
  coupleTitle?: string;
  slug?: string;
  packageName: string;
  themeName: string;
  eventDate?: string;
  orderDate?: string;
  paidDate?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  orderStatus?: string;
  totalAmount: number;
  paidAmount: number;
  notes?: string;
  studioName?: string;
  studioWhatsapp?: string;
  studioWebsite?: string;
}

function formatRupiahPlain(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp ${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

function formatIndoDate(value?: string | null, fallbackNow = false): string {
  if (!value) {
    if (!fallbackNow) return '-';
    return new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function sanitizeFileSegment(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

export function buildReceiptFilename(orderCode?: string | null, clientName?: string | null): string {
  const code = sanitizeFileSegment(String(orderCode || ''));
  const name = sanitizeFileSegment(String(clientName || ''));
  const suffix = [code, name].filter(Boolean).join('-') || 'transaksi';
  return `Kwitansi-Lunas-${suffix}.pdf`;
}

export function buildReceiptFromOrderItem(
  order: OrderItem,
  opts?: { studioName?: string; studioWhatsapp?: string; studioWebsite?: string }
): ReceiptPdfPayload {
  const displayCode = extractOrderDisplayCode(order) || order.id || 'ORDER';
  const slug = extractSlugFromOrderCatatan(order.catatan) || undefined;
  const totalAmount =
    typeof order.total_amount === 'number' && Number.isFinite(order.total_amount) && order.total_amount > 0
      ? Math.round(order.total_amount)
      : typeof order.paid_amount === 'number' && Number.isFinite(order.paid_amount) && order.paid_amount > 0
        ? Math.round(order.paid_amount)
        : 0;
  const paidAmount =
    typeof order.paid_amount === 'number' && Number.isFinite(order.paid_amount) && order.paid_amount > 0
      ? Math.round(order.paid_amount)
      : (order.payment_status || '').toLowerCase() === 'lunas'
        ? totalAmount
        : 0;
  const cleanNotes = getOrderCatatanDisplayText(order.catatan);

  return {
    orderCode: displayCode,
    receiptNumber: `KWT-${displayCode.replace(/^YC-/i, '')}`,
    clientName: order.nama_klien || 'Klien YouthCreative',
    clientPhone: order.no_wa || undefined,
    slug,
    packageName: order.paket_pilihan || 'Undangan Digital',
    themeName: order.tema_pilihan || '-',
    eventDate: order.tanggal_acara || undefined,
    orderDate: order.created_at || undefined,
    paidDate: new Date().toISOString(),
    paymentMethod: order.payment_method || 'Transfer / Digital Payment',
    paymentStatus: order.payment_status || 'Lunas',
    orderStatus: order.status || 'Selesai',
    totalAmount,
    paidAmount,
    notes: cleanNotes && cleanNotes.length <= 280 ? cleanNotes : undefined,
    studioName: opts?.studioName || STUDIO_NAME,
    studioWhatsapp: opts?.studioWhatsapp,
    studioWebsite: opts?.studioWebsite,
  };
}

export async function downloadPaymentReceiptPdf(payload: ReceiptPdfPayload): Promise<string> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const studioName = (payload.studioName || STUDIO_NAME).trim();
  const orderCode = (payload.orderCode || 'ORDER').trim();
  const receiptNumber = (payload.receiptNumber || `KWT-${orderCode.replace(/^YC-/i, '')}`).trim();
  const statusLabel = (payload.paymentStatus || 'Lunas').trim();
  const isPaid = statusLabel.toLowerCase() === 'lunas';

  const totalAmount = Math.max(0, Math.round(Number(payload.totalAmount) || 0));
  const paidAmount = Math.max(
    0,
    Math.round(Number(payload.paidAmount) || (isPaid ? totalAmount : 0))
  );
  const remainingAmount = Math.max(0, totalAmount - paidAmount);

  // Subtle background border frame
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Top Header Band (Navy #0F1B3D)
  doc.setFillColor(15, 27, 61);
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Accent bar (Royal Blue #2352C4)
  doc.setFillColor(35, 82, 196);
  doc.rect(0, 42, pageWidth, 2.8, 'F');

  // Left: Studio Brand
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(studioName, margin, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(200, 216, 245);
  doc.text('Digital Wedding Invitation Studio', margin, 28);
  if (payload.studioWebsite) {
    doc.setFontSize(8.5);
    doc.text(payload.studioWebsite.replace(/^https?:\/\//i, ''), margin, 34);
  }

  // Right: Document Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('KWITANSI PEMBAYARAN', pageWidth - margin, 20, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(200, 216, 245);
  doc.text(`No. ${receiptNumber}`, pageWidth - margin, 27, { align: 'right' });
  doc.setFontSize(8.5);
  doc.text(`Bukti Transaksi Resmi`, pageWidth - margin, 33.5, { align: 'right' });

  // Date & Paid Stamp Row
  let y = 55;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 96, 125);
  doc.text('Tanggal Diterbitkan', margin, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 27, 61);
  doc.text(formatIndoDate(payload.paidDate, true), margin, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 96, 125);
  doc.text('Tanggal Pesanan', margin + 52, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 27, 61);
  doc.text(formatIndoDate(payload.orderDate, false), margin + 52, y + 5.5);

  // Status Stamp Pill (Emerald for Lunas)
  const badgeW = 46;
  const badgeH = 12;
  const badgeX = pageWidth - margin - badgeW;
  const badgeY = y - 3.5;
  if (isPaid) {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
    doc.setTextColor(5, 122, 85);
  } else {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
    doc.setTextColor(146, 64, 14);
  }
  doc.setLineWidth(0.5);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(isPaid ? 'LUNAS / PAID' : statusLabel.toUpperCase(), badgeX + badgeW / 2, badgeY + 7.7, {
    align: 'center',
  });

  // Two Info Cards
  y += 18;
  const colGap = 6;
  const colW = (contentWidth - colGap) / 2;
  const cardH = 44;

  // Left card: Client info
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(220, 229, 244);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, colW, cardH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(35, 82, 196);
  doc.text('DITERIMA DARI', margin + 5, y + 7.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 27, 61);
  const clientLines = doc.splitTextToSize(payload.clientName || '-', colW - 10);
  doc.text(clientLines.slice(0, 2), margin + 5, y + 14.5);

  let leftY = y + 14.5 + Math.min(2, clientLines.length) * 5.2 + 1;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 96, 125);
  if (payload.clientPhone) {
    doc.text(`WhatsApp: ${payload.clientPhone}`, margin + 5, leftY);
    leftY += 5.2;
  }
  if (payload.coupleTitle) {
    const coupleLine = doc.splitTextToSize(`Mempelai: ${payload.coupleTitle}`, colW - 10);
    doc.text(coupleLine[0], margin + 5, leftY);
    leftY += 5.2;
  }
  if (payload.slug) {
    doc.text(`Link Undangan: /${payload.slug.replace(/^\/+/, '')}`, margin + 5, leftY);
  }

  // Right card: Transaction metadata
  const rightX = margin + colW + colGap;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(220, 229, 244);
  doc.roundedRect(rightX, y, colW, cardH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(35, 82, 196);
  doc.text('RINGKASAN TRANSAKSI', rightX + 5, y + 7.5);

  const metaRows: Array<[string, string]> = [
    ['Kode Order', orderCode],
    ['Metode Bayar', payload.paymentMethod || '-'],
    ['Tanggal Acara', formatIndoDate(payload.eventDate, false)],
    ['Status Pesanan', payload.orderStatus || 'Selesai'],
  ];

  let rY = y + 14.5;
  for (const [label, val] of metaRows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(82, 96, 125);
    doc.text(label, rightX + 5, rY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 27, 61);
    const shortVal = doc.splitTextToSize(val, colW - 36);
    doc.text(shortVal[0] || '-', rightX + colW - 5, rY, { align: 'right' });
    rY += 6.2;
  }

  // Itemized Table
  y += cardH + 12;

  // Watermark behind table when paid
  if (isPaid) {
    doc.setTextColor(232, 248, 240);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(60);
    doc.text('LUNAS', pageWidth / 2, y + 48, { align: 'center', angle: 22 });
  }

  // Table header
  doc.setFillColor(238, 243, 251);
  doc.setDrawColor(200, 214, 238);
  doc.rect(margin, y, contentWidth, 10, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(25, 45, 115);
  doc.text('DESKRIPSI LAYANAN', margin + 4, y + 6.6);
  doc.text('PAKET / TEMA', margin + 76, y + 6.6);
  doc.text('QTY', margin + 132, y + 6.6, { align: 'center' });
  doc.text('NOMINAL', pageWidth - margin - 4, y + 6.6, { align: 'right' });

  // Table body row
  const rowY = y + 10;
  const rowH = 22;
  doc.setDrawColor(220, 229, 244);
  doc.rect(margin, rowY, contentWidth, rowH, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 27, 61);
  doc.text('Undangan Pernikahan Digital', margin + 4, rowY + 8.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(82, 96, 125);
  doc.text('Pembuatan, desain responsif & aktivasi RSVP', margin + 4, rowY + 14.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.3);
  doc.setTextColor(15, 27, 61);
  doc.text(payload.packageName || '-', margin + 76, rowY + 8.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(82, 96, 125);
  const themeLines = doc.splitTextToSize(payload.themeName || '-', 46);
  doc.text(themeLines[0] || '-', margin + 76, rowY + 14.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 27, 61);
  doc.text('1', margin + 132, rowY + 11.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.text(
    totalAmount > 0 ? formatRupiahPlain(totalAmount) : 'Sesuai Kesepakatan',
    pageWidth - margin - 4,
    rowY + 11.5,
    { align: 'right' }
  );

  // Totals Summary Box
  y = rowY + rowH + 8;
  const sumW = 78;
  const sumX = pageWidth - margin - sumW;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(82, 96, 125);
  doc.text('Total Tagihan', sumX, y + 4);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 27, 61);
  doc.text(
    totalAmount > 0 ? formatRupiahPlain(totalAmount) : 'Sesuai Kesepakatan',
    pageWidth - margin,
    y + 4,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(82, 96, 125);
  doc.text('Jumlah Dibayar', sumX, y + 11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 122, 85);
  doc.text(
    paidAmount > 0 ? formatRupiahPlain(paidAmount) : isPaid ? 'Lunas' : 'Rp 0',
    pageWidth - margin,
    y + 11,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(82, 96, 125);
  doc.text('Sisa Tagihan', sumX, y + 18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 27, 61);
  doc.text(
    isPaid ? 'Rp 0' : formatRupiahPlain(remainingAmount),
    pageWidth - margin,
    y + 18,
    { align: 'right' }
  );

  // Final Highlight Bar
  y += 23;
  if (isPaid) {
    doc.setFillColor(5, 150, 105);
  } else {
    doc.setFillColor(15, 27, 61);
  }
  doc.roundedRect(sumX - 2, y, sumW + 2, 11, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('STATUS PEMBAYARAN', sumX + 2, y + 7);
  doc.text(isPaid ? 'LUNAS' : statusLabel.toUpperCase(), pageWidth - margin - 2, y + 7, {
    align: 'right',
  });

  // Left side notes box aligned with totals
  const noteW = contentWidth - sumW - 10;
  if (payload.notes) {
    const noteY = rowY + rowH + 8;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(220, 229, 244);
    doc.roundedRect(margin, noteY, noteW, 34, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(35, 82, 196);
    doc.text('CATATAN PESANAN', margin + 4, noteY + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(82, 96, 125);
    const wrappedNotes = doc.splitTextToSize(payload.notes, noteW - 8);
    doc.text(wrappedNotes.slice(0, 5), margin + 4, noteY + 12.2);
  }

  // Verification Statement & Thank You
  y += 26;
  doc.setDrawColor(220, 229, 244);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);

  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 27, 61);
  doc.text(`Terima kasih atas kepercayaan Anda kepada ${studioName}!`, margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(82, 96, 125);
  const disclaimer = doc.splitTextToSize(
    'Kwitansi ini diterbitkan secara otomatis oleh sistem dan merupakan bukti pembayaran digital yang sah tanpa memerlukan tanda tangan basah. Simpan dokumen ini sebagai arsip transaksi Anda.',
    contentWidth
  );
  doc.text(disclaimer, margin, y + 6);

  // Signature / Stamp Area
  const sigY = y + 26;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(82, 96, 125);
  doc.text('Diterbitkan secara resmi oleh,', pageWidth - margin, sigY, { align: 'right' });

  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(0.45);
  doc.roundedRect(pageWidth - margin - 48, sigY + 4, 48, 12, 1.5, 1.5, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(5, 122, 85);
  doc.text('VERIFIED DIGITAL', pageWidth - margin - 24, sigY + 9.5, { align: 'center' });
  doc.setFontSize(7);
  doc.text(studioName.toUpperCase(), pageWidth - margin - 24, sigY + 13.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 27, 61);
  doc.text(`Tim Keuangan ${studioName}`, pageWidth - margin, sigY + 23, { align: 'right' });

  // Footer
  const footerY = pageHeight - 14;
  doc.setDrawColor(220, 229, 244);
  doc.setLineWidth(0.25);
  doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const contactParts = [
    studioName,
    payload.studioWhatsapp ? `WhatsApp: +${payload.studioWhatsapp.replace(/\D+/g, '')}` : '',
    payload.studioWebsite ? payload.studioWebsite.replace(/^https?:\/\//i, '') : '',
  ].filter(Boolean);
  doc.text(contactParts.join('  •  '), margin, footerY);
  doc.text(`No. ${receiptNumber}`, pageWidth - margin, footerY, { align: 'right' });

  const filename = buildReceiptFilename(orderCode, payload.clientName);
  doc.save(filename);
  return filename;
}
