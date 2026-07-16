const fs = require('fs');
const path = require('path');

async function testUpload() {
  const filePath = "C:\\Users\\Krishna Darak\\Downloads\\ET ● Mumbai ● 15‹07‹2026.pdf";
  
  if (!fs.existsSync(filePath)) {
    console.error("Test file does not exist:", filePath);
    return;
  }
  
  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: 'application/pdf' });
  const formData = new FormData();
  formData.append('file', blob, path.basename(filePath));

  console.log("Sending upload request...");
  try {
    const response = await fetch('http://localhost:3000/api/upload', {
      method: 'POST',
      body: formData,
    });
    
    const result = await response.json();
    console.log("Response:", response.status, result);
  } catch (err) {
    console.error("Fetch error:", err);
  }
}

testUpload();
