import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType } from 'docx';
import { saveAs } from 'file-saver';

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleString();
};

export const generateItemHistoryDocx = async (items, filterStatus = 'all') => {
  try {
    console.log('generateItemHistoryDocx called with', (items && items.length) || 0, 'items, filter:', filterStatus);
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({
            children: [new TextRun({ text: 'LogiManage KDU - Orders History Report', bold: true, size: 28 })]
          }),
          new Paragraph({ children: [new TextRun(' ')] }),
          new Paragraph({ children: [new TextRun(`Report generated on: ${new Date().toLocaleString()}`)] }),
          new Paragraph({ children: [new TextRun(' ')] }),
        ]
      }]
    });

  // Build table header
  const tableRows = [];
  const header = new TableRow({
    children: [
      new TableCell({ width: { size: 15, type: WidthType.PERCENTAGE }, children: [new Paragraph('Order ID')] }),
      new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, children: [new Paragraph('Item Name')] }),
      new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, children: [new Paragraph('Quantity')] }),
      new TableCell({ width: { size: 15, type: WidthType.PERCENTAGE }, children: [new Paragraph('Status')] }),
      new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, children: [new Paragraph('Created Date')] }),
      new TableCell({ width: { size: 15, type: WidthType.PERCENTAGE }, children: [new Paragraph('Supplier')] })
    ]
  });

  tableRows.push(header);

  items.forEach(item => {
    tableRows.push(new TableRow({
      children: [
        new TableCell({ children: [new Paragraph(item.orderId || '')] }),
        new TableCell({ children: [new Paragraph(item.itemName || '')] }),
        new TableCell({ children: [new Paragraph(String(item.quantity || ''))] }),
        new TableCell({ children: [new Paragraph(item.status || '')] }),
        new TableCell({ children: [new Paragraph(formatDate(item.createdAt))] }),
        new TableCell({ children: [new Paragraph(item.supplierName || 'N/A')] })
      ]
    }));
  });

  const table = new Table({
    rows: tableRows,
    width: { size: 100, type: WidthType.PERCENTAGE }
  });

    // Append table to the first section
    if (doc.sections && doc.sections[0]) {
      doc.sections[0].children.push(table);
    }

    const packer = new Packer();
    const blob = await packer.toBlob(doc);
    console.log('Word document generated, size (bytes):', blob.size);
    saveAs(blob, 'LogiManage_Item_History.docx');
    console.log('saveAs called for LogiManage_Item_History.docx');
  } catch (err) {
    // Surface error to console so the UI isn't silent
    console.error('Error generating Word document:', err);
    // Attempt a simple HTML -> .doc fallback for browsers where docx fails
    try {
      console.warn('Falling back to HTML .doc export due to docx error');

      const escapeHtml = (str) => String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

      const rows = items.map(item => `
        <tr>
          <td>${escapeHtml(item.orderId || '')}</td>
          <td>${escapeHtml(item.itemName || '')}</td>
          <td>${escapeHtml(String(item.quantity || ''))}</td>
          <td>${escapeHtml(item.status || '')}</td>
          <td>${escapeHtml(formatDate(item.createdAt))}</td>
          <td>${escapeHtml(item.supplierName || 'N/A')}</td>
        </tr>
      `).join('\n');

      const html = `<!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>LogiManage Item History</title>
      </head>
      <body>
        <h1>LogiManage KDU - Orders History Report</h1>
        <p>Report generated on: ${new Date().toLocaleString()}</p>
        <table border="1" cellspacing="0" cellpadding="4">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Item Name</th>
              <th>Quantity</th>
              <th>Status</th>
              <th>Created Date</th>
              <th>Supplier</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </body>
      </html>`;

      const blob = new Blob([html], { type: 'application/msword' });
      saveAs(blob, 'LogiManage_Item_History.doc');
      console.log('Fallback .doc exported via HTML');
      return;
    } catch (fallbackErr) {
      console.error('Fallback export also failed:', fallbackErr);
      // rethrow original error to allow UI to show message
      throw err;
    }
  }
};

export default generateItemHistoryDocx;
