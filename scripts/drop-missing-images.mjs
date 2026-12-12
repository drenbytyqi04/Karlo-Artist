// Runs before every build. If a photo was deleted in the admin panel's Media
// library while a page still uses it, the build would stop and nothing would
// be published. Instead, leave that photo out of the page (in the build only;
// the content files in git are not changed) and print a warning.
import fs from 'node:fs';
import path from 'node:path';

const root = 'src/content';
const isImage = /\.(jpe?g|png|webp|gif|avif|tiff?)$/i;
const unquote = (s) => s.trim().replace(/^["']|["']$/g, '');
const missing = (file, ref) => isImage.test(ref) && ref.startsWith('.') && !fs.existsSync(path.resolve(path.dirname(file), ref));

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith('.md') ? [path.join(dir, d.name)] : [],
  );

let dropped = 0;
for (const file of walk(root)) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // A list item that starts with a photo: "  - src: ../../assets/x.jpg"
    const item = line.match(/^(\s*)- src:\s*(.+)$/);
    if (item && missing(file, unquote(item[2]))) {
      const indent = item[1].length;
      // skip the item's other fields (lines indented deeper than its "-")
      while (i + 1 < lines.length && /^\s*/.exec(lines[i + 1])[0].length > indent && lines[i + 1].trim() !== '') i++;
      console.warn(`[missing photo] ${file}: ${unquote(item[2])} left out`);
      dropped++;
      continue;
    }
    // A single photo field: "cover: ../../assets/x.jpg" or "portrait: ..."
    const field = line.match(/^(\s*)(cover|portrait|src):\s*(.+)$/);
    if (field && missing(file, unquote(field[3]))) {
      console.warn(`[missing photo] ${file}: ${unquote(field[3])} left out`);
      dropped++;
      continue;
    }
    out.push(line);
  }
  if (out.length !== lines.length) fs.writeFileSync(file, out.join('\n'));
}
if (dropped) console.warn(`[missing photo] ${dropped} photo(s) left out of the build. Upload them again in the admin panel.`);
