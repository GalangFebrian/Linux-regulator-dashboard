const { jsPDF } = require("jspdf");
require("jspdf-autotable");

try {
  const doc = new jsPDF();
  doc.text("Hello", 10, 10);
  doc.autoTable({
    head: [['Name', 'Email']],
    body: [['John', 'john@example.com']]
  });
  console.log("jsPDF and autoTable work in Node!");
} catch (e) {
  console.error("Error:", e);
}
