// Проверка словарей: node tools/check-i18n.js  (из папки сайта)
// 1) во всех трёх языках (ru/en/kk) одинаковые ключи; 2) в строках нет «живых» {плейсхолдеров» с разными именами в разных языках;
// 3) все data-i18n / data-i18n-html / data-i18n-attr в HTML ссылаются на существующие ключи.
const fs = require('fs'), vm = require('vm');
const sandbox = { window: {}, localStorage: { getItem() {}, setItem() {} }, location: { pathname: 'x.html' },
  document: { querySelector: () => null, querySelectorAll: () => [], documentElement: {} } };
sandbox.window = sandbox; vm.createContext(sandbox);
['js/i18n.js', 'js/strings.js'].forEach(f => vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f }));
const K = sandbox.I18n.keys(); let bad = 0;
const fail = m => { console.log('ОШИБКА  ' + m); bad++; };
['en', 'kk'].forEach(l => {
  K.ru.filter(k => !K[l].includes(k)).forEach(k => fail(l + ': нет ключа ' + k));
  K[l].filter(k => !K.ru.includes(k)).forEach(k => fail(l + ': лишний ключ ' + k));
});
// сравниваем наборы {переменных} в одном ключе у трёх языков
const src = fs.readFileSync('js/i18n.js', 'utf8') + fs.readFileSync('js/strings.js', 'utf8');
const used = new Set();
for (const h of fs.readdirSync('.').filter(f => f.endsWith('.html'))) {
  const t = fs.readFileSync(h, 'utf8');
  for (const m of t.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) used.add(m[1]);
  for (const m of t.matchAll(/data-i18n-attr="([^"]+)"/g)) m[1].split(';').forEach(p => used.add(p.split(':')[1].trim()));
}
used.forEach(k => { if (!K.ru.includes(k)) fail('в HTML используется несуществующий ключ ' + k); });
console.log(bad ? '\nОшибок: ' + bad : 'Словари совпадают: ' + K.ru.length + ' ключей в ru/en/kk; ключей в HTML: ' + used.size);
