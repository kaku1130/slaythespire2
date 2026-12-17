process.chdir(require('node:path').resolve(__dirname, '../..'));
const fs = require('node:fs'), assert = require('node:assert/strict');
const base = 'https://spirenet.dev/data/';
const roles = ['ironclad', 'silent', 'regent', 'necrobinder', 'defect'];
const encounters = require('../../data/monsters/catalog.json').items.filter(item => ['Boss', 'Elite'].includes(item.type));
async function get(file) {
  const response = await fetch(new URL(file, base));
  assert(response.ok, 'Unable to load ' + file);
  return response.json();
}
(async () => {
  const index = await get('data/versions.json');
  const version = index.versions.find(item => item.id === index.default_version);
  assert(version, 'Missing default version');
  const entries = await Promise.all(roles.map(async role => {
    const dataPath = version.data_dir + '/' + role + '.json';
    const data = await get(dataPath + '?v=' + version.build_hash);
    assert(Array.isArray(data.matchups?.bosses) && Array.isArray(data.matchups?.elites));
    const records = [...data.matchups.bosses, ...data.matchups.elites];
    const combat = Object.fromEntries(encounters.map(item => {
      const sourceId = item.id.slice(item.region.length + 1).replaceAll('-', '_').toUpperCase();
      const matches = records.filter(record => record.id === sourceId && record.room === item.type);
      assert.equal(matches.length, 1, role + ': missing or ambiguous encounter ' + item.id);
      const record = matches[0];
      assert(Number.isFinite(record.avg_hp_loss) && record.avg_hp_loss >= 0 && record.fights > 0, sourceId);
      return [item.id, {sourceId, averageHpLoss: record.avg_hp_loss, fights: record.fights}];
    }));
    console.log(role + ': ' + Object.keys(combat).length + ' Boss/Elite encounters');
    return [role, {source: base + '#' + role + '/combat', dataSource: new URL(dataPath, base).href, encounters: combat}];
  }));
  const snapshot = {source: base, checkedAt: new Date().toISOString(), version: version.id, gameVersion: version.game_version,
    sourceBuild: version.build_hash, sourceGeneratedAt: version.generated_at_utc, roles: Object.fromEntries(entries)};
  fs.writeFileSync('data/monsters/spirenet-combat.json', JSON.stringify(snapshot, null, 2) + '\n');
})().catch(error => {console.error(error); process.exitCode = 1;});
