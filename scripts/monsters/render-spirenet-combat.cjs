const snapshot = require('../../data/monsters/spirenet-combat.json');
const colors = require('../cards/pool-colors.cjs');
const roles = ['Ironclad', 'Silent', 'Regent', 'Necrobinder', 'Defect', 'Fool'];
module.exports = item => {
  if (!['Boss', 'Elite'].includes(item.type)) return '';
  return '<section class="monster-combat-stats" aria-label="各角色均損血" data-source="' + snapshot.source + '" data-checked-at="' + snapshot.checkedAt + '"><dl>' + roles.map(name => {
    const role = name.toLowerCase(), record = snapshot.roles[role]?.encounters[item.id];
    const value = record?.averageHpLoss, available = Number.isFinite(value), text = available ? '-' + value.toFixed(2) + ' HP' : '—';
    return '<div class="monster-role-stat" data-role="' + role + '" style="--role-color:' + colors[name] + '"><dt><img src="assets/cards/icons/' + role + '.webp" alt="' + name + '" title="' + name + '" width="28" height="28"></dt><dd' + (available ? ' data-hp-loss="' + value + '" title="' + record.fights + ' 場戰鬥"' : ' data-missing="true"') + ' aria-label="' + name + '：均損血 ' + (available ? text : '尚無資料') + '">' + text + '</dd></div>';
  }).join('') + '</dl></section>';
};
