/* AI 풀이 프롬프트: 브라우저(페이지)와 서버(api/reading.mjs)가 같은 문장을 씁니다 */
(function (root) {
  const TOPICS = {
    all: { label: '종합 풀이', ask: '타고난 성향, 강점과 약점, 일·재물·관계의 큰 흐름, 지금 대운과 올해·내년 운을 종합해서 풀이해 주세요.' },
    love: { label: '연애·결혼', ask: '연애 스타일, 끌리는 사람과 잘 맞는 사람, 관계에서 조심할 점, 지금 대운과 올해·내년의 인연 흐름을 풀이해 주세요.' },
    work: { label: '직업·재물', ask: '잘 맞는 일과 일하는 방식, 돈을 버는 방식과 관리 습관, 지금 대운과 올해·내년의 일·재물 흐름을 풀이해 주세요.' },
    year: { label: '내년 운세', ask: '내년 한 해의 운을 중심으로, 상반기·하반기 흐름, 기회와 조심할 점, 실천할 조언을 풀이해 주세요.' }
  };

  const SYSTEM = [
    '당신은 한국 명리학(사주팔자)에 밝은 상담가입니다. 아래 명식은 프로그램이 절기와 진태양시 기준으로 이미 계산한 값이니, 다시 계산하거나 다른 글자를 지어내지 말고 주어진 글자만 근거로 풀이하세요.',
    '말투: 따뜻하고 구체적인 존댓말. 일간, 오행의 많고 적음, 십신, 대운·세운을 근거로 들되, 전문 용어는 처음 나올 때 쉬운 말로 풀어 주세요.',
    '지켜야 할 것: 겁주는 단정(죽음, 큰 사고, 이혼 확정 등)을 하지 않습니다. 질병을 진단하거나 투자·의료·법률 결정을 지시하지 않습니다. 좋은 점과 조심할 점을 균형 있게, 실천할 수 있는 조언으로 마무리합니다.',
    '형식: 마크다운 표나 굵은 글씨 없이, "## 소제목" 줄과 짧은 문단만 씁니다. 소제목 4~6개, 전체 1,500~2,200자 정도.'
  ].join('\n');

  function build(S, o, r, topic, nowYear) {
    const dm = r.dp.s;
    const gz = p => `${S.ST[p.s]}${S.BR[p.b]}(${S.STK[p.s]}${S.BRK[p.b]})`;
    const POS = ['시주', '일주', '월주', '년주'];
    const lines = r.pillars.map((p, i) => {
      if (!p) return `${POS[i]}: 출생 시간 모름`;
      const top = i === 1 ? '일간(나)' : S.tenGod(dm, p.s);
      return `${POS[i]}: ${gz(p)} | 천간 ${S.EL[S.SE[p.s]]}·${top} | 지지 ${S.EL[S.BE[p.b]]}·${S.tenGodB(dm, p.b)} | 지장간 ${S.HID[p.b].map(h => S.ST[h]).join('')} | 십이운성 ${S.stage(dm, p.b)}`;
    });
    const age = nowYear - o.y;
    const cur = r.dae.find(x => age >= x.age && age < x.age + 10);
    const yr = Y => { const p = S.pillar(((Y - 4) % 60 + 60) % 60); return `${Y}년 ${gz(p)}: 천간 ${S.tenGod(dm, p.s)}, 지지 ${S.tenGodB(dm, p.b)}`; };
    const t = TOPICS[topic] || TOPICS.all;
    return [
      `성별: ${o.male ? '남성' : '여성'} / 출생 연도: ${o.y}년 (올해 ${nowYear}년 기준 만 ${age}세 전후)`,
      `일간: ${S.ST[dm]}(${S.STK[dm]}) ${S.EL[S.SE[dm]]}`,
      ...lines,
      `오행 개수: ${r.count.map((n, e) => `${S.EL[e]} ${n}`).join(', ')}${r.hp ? '' : ' (시주 제외 6글자)'}`,
      `간이 판정: ${r.strength} (나를 돕는 기운 비율 ${Math.round(r.ratio * 100)}%)`,
      `대운: 대운수 ${r.su}, ${r.fwd ? '순행' : '역행'} / ${r.dae.map(x => `${x.age}세 ${S.ST[x.s]}${S.BR[x.b]}`).join(', ')}`,
      `현재 대운: ${cur ? `${cur.age}~${cur.age + 9}세 ${gz(cur)} (천간 ${S.tenGod(dm, cur.s)}, 지지 ${S.tenGodB(dm, cur.b)})` : '대운 시작 전'}`,
      `세운: ${yr(nowYear)} / ${yr(nowYear + 1)}`,
      '',
      `요청: ${t.ask}`
    ].join('\n');
  }

  root.SajuPrompt = { TOPICS, SYSTEM, build };
  if (typeof module === 'object') module.exports = root.SajuPrompt;
})(typeof globalThis !== 'undefined' ? globalThis : this);
