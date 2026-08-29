const fs = require('fs');
const glob = require('glob');

const files = glob.sync('d:/Project Aplikasi/PSAK413/regulator-dashboard/lib/*/components/*.tsx');

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  let hasChanges = false;

  if (content.includes('|| "#00875A"')) {
    content = content.replace(/\|\| "#00875A"/g, '|| "#059669"');
    hasChanges = true;
  }
  
  if (content.includes('bg-[#00875A]')) {
    content = content.replace(/bg-\[#00875A\]/g, 'bg-[#059669]');
    hasChanges = true;
  }

  if (hasChanges) {
    fs.writeFileSync(file, content, 'utf-8');
    console.log(`Fixed fallback color in ${file}`);
  }
}
