import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { AssessInput, CopayInput, LeadInput, type TAssessInput, type TCopayInput } from '../types.js';

export const router = Router();
const RULESET_VERSION = 'tw_ltc2_mvp_0.1';

// ① 資格快篩（簡化規則示例）
router.post('/assess', (req, res) => {
  const input = AssessInput.parse(req.body) as TAssessInput;
  let eligible = false, range: string | null = null;

  if (input.ageBand === '65+' && input.adlCount >= 1) { eligible = true; range = 'L2–L4'; }
  if (input.ageBand === '50-64' && input.adlCount >= 3) { eligible = true; range = 'L2–L4'; }
  if (input.recentHospitalization && input.adlCount >= 1) { eligible = true; range = 'L2–L5'; }

  res.json({
    eligible,
    levelRange: eligible ? range : null,
    nextSteps: eligible ? ['撥打 1966','聯繫縣市照管中心'] : ['仍可諮詢照管中心取得建議'],
    ruleset: RULESET_VERSION
  });
});

// ② 自付額區間（超精簡示意）
const BASE = { L2: 6000, L3: 9000, L4: 12000, L5: 15000, L6: 18000, L7: 21000, L8: 24000 } as const;
const COPAY = { general: 0.2, 'mid-low': 0.05, low: 0 } as const; // 20%/5%/0%
const SERVICE_WEIGHT = { home: 0.5, daycare: 0.4, respite: 0.1 } as const; // 假設比例

router.post('/copay', (req, res) => {
  const input = CopayInput.parse(req.body) as TCopayInput;
  const cap = BASE[input.level];
  const ratio = COPAY[input.economy];

  // 以服務頻率加權（示意），計算一個使用額度，再乘以部分負擔
  const usage = input.services.reduce((s, it) => s + it.freqPerWeek * (SERVICE_WEIGHT[it.code] ?? 0), 0);
  const used = Math.min(cap, Math.round(cap * Math.min(1, usage / 5)));
  const copay = Math.round(used * ratio);
  const min = Math.round(copay * 0.8), max = Math.round(copay * 1.2);

  res.json({
    min, max,
    breakdown: input.services.map(s => ({ code: s.code, portion: s.freqPerWeek })),
    assumptions: ['示意口徑，實際以照管中心核定為準'],
    ruleset: RULESET_VERSION
  });
});

// ③ 縣市模板（先用靜態假資料）
const locales: Record<string, any> = {
  '臺北市': { processSteps:['申請','到府評估','核定','啟動'], contacts:[{name:'臺北市照管中心', tel:'02-1966', url:'https://www.gov.taipei/'}], docChecklist:['身分證','戶口名簿','同意書'], avgWaitNotes:'約 11–14 個工作天（示意）' },
  '新北市': { processSteps:['申請','評估','核定','啟動'], contacts:[{name:'新北市照管中心', tel:'02-1966', url:'https://www.ntpc.gov.tw/'}], docChecklist:['身分證','同意書'], avgWaitNotes:'示意' }
};
router.get('/locale/:city', (req, res) => {
  const data = locales[req.params.city];
  if (!data) return res.status(404).json({ error: 'city_not_found' });
  res.json({ city: req.params.city, ...data, ruleset: RULESET_VERSION });
});

// ④ 線索寫入
router.post('/leads', (req, res) => {
  const input = LeadInput.parse(req.body);
  const stmt = db.prepare(`INSERT INTO leads (name, phone, email, city, service, provider_id, payload)
                           VALUES (@name,@phone,@email,@city,@service,@providerId,@payload)`);
  stmt.run({
    ...input,
    payload: JSON.stringify(input.extra ?? {})
  });
  res.status(201).json({ ok: true });
});

// ⑤ 版本/狀態
router.get('/status', (_req, res) => res.json({ ruleset: RULESET_VERSION, time: new Date().toISOString() }));
