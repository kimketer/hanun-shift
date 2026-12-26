// 기상청 단기·중기예보를 받아 시·군·구마다 weather/<지역코드>.json 을 만든다(GitHub 예약작업용, 의존 패키지 0).
// 서비스키는 환경변수 KMA_SERVICE_KEY 로만 받는다. ★키가 든 주소는 어떤 오류·기록에도 남기지 않는다(공개 저장소).
//   node kma.mjs check   키·기상청 접속·중기예보 승인만 확인(파일을 만들지 않는다)
//   node kma.mjs         파일 만들기
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HOST = 'https://apis.data.go.kr/1360000';
const HOUR = 3600_000;

// ---- 시각 (한국 시각을 UTC 값으로 다룬다) ----
export const kstNow = (now = Date.now()) => new Date(now + 9 * HOUR);
const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
const dash = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 24 * HOUR).toISOString().slice(0, 10);

/** 단기예보 발표 02·05·…·23시. 발표 15분 뒤부터 그 판을 쓴다. */
export function shortBase(now = Date.now()) {
  const d = new Date(kstNow(now).getTime() - 15 * 60_000);
  let h = Math.floor((d.getUTCHours() - 2) / 3) * 3 + 2;
  if (h < 0) {
    d.setTime(d.getTime() - 24 * HOUR);
    h = 23;
  }
  return { base_date: ymd(d), base_time: `${String(h).padStart(2, '0')}00` };
}

/** 중기예보는 2026-11-26 이후 하루 1번 18시 발표(data.go.kr 15059468). 18시 15분 전에는 전날 판을 쓴다. */
export function midTm(now = Date.now()) {
  const d = new Date(kstNow(now).getTime() - 15 * 60_000);
  if (d.getUTCHours() >= 18) return `${ymd(d)}1800`;
  return `${ymd(new Date(d.getTime() - 24 * HOUR))}1800`;
}

// ---- 격자·구역 ----
/** 위경도 → 단기예보 5km 격자(Lambert 정각원추) */
export function grid(lat, lon) {
  const D = Math.PI / 180;
  const re = 6371.00877 / 5;
  const s1 = 30 * D;
  const s2 = 60 * D;
  const t = (a) => Math.tan(Math.PI / 4 + a / 2);
  const sn = Math.log(Math.cos(s1) / Math.cos(s2)) / Math.log(t(s2) / t(s1));
  const sf = (t(s1) ** sn * Math.cos(s1)) / sn;
  const ro = (re * sf) / t(38 * D) ** sn;
  const ra = (re * sf) / t(lat * D) ** sn;
  const th = (lon - 126) * D * sn;
  return { nx: Math.floor(ra * Math.sin(th) + 43 + 0.5), ny: Math.floor(ro - ra * Math.cos(th) + 136 + 0.5) };
}

// 중기예보 구역: [육상(날씨·비), 기온]
const MID = {
  서울특별시: ['11B00000', '11B10101'],
  인천광역시: ['11B00000', '11B20201'],
  경기도: ['11B00000', '11B20601'],
  부산광역시: ['11H20000', '11H20201'],
  울산광역시: ['11H20000', '11H20101'],
  경상남도: ['11H20000', '11H20301'],
  대구광역시: ['11H10000', '11H10701'],
  경상북도: ['11H10000', '11H10501'],
  대전광역시: ['11C20000', '11C20401'],
  세종특별자치시: ['11C20000', '11C20404'],
  충청남도: ['11C20000', '11C20301'],
  충청북도: ['11C10000', '11C10301'],
  전북특별자치도: ['11F10000', '11F10201'],
  전남광주통합특별시: ['11F20000', '21F20801'],
  강원특별자치도: ['11D10000', '11D10301'],
  제주특별자치도: ['11G00000', '11G00201'],
};
export function midCodes(sido, name) {
  if (sido === '강원특별자치도' && /^(강릉|고성|동해|삼척|속초|양양|태백)/.test(name)) return ['11D20000', '11D20501'];
  if (sido === '전남광주통합특별시') {
    if (/^(동구|서구|남구|북구|광산구)$/.test(name)) return ['11F20000', '11F20501'];
    if (/^(여수|순천|광양)/.test(name)) return ['11F20000', '11F20401'];
  }
  const codes = MID[sido];
  if (!codes) throw new Error(`중기예보 구역이 없는 시·도: ${sido}`);
  return codes;
}

export const districts = (regions) => Object.entries(regions).flatMap(([sido, rows]) => rows.map(([code, name, lat, lon]) => ({ code, sido, name, ...grid(lat, lon), mid: midCodes(sido, name) })));

// ---- 값 읽기 ----
const num = (v) => {
  const n = v === '' || v === null || v === undefined ? NaN : Number(v);
  return Number.isFinite(n) && Math.abs(n) < 900 ? n : null; // ±900 이상은 기상청의 '값 없음'
};
/** "강수없음"·"1mm 미만"·"30.0~50.0mm" 같은 강수·적설 글자 → 수 */
export function amount(v, trace) {
  if (!v || /없음/.test(v)) return 0;
  if (/미만/.test(v)) return trace;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

/** 체감온도: 5~9월은 습도(기상청 여름 식), 그 밖은 바람(겨울 식). 해당이 없으면 기온 그대로. */
export function feelsLike(temp, wind, humidity, month) {
  const r = (v) => Math.round(v * 10) / 10;
  if (month >= 5 && month <= 9) {
    if (humidity === null) return temp;
    const tw =
      temp * Math.atan(0.151977 * Math.sqrt(humidity + 8.313659)) +
      Math.atan(temp + humidity) -
      Math.atan(humidity - 1.67633) +
      0.00391838 * humidity ** 1.5 * Math.atan(0.023101 * humidity) -
      4.686035;
    return r(-0.2442 + 0.55399 * tw + 0.45535 * temp - 0.0022 * tw * tw + 0.00278 * tw * temp + 3.0);
  }
  const v = (wind ?? 0) * 3.6;
  if (temp > 10 || v < 4.8) return temp;
  return r(13.12 + 0.6215 * temp - 11.37 * v ** 0.16 + 0.3965 * temp * v ** 0.16);
}

function skyOfShort(sky, pty) {
  if (pty === '3') return 'snow';
  if (pty === '1' || pty === '2' || pty === '4') return 'rain';
  return sky === '1' ? 'clear' : sky === '3' ? 'partly' : sky === '4' ? 'overcast' : undefined;
}
export function skyOfMid(text) {
  if (/눈/.test(text)) return 'snow';
  if (/비|소나기/.test(text)) return 'rain';
  if (/흐림/.test(text)) return 'overcast';
  if (/구름/.test(text)) return 'partly';
  return /맑음/.test(text) ? 'clear' : undefined;
}

/** getVilageFcst 항목 → { hours, extremes(TMN·TMX) } */
export function parseShort(items) {
  const at = {};
  const extremes = {};
  for (const it of items) {
    const date = dash(it.fcstDate);
    if (it.category === 'TMN' || it.category === 'TMX') (extremes[date] ??= {})[it.category] = num(it.fcstValue);
    else (at[`${date}T${it.fcstTime.slice(0, 2)}`] ??= {})[it.category] = it.fcstValue;
  }
  const hours = {};
  for (const [key, v] of Object.entries(at)) {
    const temp = num(v.TMP);
    if (temp === null) continue;
    const wind = num(v.WSD) ?? 0;
    const pty = v.PTY ?? '0';
    const hour = Number(key.slice(11));
    let snow = amount(v.SNO, 0.3);
    if (pty === '3' && snow === 0) snow = 0.1;
    hours[key] = {
      temp,
      feels: feelsLike(temp, wind, num(v.REH), Number(key.slice(5, 7))),
      rainProb: num(v.POP) ?? 0,
      precip: amount(v.PCP, 0.5),
      snow,
      wind,
      sky: skyOfShort(v.SKY, pty),
      night: hour < 7 || hour >= 19,
    };
  }
  return { hours, extremes };
}

/** 중기 육상(land)·기온(ta) 한 건씩 → 날짜별 하루 값. 기온이나 육상(날씨·비) 값이 없는 날은 만들지 않는다. */
export function parseMid(land, ta, tmFc) {
  const base = dash(tmFc.slice(0, 8));
  const days = {};
  for (let d = 3; d <= 10; d++) {
    const min = num(ta?.[`taMin${d}`]);
    const max = num(ta?.[`taMax${d}`]);
    if (min === null || max === null) continue;
    const words = [land?.[`wf${d}Am`], land?.[`wf${d}Pm`], land?.[`wf${d}`]].filter(Boolean).join(' ');
    const probs = [land?.[`rnSt${d}Am`], land?.[`rnSt${d}Pm`], land?.[`rnSt${d}`]].map(num).filter((v) => v !== null);
    if (!words && probs.length === 0) continue; // 비 0%로 지어내지 않는다
    days[addDays(base, d)] = { max, min, feelsMax: max, feelsMin: min, rainProb: Math.max(0, ...probs), snow: /눈/.test(words) ? 1 : 0, wind: 0, sky: skyOfMid(words) };
  }
  return days;
}

function dayFromHours(list, extremes) {
  const temps = list.map((p) => p.temp);
  const feels = list.map((p) => p.feels);
  const max = extremes?.TMX ?? Math.max(...temps);
  const min = extremes?.TMN ?? Math.min(...temps);
  const order = ['snow', 'rain', 'overcast', 'partly', 'clear'];
  return {
    max,
    min,
    feelsMax: Math.max(...feels, ...(extremes?.TMX != null && Math.max(...feels) < max ? [max] : [])),
    feelsMin: Math.min(...feels),
    rainProb: Math.max(...list.map((p) => p.rainProb)),
    snow: Math.round(list.reduce((s, p) => s + p.snow, 0) * 10) / 10,
    wind: Math.max(...list.map((p) => p.wind)),
    sky: order.find((s) => list.some((p) => p.sky === s)),
  };
}

/** 이번에 못 만든 날은 지난 파일 값을 이만큼까지만 이어받는다(앱이 낡은 파일을 숨기는 기준과 같다) */
const CARRY_MS = 24 * HOUR;

/** 3시간 간격이라도 하루를 처음부터 끝까지 덮는가 */
const spansDay = (hoursOfDay) => hoursOfDay.length >= 8 && Math.min(...hoursOfDay) <= 3 && Math.max(...hoursOfDay) >= 21;

/** 지역 파일 한 개. prev(지난 파일)의 오늘 값은 이어받는다 — 새 발표에는 지나간 시각이 없다. */
export function buildRegion(short, mid, prev, now = Date.now()) {
  const today = kstNow(now).toISOString().slice(0, 10);
  const kept = Object.fromEntries(Object.entries(prev?.hours ?? {}).filter(([k]) => k.startsWith(today)));
  const hours = { ...kept, ...short.hours };
  const byDate = {};
  const hoursOf = {};
  for (const [k, p] of Object.entries(hours)) {
    (byDate[k.slice(0, 10)] ??= []).push(p);
    (hoursOf[k.slice(0, 10)] ??= []).push(Number(k.slice(11)));
  }
  const at = new Date(now).toISOString(); // 날마다 '언제 만든 값인지'를 남긴다
  const carried = Object.entries(prev?.days ?? {}).filter(([date, d]) => date >= today && now - Date.parse(d.at) < CARRY_MS);
  const days = Object.fromEntries(carried);
  for (const [date, d] of Object.entries(mid)) days[date] = { ...d, at };
  for (const [date, list] of Object.entries(byDate)) {
    const e = short.extremes[date];
    const whole = (e?.TMN != null && e?.TMX != null) || list.length >= 18;
    const old = date === today ? prev?.days?.[date] : undefined;
    // 끝날처럼 몇 시간만 있는 날은 중기예보 값을 쓴다. 중기 값이 없는 날(4일 뒤)은 3시간 간격으로 하루가 다 있으면 쓴다
    if (!whole && !old && date !== today && (mid[date] || !spansDay(hoursOf[date]))) continue;
    const d = dayFromHours(list, e);
    days[date] = { ...(old ? { ...d, max: Math.max(d.max, old.max), min: Math.min(d.min, old.min), feelsMax: Math.max(d.feelsMax, old.feelsMax), feelsMin: Math.min(d.feelsMin, old.feelsMin) } : d), at };
  }
  for (const date of Object.keys(days)) if (date < today) delete days[date];
  return { updated: at, source: '기상청', hours, days: Object.fromEntries(Object.entries(days).sort()) };
}

// ---- 기상청 호출 ----
/** 오류 문구에는 서비스 이름과 기상청이 준 코드만 담는다. 요청 주소는 담지 않는다. */
export async function call(path, params, key, fetchFn = fetch) {
  const name = path.split('/')[1];
  // 포털이 주는 'Encoding' 키(%가 있음)는 그대로, 'Decoding' 키는 인코딩해서 붙인다
  const serviceKey = key.includes('%') ? key : encodeURIComponent(key);
  const query = new URLSearchParams({ pageNo: '1', numOfRows: '2000', dataType: 'JSON', ...params });
  let status;
  let text;
  try {
    const res = await fetchFn(`${HOST}/${path}?serviceKey=${serviceKey}&${query}`, { signal: AbortSignal.timeout(20_000) });
    status = res.status;
    text = await res.text();
  } catch (e) {
    throw new Error(`${name}: 접속 실패 (${e?.name === 'TimeoutError' ? '시간 초과' : (e?.cause?.code ?? 'network')})`);
  }
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    const code = /<(?:returnReasonCode|resultCode)>(\w{1,4})</.exec(text)?.[1];
    const msg = /<(?:returnAuthMsg|resultMsg)>([A-Z_ ]{1,60})</.exec(text)?.[1];
    throw new Error(`${name}: HTTP ${status}${code ? ` 코드 ${code}` : ''}${msg ? ` ${msg}` : ''}`);
  }
  const header = body?.response?.header;
  if (header?.resultCode !== '00') {
    const msg = /^[A-Z_ ]{1,60}$/.test(header?.resultMsg ?? '') ? ` ${header.resultMsg}` : '';
    throw new Error(`${name}: HTTP ${status} 코드 ${/^\w{1,4}$/.test(header?.resultCode ?? '') ? header.resultCode : '?'}${msg}`);
  }
  const items = body.response.body?.items?.item;
  if (!Array.isArray(items) || items.length === 0) throw new Error(`${name}: 항목 없음`);
  return items;
}

const getShort = (d, key, now, f) => call('VilageFcstInfoService_2.0/getVilageFcst', { ...shortBase(now), nx: String(d.nx), ny: String(d.ny) }, key, f);
const getLand = (regId, key, now, f) => call('MidFcstInfoService/getMidLandFcst', { regId, tmFc: midTm(now) }, key, f);
const getTa = (regId, key, now, f) => call('MidFcstInfoService/getMidTa', { regId, tmFc: midTm(now) }, key, f);

async function each(list, size, fn) {
  const queue = [...list];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

/** 키로 세 가지 서비스가 실제로 답하는지(중기는 모든 구역). 파일은 만들지 않는다. */
export async function check(regions, key, { now = Date.now(), fetchFn = fetch, log = console.log } = {}) {
  const all = districts(regions);
  const jobs = [
    ['단기예보(서울 종로구)', () => getShort(all.find((d) => d.code === '11110') ?? all[0], key, now, fetchFn)],
    ...[...new Set(all.map((d) => d.mid[0]))].map((c) => [`중기 육상 ${c}`, () => getLand(c, key, now, fetchFn)]),
    ...[...new Set(all.map((d) => d.mid[1]))].map((c) => [`중기 기온 ${c}`, () => getTa(c, key, now, fetchFn)]),
  ];
  let failed = 0;
  for (const [label, job] of jobs) {
    try {
      await job();
      log(`OK   ${label}`);
    } catch (e) {
      failed++;
      log(`FAIL ${label} - ${e.message}`);
    }
  }
  log(`확인 ${jobs.length}건, 실패 ${failed}건`);
  return failed === 0;
}

export async function run(regions, key, out, { now = Date.now(), fetchFn = fetch, log = console.log } = {}) {
  const all = districts(regions);
  const errors = new Set();
  const attempt = async (job) => {
    for (let i = 0; i < 2; i++) {
      try {
        return await job();
      } catch (e) {
        if (i === 1) errors.add(e.message);
      }
    }
    return null;
  };
  const cells = new Map(all.map((d) => [`${d.nx},${d.ny}`, d]));
  const short = new Map();
  await each([...cells], 4, async ([cell, d]) => {
    const items = await attempt(() => getShort(d, key, now, fetchFn));
    if (items) short.set(cell, parseShort(items));
  });
  const lands = new Map();
  const tas = new Map();
  for (const code of new Set(all.map((d) => d.mid[0]))) lands.set(code, (await attempt(() => getLand(code, key, now, fetchFn)))?.[0]);
  for (const code of new Set(all.map((d) => d.mid[1]))) tas.set(code, (await attempt(() => getTa(code, key, now, fetchFn)))?.[0]);

  for (const m of errors) log(`오류: ${m}`);
  log(`단기 격자 ${short.size}/${cells.size}, 중기 기온 ${[...tas.values()].filter(Boolean).length}/${tas.size}`);
  if (short.size < cells.size * 0.9) {
    log('받지 못한 곳이 많아 파일을 바꾸지 않습니다.');
    return false;
  }
  mkdirSync(out, { recursive: true });
  let written = 0;
  const midMissing = new Set();
  for (const d of all) {
    const s = short.get(`${d.nx},${d.ny}`);
    if (!s) continue; // 지난 파일을 그대로 둔다(24시간이 넘으면 앱이 숨긴다)
    const file = join(out, `${d.code}.json`);
    let prev;
    try {
      prev = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      prev = undefined;
    }
    const mid = parseMid(lands.get(d.mid[0]), tas.get(d.mid[1]), midTm(now));
    if (Object.keys(mid).length === 0) midMissing.add(d.mid.join('/'));
    writeFileSync(file, `${JSON.stringify(buildRegion(s, mid, prev, now))}\n`);
    written++;
  }
  log(`파일 ${written}/${all.length}개`);
  // 받은 것은 올리되, 빠진 것이 있으면 실패로 끝낸다(GitHub 가 메일로 알린다)
  if (midMissing.size) log(`실패: 중기예보를 못 만든 구역 ${[...midMissing].join(', ')}`);
  if (written < all.length) log(`실패: 단기예보를 못 받은 지역 ${all.length - written}곳`);
  return midMissing.size === 0 && written === all.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = (process.env.KMA_SERVICE_KEY ?? '').trim();
  const mode = process.argv[2];
  if (!key) {
    console.log('KMA_SERVICE_KEY 가 아직 없습니다. 아무것도 하지 않습니다.');
    process.exit(mode === 'check' ? 1 : 0);
  }
  const regions = JSON.parse(readFileSync(fileURLToPath(new URL('./regions.json', import.meta.url)), 'utf8'));
  const out = fileURLToPath(new URL('../weather', import.meta.url));
  const ok = mode === 'check' ? await check(regions, key) : await run(regions, key, out);
  process.exit(ok ? 0 : 1);
}
