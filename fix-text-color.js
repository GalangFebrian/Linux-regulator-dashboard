const fs = require('fs');
const glob = require('glob');

const files = glob.sync('d:/Project Aplikasi/PSAK413/regulator-dashboard/lib/*/components/*.tsx');

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  let hasChanges = false;

  // Append color: 'white' to the style object
  if (content.includes('backgroundColor: theme?.color_btn_dwnld || "#00875A" }')) {
    content = content.replace(/backgroundColor: theme\?\.color_btn_dwnld \|\| "#00875A" \}/g, 'backgroundColor: theme?.color_btn_dwnld || "#00875A", color: "#ffffff" }');
    hasChanges = true;
  }
  
  if (content.includes('backgroundColor: theme?.color_btn_fltr_reprt || "#00875A" }')) {
    content = content.replace(/backgroundColor: theme\?\.color_btn_fltr_reprt \|\| "#00875A" \}/g, 'backgroundColor: theme?.color_btn_fltr_reprt || "#00875A", color: "#ffffff" }');
    hasChanges = true;
  }

  // Also remove the confusing class text-white if we use inline style to prevent confusion
  content = content.replace(/text-white/g, '');

  if (hasChanges) {
    fs.writeFileSync(file, content, 'utf-8');
    console.log(`Fixed text color in ${file}`);
  }
}
