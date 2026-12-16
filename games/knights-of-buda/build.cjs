const fs=require('fs');
process.chdir(__dirname);
fs.mkdirSync('dist',{recursive:true});
const code=['loom','scene','knights','motion','sound','combat','ui','play'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n');
new Function(code);
fs.writeFileSync('dist/Violet.html',fs.readFileSync('header.html','utf8')+'\n<script>\n'+code+'\n</script>\n</body></html>\n');
