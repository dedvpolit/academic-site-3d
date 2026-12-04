// Проверка медиафайлов: node tools/check-media.js  (запускать из папки сайта)
// Показывает, каких файлов не хватает, и проверяет, что все src/poster в HTML указывают на существующие файлы.
const fs = require('fs'), path = require('path');
const need = [];
for (let i = 1; i <= 8; i++) need.push(['assets/images/ai-0' + i + '.jpg', 400]);
need.push(['assets/images/video-poster.jpg', 400], ['assets/video/avatar-ru.mp4', 25600], ['assets/video/avatar-en.mp4', 25600], ['assets/video/avatar-kk.mp4', 25600], ['assets/audio/background.mp3', 5120]);
let missing = 0;
for (const [f, maxKb] of need) {
  if (!fs.existsSync(f)) { console.log('НЕТ     ', f); missing++; continue; }
  const kb = Math.round(fs.statSync(f).size / 1024);
  console.log(kb > maxKb ? 'БОЛЬШОЙ' : 'ОК      ', f, kb + ' КБ (лимит ' + maxKb + ')');
}
for (const h of fs.readdirSync('.').filter(f => f.endsWith('.html'))) {
  const t = fs.readFileSync(h, 'utf8');
  for (const m of t.matchAll(/(?:src|href|poster)="([^"#:?]+)"/g)) {
    if (!fs.existsSync(path.join('.', m[1]))) console.log('БИТАЯ ССЫЛКА в ' + h + ': ' + m[1]);
  }
}
console.log(missing ? '\nНе хватает файлов: ' + missing : '\nВсе медиафайлы на месте');
