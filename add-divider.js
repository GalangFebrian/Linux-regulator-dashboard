const fs = require('fs');
const dirs = fs.readdirSync('./lib').filter(d => d.startsWith('laporan-'));
for (const dir of dirs) {
    const compDir = './lib/' + dir + '/components';
    if (!fs.existsSync(compDir)) continue;
    const files = fs.readdirSync(compDir).filter(f => f.endsWith('View.tsx'));
    for (const f of files) {
        const filePath = compDir + '/' + f;
        let content = fs.readFileSync(filePath, 'utf-8');
        
        // Remove old styles
        content = content.replace(/<div className="px-4 md:px-8">\s*<div className="border-b-\[4px\] border-double border-slate-300 w-full mb-6"><\/div>\s*<\/div>\s*/g, '');
        content = content.replace(/<div className="border-b-\[4px\] border-double border-slate-300 w-full mb-6"><\/div>\s*/g, '');
        content = content.replace(/<div className="px-4 md:px-8">\s*<div className="border-b-2 border-slate-300 w-full mb-6"><\/div>\s*<\/div>\s*/g, '');

        // Add standard divider before Filter Box
        content = content.replace(/(\{\/\*\s*(?:Metadata\/)?Filter Box\s*\*\/\})/g, '<div className="px-4 md:px-8">\n          <div className="border-b-2 border-slate-300 w-full mb-6"><\/div>\n        </div>\n\n        ');
        
        fs.writeFileSync(filePath, content);
    }
}
console.log('Done');
