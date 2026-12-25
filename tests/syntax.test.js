/* Quick to fail: a slip in any file would otherwise show up as every browser test timing out */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '../app');
test('every file in the app can be read as JavaScript', () => {
  for (const f of fs.readdirSync(APP).filter(f => f.endsWith('.js'))) assert.doesNotThrow(() => new vm.Script(fs.readFileSync(path.join(APP, f), 'utf8'), { filename: f }), f);
});
