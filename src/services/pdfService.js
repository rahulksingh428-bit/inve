import jsPDF from 'jspdf';
import 'jspdf-autotable';

/**
 * Generates a professional Purchase Order PDF.
 * @param {Object} po - The Purchase Order data.
 * @param {Object} vendor - The Vendor data.
 * @param {Object} company - The Company Profile data.
 */
export const generatePOPDF = (po, vendor, company) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // --- Header & Branding ---
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('PURCHASE ORDER', pageWidth / 2, 20, { align: 'center' });

    // Company Info (Top Left)
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(company.name || 'YOUR COMPANY NAME', 14, 35);
    doc.setFont('helvetica', 'normal');
    const companyAddress = company.address || 'Your Company Address Line 1\nLine 2';
    doc.text(companyAddress, 14, 40);
    doc.text(`GSTIN: ${company.gstin || '---'}`, 14, 55);
    doc.text(`Phone: ${company.phone || '---'}`, 14, 60);
    doc.text(`Email: ${company.email || '---'}`, 14, 65);

    // PO Info (Top Right)
    doc.setFont('helvetica', 'bold');
    doc.text('PO Number:', 140, 35);
    doc.text('Date:', 140, 42);
    doc.text('Status:', 140, 49);

    doc.setFont('helvetica', 'normal');
    doc.text(po.orderId || 'NEW-PO', 165, 35);
    doc.text(new Date(po.date).toLocaleDateString(), 165, 42);
    doc.text(po.status || 'DRAFT', 165, 49);

    // --- Addresses ---
    // Vendor Info (Bill From)
    doc.setFillColor(240, 240, 240);
    doc.rect(14, 75, 90, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('VENDOR (BILL FROM)', 18, 80);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(vendor.name || 'Vendor Name', 14, 90);
    doc.setFont('helvetica', 'normal');
    doc.text(vendor.address || 'Vendor Address', 14, 95, { maxWidth: 85 });
    doc.text(`GSTIN: ${vendor.gstin || '---'}`, 14, 110);
    doc.text(`Phone: ${vendor.phone || '---'}`, 14, 115);

    // Ship To Info
    doc.setFillColor(240, 240, 240);
    doc.rect(110, 75, 86, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('SHIP TO', 114, 80);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(company.name || 'Your Company Name', 110, 90);
    doc.setFont('helvetica', 'normal');
    doc.text(company.address || 'Your Shipping Address', 110, 95, { maxWidth: 85 });
    doc.text(`Contact: ${company.phone || '---'}`, 110, 110);

    // --- Items Table ---
    const tableColumn = ["#", "Description", "Part Number", "Qty", "Unit", "Price", "Total"];
    const tableRows = (po.items || []).map((item, index) => [
        index + 1,
        item.name,
        item.partNumber || '---',
        item.quantity,
        item.unit || 'pcs',
        item.price.toLocaleString('en-IN', { minimumFractionDigits: 2 }),
        (item.quantity * item.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })
    ]);

    doc.autoTable({
        startY: 125,
        head: [tableColumn],
        body: tableRows,
        theme: 'striped',
        headStyles: { fillColor: [44, 62, 80], textColor: [255, 255, 255] },
        styles: { fontSize: 9 },
        columnStyles: {
            0: { cellWidth: 10 },
            3: { halign: 'right' },
            5: { halign: 'right' },
            6: { halign: 'right' }
        }
    });

    // --- Totals ---
    const finalY = doc.lastAutoTable.finalY + 10;

    doc.setFont('helvetica', 'normal');
    doc.text('Subtotal:', 140, finalY);
    doc.text(`${(po.taxPercent || 0)}% Tax:`, 140, finalY + 7);
    if (po.discountAmount > 0) {
        doc.text(`Discount (${po.discountPercent}%):`, 140, finalY + 14);
    }
    doc.text('Shipping:', 140, finalY + 21);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('GRAND TOTAL:', 140, finalY + 30);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(po.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 }), 196, finalY, { align: 'right' });
    doc.text(po.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 }), 196, finalY + 7, { align: 'right' });
    if (po.discountAmount > 0) {
        doc.text(`- ${po.discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 196, finalY + 14, { align: 'right' });
    }
    doc.text((po.shipping || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }), 196, finalY + 21, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(po.total.toLocaleString('en-IN', { minimumFractionDigits: 2 }), 196, finalY + 30, { align: 'right' });

    // --- Footer ---
    const pageHeight = doc.internal.pageSize.height;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.text('Notes: ' + (po.notes || 'None'), 14, pageHeight - 30, { maxWidth: 180 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Authorized Signature', 150, pageHeight - 20);
    doc.line(140, pageHeight - 25, 196, pageHeight - 25);

    // Save the PDF
    doc.save(`PO_${po.orderId || 'Draft'}.pdf`);
};
