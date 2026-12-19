/* 사주 계산 엔진: 절기(태양황경) 기준 년·월주, 율리우스일 기준 일주, 진태양시 보정 시주, 대운 */
(function (root) {
  const ST = '甲乙丙丁戊己庚辛壬癸', STK = '갑을병정무기경신임계';
  const BR = '子丑寅卯辰巳午未申酉戌亥', BRK = '자축인묘진사오미신유술해';
  const ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  const EL = ['목', '화', '토', '금', '수'], ELH = ['木', '火', '土', '金', '水'];
  const SE = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  const BE = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  // 지장간 (마지막이 본기)
  const HID = [[8, 9], [9, 7, 5], [4, 2, 0], [0, 1], [1, 9, 4], [4, 6, 2], [2, 5, 3], [3, 1, 5], [4, 8, 6], [6, 7], [7, 3, 4], [4, 0, 8]];
  const TG = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];
  const TGROUP = ['비겁', '식상', '재성', '관성', '인성'];
  const STAGE = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  const DST = [[19480601, 19480913], [19490403, 19490911], [19500401, 19500910], [19510506, 19510909],
    [19550505, 19550909], [19560520, 19560930], [19570505, 19570922], [19580504, 19580921],
    [19590503, 19590920], [19600501, 19600918], [19870510, 19871011], [19880508, 19881009]];
  const DAY = 864e5;

  const mainHid = b => HID[b][HID[b].length - 1];
  const rel = (d, o) => (SE[o] - SE[d] + 5) % 5;
  const tenGod = (d, o) => TG[rel(d, o)][(o % 2) === (d % 2) ? 0 : 1];
  const tenGodB = (d, b) => tenGod(d, mainHid(b));
  const stage = (d, b) => STAGE[d % 2 === 0 ? (b - START[d] + 12) % 12 : (START[d] - b + 12) % 12];
  const idx60 = (s, b) => ((6 * s - 5 * b) % 60 + 60) % 60;
  const pillar = i => ({ s: i % 10, b: i % 12, i });

  function stdOffset(k) {
    if (k < 19120101) return 510;
    if (k >= 19540321 && k < 19610810) return 510;
    return 540;
  }
  const isDst = k => DST.some(([a, b]) => k >= a && k < b);

  // 태양 겉보기 황경: VSOP87 지구 황경 축약 급수 (Meeus 부록 III) + 장동 + 광행차
  const VS = [
    [[175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517], [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715], [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698], [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927], [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694], [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523], [357, 2.92, 0.067], [317, 5.849, 11790.629], [284, 1.899, 796.298], [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314], [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299], [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.98], [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114], [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69], [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15]],
    [[628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517], [425, 1.59, 3.523], [119, 5.796, 26.298], [109, 2.966, 1577.344], [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15], [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42], [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11], [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.3], [17, 2.99, 6275.96], [16, 0.03, 2544.31]],
    [[52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152], [27, 0.05, 3.52], [16, 5.19, 26.3], [16, 3.68, 155.42], [10, 0.76, 18849.23], [9, 2.06, 77713.77], [7, 0.83, 775.52], [5, 4.66, 1577.34]],
    [[289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15]],
    [[114, 3.142, 0], [8, 4.13, 6283.08]],
    [[1, 3.14, 0]]
  ];
  const DT = [[1900, -2.7], [1910, 10.4], [1920, 21.2], [1930, 24], [1940, 24.3], [1950, 29.1], [1960, 33.1], [1970, 40.2], [1980, 50.5], [1990, 56.9], [2000, 63.8], [2010, 66.1], [2020, 69.4], [2030, 72], [2050, 80], [2100, 100]];
  function deltaT(yr) {
    if (yr <= DT[0][0]) return DT[0][1];
    for (let i = 1; i < DT.length; i++) if (yr < DT[i][0]) {
      const [a, x] = DT[i - 1], [b, z] = DT[i];
      return x + (z - x) * (yr - a) / (b - a);
    }
    return DT[DT.length - 1][1];
  }
  function sunLon(ms) {
    const yr = 1970 + ms / (365.2425 * DAY);
    const jde = ms / DAY + 2440587.5 + deltaT(yr) / 86400;
    const tau = (jde - 2451545) / 365250, T = tau * 10, r = Math.PI / 180;
    let L = 0;
    VS.forEach((ser, i) => { L += ser.reduce((s, [A, B, C]) => s + A * Math.cos(B + C * tau), 0) * tau ** i; });
    let lon = (L / 1e8) / r + 180;
    const om = (125.04452 - 1934.136261 * T) * r;
    const Ls = (280.4665 + 36000.7698 * T) * r, Lm = (218.3165 + 481267.8813 * T) * r;
    const dpsi = -17.2 * Math.sin(om) - 1.32 * Math.sin(2 * Ls) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * om);
    lon += (-0.09033 + dpsi - 20.4898) / 3600;
    return ((lon % 360) + 360) % 360;
  }
  function findTerm(ms, target) {
    let t = ms;
    for (let n = 0; n < 10; n++) {
      const diff = ((target - sunLon(t) + 540) % 360) - 180;
      t += diff / 360 * 365.2422 * DAY;
      if (Math.abs(diff) < 1e-6) break;
    }
    return t;
  }
  const JIE = { 315: '입춘', 345: '경칩', 15: '청명', 45: '입하', 75: '망종', 105: '소서', 135: '입추', 165: '백로', 195: '한로', 225: '입동', 255: '대설', 285: '소한' };

  /* opt: {y,m,d,hh,mm (hh null = 시간 모름), male, lon (null = 보정 안 함), zi: '23'|'00'} */
  function calc(o) {
    const known = o.hh != null;
    const key = o.y * 10000 + o.m * 100 + o.d;
    const dst = isDst(key);
    const off = stdOffset(key) + (dst ? 60 : 0);
    const clock = Date.UTC(o.y, o.m - 1, o.d, known ? o.hh : 12, known ? o.mm : 0);
    const utc = clock - off * 6e4;
    const solar = o.lon == null || !known ? clock : utc + o.lon * 4 * 6e4;
    const corr = Math.round((solar - clock) / 6e4);

    const lam = sunLon(utc);
    const mi = Math.floor(((lam - 315 + 360) % 360) / 30); // 0 = 寅월
    const sy = o.m <= 2 && mi >= 10 ? o.y - 1 : o.y;
    const yp = pillar(((sy - 4) % 60 + 60) % 60);
    const mp = pillar(idx60((yp.s * 2 + 2 + mi) % 10, (mi + 2) % 12));

    const sd = new Date(solar);
    const h = sd.getUTCHours(), mn = sd.getUTCMinutes();
    const late = known && h >= 23;
    let dayMs = Date.UTC(sd.getUTCFullYear(), sd.getUTCMonth(), sd.getUTCDate());
    if (late && o.zi !== '00') dayMs += DAY;
    const jdn = Math.round(dayMs / DAY) + 2440588;
    const dp = pillar(((jdn + 49) % 60 + 60) % 60);
    let hp = null;
    if (known) {
      const hb = Math.floor((h * 60 + mn + 60) / 120) % 12;
      const base = late && o.zi === '00' ? (dp.s + 1) % 10 : dp.s;
      hp = pillar(idx60((base % 5 * 2 + hb) % 10, hb));
    }

    // 대운
    const fwd = (yp.s % 2 === 0) === !!o.male;
    const k = Math.floor(((lam - 15 + 360) % 360) / 30);
    const prevT = (15 + 30 * k) % 360, nextT = (prevT + 30) % 360;
    const tPrev = findTerm(utc - ((lam - prevT + 360) % 360) / 360 * 365.2422 * DAY, prevT);
    const tNext = findTerm(utc + ((nextT - lam + 360) % 360) / 360 * 365.2422 * DAY, nextT);
    const days = Math.abs((fwd ? tNext : tPrev) - utc) / DAY;
    const su = Math.max(1, Math.round(days / 3));
    const dae = [];
    for (let n = 1; n <= 10; n++) {
      const age = su + (n - 1) * 10;
      dae.push({ ...pillar(((mp.i + (fwd ? n : -n)) % 60 + 60) % 60), age, year: o.y + age });
    }

    const pillars = [hp, dp, mp, yp];
    const chars = [];
    pillars.forEach((p, i) => { if (p) { chars.push({ e: SE[p.s], pos: i, stem: true }); chars.push({ e: BE[p.b], pos: i, stem: false }); } });
    const count = [0, 0, 0, 0, 0];
    chars.forEach(c => count[c.e]++);

    // 간이 신강·신약: 월지 3, 일지 1.5, 나머지 1
    const de = SE[dp.s];
    let sup = 0, tot = 0;
    chars.forEach(c => {
      if (c.pos === 1 && c.stem) return;
      const w = c.pos === 2 && !c.stem ? 3 : c.pos === 1 ? 1.5 : 1;
      tot += w;
      if (c.e === de || c.e === (de + 4) % 5) sup += w;
    });
    const ratio = sup / tot;
    const strength = ratio >= 0.55 ? '신강' : ratio <= 0.4 ? '신약' : '중화';

    const groups = [0, 0, 0, 0, 0];
    pillars.forEach((p, i) => {
      if (!p) return;
      if (i !== 1) groups[rel(dp.s, p.s)]++;
      groups[rel(dp.s, mainHid(p.b))]++;
    });

    return {
      pillars, yp, mp, dp, hp, sy, dst, off, corr, solar, count, strength, ratio, groups, fwd, su, dae,
      jie: { prev: { name: JIE[prevT], t: tPrev }, next: { name: JIE[nextT], t: tNext } }
    };
  }

  root.Saju = { ST, STK, BR, BRK, ANIMAL, EL, ELH, SE, BE, HID, TGROUP, tenGod, tenGodB, stage, rel, mainHid, pillar, sunLon, findTerm, calc };
  if (typeof module === 'object') module.exports = root.Saju;
})(typeof globalThis !== 'undefined' ? globalThis : this);
