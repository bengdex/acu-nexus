// 針方深連結的純函式測試：位址產生／解析要對得上，且不吃掉穴位位址。
import { rxHashOf, parseRxHash, rxUrlOf } from '../site/src/ui/rx-hash';

let pass = 0;
let fail = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got);
  const w = JSON.stringify(want);
  if (g === w) { pass++; return; }
  fail++;
  console.error(`  ✗ ${name}\n    got  ${g}\n    want ${w}`);
};

// 產生（含倪師針方）
eq('tb 只亮主配穴', rxHashOf('tb:RX-TB-018'), '#rx=RX-TB-018');
eq('tbmod 連加減亮', rxHashOf('tbmod:RX-TB-018'), '#rx=RX-TB-018,mod');
eq('倪師針方', rxHashOf('ni:RX-NH-001'), '#rx=RX-NH-001');
eq('倪師針方不走加減層', rxHashOf('tbmod:RX-NH-001'), '#rx=RX-NH-001,mod');
eq('穴位碼不給位址', rxHashOf('LU5'), null);
eq('特定穴分組不給位址', rxHashOf('shu:LU'), null);
eq('自訂組合不給位址', rxHashOf('custom:abc'), null);
eq('null 安全', rxHashOf(null), null);

// 解析
eq('解析基本', parseRxHash('#rx=RX-TB-001'), { id: 'RX-TB-001', mod: false });
eq('解析加減', parseRxHash('#rx=RX-TB-001,mod'), { id: 'RX-TB-001', mod: true });
eq('無 # 也吃', parseRxHash('rx=RX-TB-042'), { id: 'RX-TB-042', mod: false });
eq('解析倪師針方', parseRxHash('#rx=RX-NH-011'), { id: 'RX-NH-011', mod: false });
eq('穴位位址不誤判', parseRxHash('#LU5_L'), null);
eq('殘缺 id 不誤判', parseRxHash('#rx=RX-TB-18'), null);
eq('未知後綴不誤判', parseRxHash('#rx=RX-TB-018,modx'), null);

// 往返
for (const id of ['RX-TB-001', 'RX-TB-018', 'RX-TB-042', 'RX-NH-001']) {
  const h = rxHashOf(`tb:${id}`)!;
  eq(`往返 ${id}`, parseRxHash(h), { id, mod: false });
  const hm = rxHashOf(`tbmod:${id}`)!;
  eq(`往返(加減) ${id}`, parseRxHash(hm), { id, mod: true });
}

// 完整網址
eq('網址不亮加減', rxUrlOf('https://x/', 'RX-TB-018', false), 'https://x/#rx=RX-TB-018');
eq('網址亮加減', rxUrlOf('https://x/', 'RX-TB-018', true), 'https://x/#rx=RX-TB-018,mod');

console.log(`rx-hash：通過 ${pass}，失敗 ${fail}`);
if (fail) process.exit(1);
