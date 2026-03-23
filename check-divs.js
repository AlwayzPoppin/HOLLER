const fs = require('fs');

const content = fs.readFileSync('src/app/components/favor-detail/favor-detail.ts', 'utf8');

const templateStart = content.indexOf('`');
const templateEnd = content.lastIndexOf('`');
const template = content.substring(templateStart, templateEnd + 1);

let openDivs = 0;
const lines = template.split('\n');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Ignore comments that might contain divs
  if (line.trim().startsWith('<!--')) {
    continue;
  }
  
  const opens = (line.match(/<div(\s|>)/g) || []).length;
  const closes = (line.match(/<\/div>/g) || []).length;
  
  openDivs += opens;
  openDivs -= closes;
  
  if (opens > 0 || closes > 0) {
    console.log(`L${i + 47} (${openDivs}): ${line.trim()}`);
  }
}

console.log('Final open div count (should be 0):', openDivs);
