import jsPDF from 'jspdf';
import 'jspdf-autotable';

const getEffectiveQuantity = (item) => {
  return item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
    ? item.securityCheck.receivedQuantity 
    : item.quantity;
};

const formatDate = (dateString) => {
  if (!dateString) return 'Not specified';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getStatusLabel = (status) => {
  const statusMap = {
    'pending': 'Pending',
    'security-checked': 'Security Checked',
    'quality-checked': 'Quality Checked',
    'approved': 'Approved',
    'stored': 'Stored',
    'transferred': 'Transferred'
  };
  
  return statusMap[status] || status.charAt(0).toUpperCase() + status.slice(1);
};

export const generateItemHistoryPDF = (items, filterStatus = 'all') => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });
  
  doc.setFontSize(20);
  doc.setTextColor(30, 64, 175); 
  doc.text('LogiManage KDU - Oders History Report', 14, 15);
  
  doc.setFontSize(10);
  doc.setTextColor(75, 85, 99); 
  const reportDate = new Date().toLocaleString();
  doc.text(`Report generated on: ${reportDate}`, 14, 25);
  
  if (filterStatus !== 'all') {
    doc.text(`Filtered by status: ${getStatusLabel(filterStatus)}`, 14, 30);
  }
  
  doc.text(`Total items: ${items.length}`, 14, 35);
  
  const tableColumn = [
    "Order ID", 
    "Item Name", 
    "Quantity", 
    "Status", 
    "Created Date", 
    "Expected Delivery",
    "Supplier",
    "Security Check",
    "Quality Check",
    "Storage Location"
  ];
  
  const tableRows = items.map(item => [
    item.orderId,
    item.itemName,
    getEffectiveQuantity(item),
    getStatusLabel(item.status),
    formatDate(item.createdAt),
    formatDate(item.expectedDeliveryDate),
    item.supplierName || 'N/A',
    item.securityCheck && item.securityCheck.isReceived ? formatDate(item.securityCheck.receivedDate) : 'N/A',
    item.qualityCheck && item.qualityCheck.isInspected ? formatDate(item.qualityCheck.inspectionDate) : 'N/A',
    item.logisticsProcessing && item.logisticsProcessing.storageLocation ? item.logisticsProcessing.storageLocation : 'N/A'
  ]);
  
  doc.autoTable({
    head: [tableColumn],
    body: tableRows,
    startY: 40,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { 
      fillColor: [30, 64, 175], 
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    alternateRowStyles: { fillColor: [249, 250, 251] }, 
    margin: { top: 40, left: 14, right: 14, bottom: 20 },
    tableWidth: 'auto'
  });
  
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139); 
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 20, doc.internal.pageSize.getHeight() - 10);
    doc.text('LogiManage KDU System', 14, doc.internal.pageSize.getHeight() - 10);
  }
  
  doc.save('LogiManage_Item_History.pdf');
};

export const generateTransferHistoryPDF = (items, departmentFilter = 'all') => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  
  doc.setFontSize(18);
  doc.setTextColor(30, 64, 175); 
  doc.text('LogiManage KDU - Transfer History Report', 14, 15);
  
  doc.setFontSize(10);
  doc.setTextColor(75, 85, 99); 
  const reportDate = new Date().toLocaleString();
  doc.text(`Report generated on: ${reportDate}`, 14, 25);
  
  if (departmentFilter !== 'all') {
    doc.text(`Filtered by department: ${departmentFilter}`, 14, 30);
  }
  
  let transferCount = 0;
  items.forEach(item => {
    if (item.departmentTransfer && item.departmentTransfer.transferHistory) {
      transferCount += item.departmentTransfer.transferHistory.length;
    }
  });
  
  doc.text(`Total items: ${items.length} | Total transfers: ${transferCount}`, 14, 35);
  
  let yPos = 45;
  
  items.forEach((item, index) => {
    if (yPos > 250) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFontSize(12);
    doc.setTextColor(31, 41, 55);
    doc.text(`${index + 1}. ${item.itemName} (Order ID: ${item.orderId})`, 14, yPos);
    yPos += 7;
    
    doc.setFontSize(9);
    doc.setTextColor(75, 85, 99); 
    doc.text(`Quantity: ${getEffectiveQuantity(item)} | Status: ${getStatusLabel(item.status)}`, 14, yPos);
    yPos += 5;
    
    doc.text(`Storage Location: ${item.logisticsProcessing?.storageLocation || 'N/A'}`, 14, yPos);
    yPos += 10;
    
    if (item.departmentTransfer && item.departmentTransfer.transferHistory && item.departmentTransfer.transferHistory.length > 0) {
      const transferHistory = item.departmentTransfer.transferHistory;
      
      const filteredHistory = departmentFilter === 'all' 
        ? transferHistory 
        : transferHistory.filter(entry => entry.department === departmentFilter);
      
      if (filteredHistory.length > 0) {
        const transferTableColumn = [
          "Date", 
          "Department", 
          "Recipient", 
          "Quantity",
          "Notes"
        ];
        
        const transferTableRows = filteredHistory.map(entry => [
          formatDate(entry.date),
          entry.department,
          entry.recipientName,
          entry.quantity,
          entry.notes || 'N/A'
        ]);

        doc.autoTable({
          head: [transferTableColumn],
          body: transferTableRows,
          startY: yPos,
          styles: { fontSize: 8, cellPadding: 2 },
          headStyles: { 
            fillColor: [30, 64, 175], 
            textColor: [255, 255, 255],
            fontStyle: 'bold'
          },
          alternateRowStyles: { fillColor: [249, 250, 251] }, 
          margin: { left: 14, right: 14 },
          tableWidth: 'auto'
        });
        
        yPos = doc.lastAutoTable.finalY + 15;
      } else {
        doc.text('No transfers matching the filter criteria', 14, yPos);
        yPos += 15;
      }
    } else {
      doc.text('No transfer history available', 14, yPos);
      yPos += 15;
    }
    
    doc.setDrawColor(229, 231, 235); 
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.line(14, yPos - 7, pageWidth - 14, yPos - 7);
  });
  
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139); 
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 20, doc.internal.pageSize.getHeight() - 10);
    doc.text('LogiManage KDU System', 14, doc.internal.pageSize.getHeight() - 10);
  }
  
  doc.save('LogiManage_Transfer_History.pdf');
};

export const generateItemTransferDetailPDF = (item) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  
  doc.setFontSize(16);
  doc.setTextColor(30, 64, 175); 
  doc.text('LogiManage KDU - Item Transfer Details', 14, 15);
  
  doc.setFontSize(14);
  doc.setTextColor(31, 41, 55);
  doc.text(`${item.itemName} (Order ID: ${item.orderId})`, 14, 25);
  
  doc.setFontSize(10);
  doc.setTextColor(75, 85, 99); 
  
  let yPos = 35;
  const leftColumn = 14;
  const rightColumn = 105;
  
  doc.text(`Order ID: ${item.orderId}`, leftColumn, yPos);
  yPos += 7;
  doc.text(`Item Name: ${item.itemName}`, leftColumn, yPos);
  yPos += 7;
  doc.text(`Quantity: ${getEffectiveQuantity(item)}`, leftColumn, yPos);
  yPos += 7;
  doc.text(`Status: ${getStatusLabel(item.status)}`, leftColumn, yPos);
  yPos += 7;
  doc.text(`Created: ${formatDate(item.createdAt)}`, leftColumn, yPos);
  
  yPos = 35;
  
  doc.text(`Supplier: ${item.supplierName || 'N/A'}`, rightColumn, yPos);
  yPos += 7;
  doc.text(`Storage Location: ${item.logisticsProcessing?.storageLocation || 'N/A'}`, rightColumn, yPos);
  yPos += 7;
  doc.text(`Expected Delivery: ${formatDate(item.expectedDeliveryDate)}`, rightColumn, yPos);
  yPos += 7;
  
  const storedQuantity = item.logisticsProcessing?.storedQuantity || getEffectiveQuantity(item);
  const transferredQuantity = item.departmentTransfer?.transferredQuantity || 0;
  
  doc.text(`Stored Quantity: ${storedQuantity}`, rightColumn, yPos);
  yPos += 7;
  doc.text(`Transferred Quantity: ${transferredQuantity}`, rightColumn, yPos);
  
  yPos = 70;
  
  doc.setFontSize(12);
  doc.setTextColor(31, 41, 55); 
  doc.text('Transfer History', 14, yPos);
  yPos += 10;
  
  if (item.departmentTransfer && item.departmentTransfer.transferHistory && item.departmentTransfer.transferHistory.length > 0) {
    const transferTableColumn = [
      "Date", 
      "Department", 
      "Recipient", 
      "Quantity",
      "Notes"
    ];
    
    const transferTableRows = item.departmentTransfer.transferHistory.map(entry => [
      formatDate(entry.date),
      entry.department,
      entry.recipientName,
      entry.quantity,
      entry.notes || 'N/A'
    ]);
    
    doc.autoTable({
      head: [transferTableColumn],
      body: transferTableRows,
      startY: yPos,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { 
        fillColor: [30, 64, 175], 
        textColor: [255, 255, 255],
        fontStyle: 'bold'
      },
      alternateRowStyles: { fillColor: [249, 250, 251] }, 
      margin: { left: 14, right: 14 },
      tableWidth: 'auto'
    });
  } else {
    doc.setFontSize(10);
    doc.setTextColor(75, 85, 99); 
    doc.text('No transfer history available for this item', 14, yPos);
  }
 
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); 
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.text('LogiManage KDU System', 14, doc.internal.pageSize.getHeight() - 10);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, pageWidth - 70, doc.internal.pageSize.getHeight() - 10);
 
  doc.save(`LogiManage_Item_${item.orderId}.pdf`);
};
