const { jsPDF } = require("jspdf");
const autoTable = require("jspdf-autotable");

try {
  const doc = new jsPDF();
  doc.text("Hello", 10, 10);
  
  // Try passing doc directly instead of using doc.autoTable
  if (typeof autoTable === 'function') {
    autoTable(doc, {
      head: [['Name', 'Email']],
      body: [['John', 'john@example.com']]
    });
    console.log("jsPDF and autoTable work in Node!");
  } else if (autoTable && typeof autoTable.default === 'function') {
    autoTable.default(doc, {
      head: [['Name', 'Email']],
      body: [['John', 'john@example.com']]
    });
    console.log("jsPDF and autoTable work via .default in Node!");
  } else {
    console.log("autoTable is not a function:", autoTable);
  }
} catch (e) {
  console.error("Error:", e);
}
