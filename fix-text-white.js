const fs = require('fs');
const glob = require('glob');

const files = glob.sync('d:/Project Aplikasi/PSAK413/regulator-dashboard/lib/*/components/*.tsx');

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  let hasChanges = false;

  // Find className="bg-[#059669] hover:bg-[#006e4a] ... " without text-white and add it
  content = content.replace(/className=\"bg-\[#059669\]([^\"]*)\"/g, (match, p1) => {
    if (!p1.includes('text-white')) {
      hasChanges = true;
      return `className="bg-[#059669] text-white${p1}"`;
    }
    return match;
  });

  if (hasChanges) {
    fs.writeFileSync(file, content, 'utf-8');
    console.log(`Re-added text-white in ${file}`);
  }
}
