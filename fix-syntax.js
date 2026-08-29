const fs = require('fs');
const glob = require('glob');

const files = glob.sync('d:/Project Aplikasi/PSAK413/regulator-dashboard/lib/*/components/*.tsx');

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  let hasChanges = false;

  // Fix syntax error introduced by previous patch
  // className={hover:opacity-90 transition-opacity `...`}
  // to
  // className={`hover:opacity-90 transition-opacity ...`}
  
  if (content.includes('className={hover:opacity-90 transition-opacity `')) {
    content = content.replace(/className=\{hover:opacity-90 transition-opacity \`/g, 'className={`hover:opacity-90 transition-opacity ');
    hasChanges = true;
  }
  
  if (content.includes('className={hover:opacity-90 transition-opacity "')) {
    content = content.replace(/className=\{hover:opacity-90 transition-opacity "/g, 'className={`hover:opacity-90 transition-opacity ');
    hasChanges = true;
  }
  
  // also fix hover: inside the literal string which was left over: 'hover:' -> ''
  content = content.replace(/'hover:'\}/g, "''}");
  
  if (hasChanges) {
    fs.writeFileSync(file, content, 'utf-8');
    console.log(`Fixed syntax in ${file}`);
  }
}
