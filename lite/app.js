'use strict';
// 틈 lite: two services in one page. State lives in localStorage only.

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = n => Number(n).toLocaleString('ko-KR') + '원';
const clean = s => String(s ?? '').replace(/\s*[—–]\s*/g, ', ');
const TODAY = new Date().toISOString().slice(0, 10);
const KEY = 'teum-lite-v1';

const fresh = () => ({
  exps: structuredClone(SEED_EXPS),
  sessions: structuredClone(SEED_SESSIONS),
  apps: structuredClone(SEED_APPS),
  role: 'student',
  last: null,
  spend: { n: 0, tokens: 0, krw: 0 },
});
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2600);
}

async function ai(task, payload) {
  const r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task, payload }) });
  const j = await r.json().catch(() => ({ error: `서버 응답을 읽지 못했습니다 (HTTP ${r.status})` }));
  if (!r.ok || j.error) throw new Error(j.error || `HTTP ${r.status}`);
  const u = j.usage || {};
  const pr = PRICES[j.model] || PRICES['openai/gpt-oss-120b'];
  const krw = ((u.prompt_tokens || 0) * pr.in + (u.completion_tokens || 0) * pr.out) / 1e6 * KRW_PER_USD;
  S.spend.n += 1; S.spend.tokens += u.total_tokens || 0; S.spend.krw += krw; save();
  j.cost = { tokens: u.total_tokens || 0, krw, model: String(j.model).replace('openai/', ''), pr };
  return j;
}

function costLine(j) {
  return `이번 요청 토큰 ${j.cost.tokens.toLocaleString()}개, 유료 전환 시 약 ${j.cost.krw.toFixed(1)}원. 지금까지 ${S.spend.n}회, 누적 ${S.spend.krw.toFixed(1)}원 (${j.cost.model} 입력 $${j.cost.pr.in}, 출력 $${j.cost.pr.out} / 100만 토큰, 1달러 ${KRW_PER_USD.toLocaleString()}원 가정)`;
}

/* ---------- tabs ---------- */
function route() {
  const tab = location.hash === '#mentor' ? 'mentor' : 'write';
  $('#view-write').hidden = tab !== 'write';
  $('#view-mentor').hidden = tab !== 'mentor';
  $$('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab));
  if (tab === 'mentor') renderMentor();
}
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

/* ---------- 서비스 1: 자소서 피드백 ---------- */
function renderSamples() {
  $('#samples').innerHTML = '<span>예시 문항</span>' + SAMPLE_QUESTIONS.map((s, i) => `<button type="button" class="chip" data-i="${i}">${esc(s.label)}</button>`).join('');
}
$('#samples').addEventListener('click', e => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  const s = SAMPLE_QUESTIONS[b.dataset.i];
  $('#w-question').value = s.q; $('#w-limit').value = s.limit; updateCount();
});

function updateCount() {
  const n = $('#w-draft').value.replace(/\s/g, '').length;
  const lim = Number($('#w-limit').value) || 800;
  $('#w-count').textContent = n ? `공백 제외 ${n}자 / ${lim}자` : '';
  $('#w-count').classList.toggle('over', n > lim);
}
$('#w-draft').addEventListener('input', updateCount);
$('#w-limit').addEventListener('input', updateCount);

function renderExps() {
  const ul = $('#exp-list');
  if (!S.exps.length) { ul.innerHTML = '<li class="empty">경험이 없습니다. 하나만 적어도 평가자가 소재로 씁니다</li>'; return; }
  ul.innerHTML = S.exps.map(e => `<li><button type="button" class="exp" data-id="${esc(e.id)}"><b>${esc(e.title)}</b><span>${esc(e.result || e.situation)}</span></button></li>`).join('');
}

let editing = null;
function openExp(id) {
  editing = id ? S.exps.find(e => e.id === id) : null;
  const f = $('#exp-form');
  f.reset();
  $('#exp-dh').textContent = editing ? '경험 고치기' : '경험 추가';
  $('#exp-del').hidden = !editing;
  if (editing) for (const k of ['title', 'situation', 'action', 'result']) f.elements[k].value = editing[k] || '';
  $('#exp-dialog').showModal();
}
$('#exp-add').addEventListener('click', () => openExp(null));
$('#exp-list').addEventListener('click', e => { const b = e.target.closest('.exp'); if (b) openExp(b.dataset.id); });
$('#exp-dialog').addEventListener('close', () => {
  const v = $('#exp-dialog').returnValue, f = $('#exp-form');
  if (v === 'delete' && editing) { S.exps = S.exps.filter(x => x !== editing); toast('경험을 지웠습니다'); }
  if (v === 'save') {
    const data = Object.fromEntries(['title', 'situation', 'action', 'result'].map(k => [k, f.elements[k].value.trim()]));
    if (editing) Object.assign(editing, data); else S.exps.push({ id: 'e' + Date.now().toString(36).slice(-5), ...data });
    toast(editing ? '경험을 고쳤습니다' : '경험을 추가했습니다');
  }
  save(); renderExps();
});

$('#write-form').addEventListener('submit', async e => {
  e.preventDefault();
  const payload = {
    company: $('#w-company').value.trim(), job: $('#w-job').value.trim(),
    question: $('#w-question').value.trim(), limit: Number($('#w-limit').value) || 800,
    draft: $('#w-draft').value.trim(), experiences: S.exps,
  };
  if (!payload.question) { $('#w-question').focus(); return; }
  const btn = $('#w-run');
  btn.disabled = true; $('#w-status').textContent = '세 명의 평가자가 읽는 중입니다. 10초 안팎 걸립니다';
  try {
    const j = await ai('review', payload);
    S.last = { payload: { ...payload, experiences: undefined }, data: j.data, cost: costLine(j) };
    save(); renderResult(); $('#w-status').textContent = '';
    $('#result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  } catch (err) {
    $('#w-status').textContent = err.message;
  } finally { btn.disabled = false; }
});

function jobTags(job) {
  const tags = new Set();
  for (const [re, t] of JOB_TAGS) if (re.test(job || '')) t.forEach(x => tags.add(x));
  return tags;
}
function dday(d) {
  const n = Math.round((new Date(d) - new Date(TODAY)) / 864e5);
  return n === 0 ? '오늘 마감' : `D-${n}`;
}
function recommend(skill, job, n = 4) {
  const tags = jobTags(job);
  const soon = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  return FEED.filter(x => x.deadline >= soon && x.builds.includes(skill))
    .map(x => ({ x, s: x.tags.filter(t => tags.has(t)).length * 2 + (x.kind === '공모전' ? 0 : 1) }))
    .sort((a, b) => b.s - a.s || a.x.deadline.localeCompare(b.x.deadline))
    .slice(0, n).map(o => o.x);
}
function relatedSessions(company, job) {
  const open = S.sessions.filter(s => s.status === 'open' && s.owner !== 'me-student');
  const hit = open.filter(s => (company && s.company.includes(company)) || (job && (s.job.includes(job) || job.includes(s.job))));
  return (hit.length ? hit : open).slice(0, 2);
}

let draftFlags = 0;
const numKey = t => t.replace(/[,]/g, '').replace(/\.$/, '');
// Numbers the model wrote that the student never gave get underlined, so invented results are caught before submission.
function fmtDraft(text, p) {
  const src = new Set(((p.draft || '') + ' ' + S.exps.map(e => [e.title, e.situation, e.action, e.result].join(' ')).join(' ')).match(/\d[\d,.]*/g)?.map(numKey) || []);
  return text.split(/\n{2,}/).map(par => {
    let html = '';
    for (const part of par.split(/(\[[^\]]{0,24}\]|\d[\d,.]*)/)) {
      if (!part) continue;
      if (part.startsWith('[')) html += `<mark>${esc(part)}</mark>`;
      else if (/^\d/.test(part) && !src.has(numKey(part))) { draftFlags++; html += `<u class="flag" title="내 경험에 없는 숫자">${esc(part)}</u>`; }
      else html += esc(part).replace(/\n/g, '<br>');
    }
    return `<p>${html}</p>`;
  }).join('');
}

function scoreClass(n) { return n >= 80 ? 'hi' : n >= 60 ? 'mid' : 'lo'; }

function renderResult() {
  const box = $('#result');
  if (!S.last) { box.hidden = true; return; }
  const { payload: p, data: d, cost } = S.last;
  const byId = Object.fromEntries(S.exps.map(e => [e.id, e]));
  const panel = (d.panel || []).slice(0, 3);
  const avg = panel.length ? Math.round(panel.reduce((a, b) => a + (Number(b.score) || 0), 0) / panel.length) : null;
  const matches = (d.matches || []).filter(m => byId[m.id]);
  const draft = clean(d.draft || '');
  draftFlags = 0;
  const gap = d.gap || {};
  const recs = gap.skill ? recommend(gap.skill, p.job) : [];
  const sess = relatedSessions(p.company, p.job);

  box.innerHTML = `
    <div class="intent"><span>이 문항이 보려는 것</span><p>${esc(clean(d.intent))}</p></div>

    <section class="panel" aria-label="평가 패널">
      <div class="panel-h"><h2>평가 패널</h2>${avg !== null ? `<span class="avg">평균 <b>${avg}</b>점</span>` : ''}<span class="fine">${p.draft ? '내 초안 기준' : '초안이 없어 가장 맞는 경험 기준'}${panel.some(r => r.capped) ? '. 초안이 글자 수의 절반보다 짧아 60점까지만 줍니다' : ''}</span></div>
      <div class="seats">
        ${panel.map(r => `
          <article class="seat">
            <header><h3>${esc(r.role)}</h3><span class="score ${scoreClass(r.score)}">${Number(r.score) || 0}</span></header>
            <div class="meter"><i style="width:${Math.max(0, Math.min(100, Number(r.score) || 0))}%"></i></div>
            <p class="good"><b>좋은 점</b>${esc(clean(r.good))}</p>
            <p class="fix"><b>고칠 점</b>${esc(clean(r.fix))}</p>
          </article>`).join('')}
      </div>
    </section>

    <section class="draft">
      <div class="panel-h"><h2>다시 쓴 초안</h2><span class="fine">공백 제외 ${draft.replace(/\s/g, '').length}자. [ ] 칸은 내 실제 숫자로 채우세요</span>
        <span class="grow"></span><button class="btn ghost sm" type="button" id="r-copy">복사</button><button class="btn ghost sm" type="button" id="r-use">초안 칸에 넣고 다시 평가</button></div>
      <div class="paper">${fmtDraft(draft, p)}</div>
      ${draftFlags ? `<p class="fine flagnote"><u>밑줄 숫자</u>는 내 경험과 초안에 없는 숫자입니다. 사실이 아니면 지우세요</p>` : ''}
    </section>

    ${matches.length ? `<section class="matches">
      <h2>이 문항에 맞는 내 경험</h2>
      <ul>${matches.map(m => `<li><div class="fit">${Number(m.fit) || 0}<small>맞음</small></div><div><b>${esc(byId[m.id].title)}</b><p>${esc(clean(m.angle))}</p><p class="ask">더 적어 보세요: ${esc(clean(m.ask))}</p></div></li>`).join('')}</ul>
    </section>` : ''}

    <section class="gap">
      <h2>${gap.need ? `${esc(gap.skill)} 경험을 하나 더 만들어 보세요` : '다음 지원서를 위한 활동'}</h2>
      <p class="sub">${esc(clean(gap.why || ''))}</p>
      <p class="fine recs-h">지금 모집 중이고 ${esc(gap.skill || '')} 역량이 드러나는 공모전과 대외활동</p>
      ${recs.length ? `<ul class="recs">${recs.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener"><span class="kind">${esc(x.kind)}</span><b>${esc(x.title)}</b><span class="meta">${esc(x.host)}</span><span class="due">${dday(x.deadline)}</span></a></li>`).join('')}</ul>` : '<p class="empty">지금 모집 중인 맞는 활동이 없습니다</p>'}
    </section>

    <section class="bridge">
      <div><h2>현직자에게 직접 받아 보기</h2><p class="sub">같은 회사와 직무 지원자들과 소그룹으로, 현직자가 내 자소서를 읽고 이야기해 줍니다</p></div>
      <ul>${sess.map(s => `<li><b>${esc(s.company)} ${esc(s.job)}</b><span>${fmtWhen(s.when)}, ${won(s.price)}</span><button class="btn sm" type="button" data-apply="${s.id}">이 자소서로 신청</button></li>`).join('')}</ul>
    </section>

    <p class="cost">${esc(cost)}</p>`;
  box.hidden = false;
}

$('#result').addEventListener('click', async e => {
  if (e.target.id === 'r-copy') {
    try { await navigator.clipboard.writeText(clean(S.last.data.draft)); toast('초안을 복사했습니다'); } catch { toast('복사하지 못했습니다. 직접 선택해 복사하세요'); }
  }
  if (e.target.id === 'r-use') {
    $('#w-draft').value = clean(S.last.data.draft); updateCount();
    $('#w-draft').scrollIntoView({ block: 'center' }); $('#w-draft').focus();
    toast('초안 칸에 넣었습니다. [ ]를 채운 뒤 다시 평가 받으세요');
  }
  const ap = e.target.closest('[data-apply]');
  if (ap) openApply(ap.dataset.apply, true);
});

/* ---------- 서비스 2: 현직자 멘토링 ---------- */
function fmtWhen(w) {
  const d = new Date(w);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${'일월화수목금토'[d.getDay()]}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
const appsOf = sid => S.apps.filter(a => a.session === sid);
const applicantCount = s => appsOf(s.id).length + (s.extraApplicants || 0);
const STATUS = { pending: '현직자 검토 중', picked: '선정됨, 결제 대기', passed: '이번에는 미선정' };

$$('.role button').forEach(b => b.addEventListener('click', () => { S.role = b.dataset.role; save(); renderMentor(); }));

function renderMentor() {
  $$('.role button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.role === S.role)));
  $('#m-student').hidden = S.role !== 'student';
  $('#m-mentor').hidden = S.role !== 'mentor';
  S.role === 'student' ? renderStudent() : renderMentorSide();
}

function renderStudent() {
  const q = $('#m-search').value.trim();
  const list = S.sessions.filter(s => !q || (s.company + s.job).includes(q)).sort((a, b) => a.when.localeCompare(b.when));
  $('#m-sessions').innerHTML = list.length ? `<table class="tbl">
    <thead><tr><th>일시</th><th>회사와 직무</th><th>현직자</th><th>신청</th><th>참가비</th><th></th></tr></thead>
    <tbody>${list.map(s => {
      const mine = S.apps.find(a => a.session === s.id && a.mine);
      const closed = s.status !== 'open';
      return `<tr>
        <td data-l="일시">${fmtWhen(s.when)}<small>${esc(s.place)}</small></td>
        <td data-l="회사와 직무"><b>${esc(s.company)}</b> ${esc(s.job)}</td>
        <td data-l="현직자">${esc(s.mentor)}<small>${s.years}년차</small></td>
        <td data-l="신청">${applicantCount(s)}명<small>정원 ${s.cap}명</small></td>
        <td data-l="참가비">${won(s.price)}</td>
        <td class="end">${mine ? `<span class="tag">${STATUS[mine.status]}</span>` : closed ? '<span class="tag">모집 마감</span>' : `<button class="btn sm" type="button" data-apply="${s.id}">신청</button>`}</td>
      </tr>`; }).join('')}</tbody></table>` : '<p class="empty">찾는 세션이 없습니다. 다른 회사나 직무로 찾아보세요</p>';

  const mine = S.apps.filter(a => a.mine);
  $('#m-mine').innerHTML = mine.length ? `<ul class="mine">${mine.map(a => {
    const s = S.sessions.find(x => x.id === a.session) || {};
    return `<li class="st-${a.status}"><div><b>${esc(s.company)} ${esc(s.job)}</b><span>${s.when ? fmtWhen(s.when) : ''}</span></div><span class="tag">${STATUS[a.status]}</span>${a.status === 'picked' ? `<button class="btn sm primary" type="button" data-pay="${a.id}">${won(s.price)} 결제</button>` : ''}</li>`;
  }).join('')}</ul>` : '<p class="empty">아직 신청한 세션이 없습니다. 위 목록에서 가고 싶은 회사를 골라 자소서로 신청하세요</p>';
}
$('#m-search').addEventListener('input', renderStudent);
$('#m-sessions').addEventListener('click', e => { const b = e.target.closest('[data-apply]'); if (b) openApply(b.dataset.apply); });
$('#m-mine').addEventListener('click', e => {
  const b = e.target.closest('[data-pay]'); if (!b) return;
  toast('데모라서 실제 결제는 하지 않습니다. 결제가 끝나면 세션 링크를 받습니다');
});

let applying = null;
function openApply(sid, fromWrite) {
  const s = S.sessions.find(x => x.id === sid); if (!s) return;
  if (S.apps.some(a => a.session === sid && a.mine)) { toast('이미 신청한 세션입니다'); location.hash = '#mentor'; return; }
  applying = s;
  const f = $('#apply-form'); f.reset();
  $('#ap-h').textContent = `${s.company} ${s.job} 세션 신청`;
  $('#ap-sub').textContent = `${fmtWhen(s.when)}, ${s.place}, 현직자 ${s.mentor} (${s.years}년차), 정원 ${s.cap}명, ${won(s.price)}`;
  if (S.last) {
    f.elements.question.value = S.last.payload.question || '';
    f.elements.answer.value = fromWrite ? clean(S.last.data.draft) : (S.last.payload.draft || clean(S.last.data.draft));
  }
  $('#apply-dialog').showModal();
}
$('#apply-dialog').addEventListener('close', () => {
  if ($('#apply-dialog').returnValue !== 'apply' || !applying) return;
  const f = $('#apply-form');
  S.apps.push({ id: 'm' + Date.now().toString(36).slice(-5), session: applying.id, name: '나', mine: true, status: 'pending',
    question: f.elements.question.value.trim(), answer: f.elements.answer.value.trim(), ask: f.elements.ask.value.trim() });
  save(); toast('신청했습니다. 현직자가 선정하면 알려 드립니다');
  location.hash = '#mentor'; S.role = 'student'; renderMentor();
});

/* 현직자 쪽 */
let focusSid = null;
function renderMentorSide() {
  const own = S.sessions.filter(s => s.owner === 'me').sort((a, b) => a.when.localeCompare(b.when));
  if (!focusSid || !own.some(s => s.id === focusSid)) focusSid = own[0]?.id;
  $('#m-own').innerHTML = own.length ? `<ul class="own">${own.map(s => {
    const n = appsOf(s.id).length;
    const picked = appsOf(s.id).filter(a => a.status === 'picked').length;
    return `<li><button type="button" data-sid="${s.id}" aria-pressed="${s.id === focusSid}">
      <b>${esc(s.company)} ${esc(s.job)}</b><span>${fmtWhen(s.when)}, ${esc(s.place)}</span>
      <span class="nums">신청서 ${n}건${s.status === 'confirmed' ? `, ${picked}명 확정` : ''}</span></button></li>`;
  }).join('')}</ul>` : '<p class="empty">연 세션이 없습니다. 회사와 직무, 일시만 정하면 바로 열 수 있습니다</p>';
  renderScreen();
}
$('#m-own').addEventListener('click', e => { const b = e.target.closest('[data-sid]'); if (b) { focusSid = b.dataset.sid; renderMentorSide(); } });

function renderScreen() {
  const s = S.sessions.find(x => x.id === focusSid);
  const box = $('#m-screen');
  if (!s) { box.innerHTML = ''; return; }
  const apps = appsOf(s.id);
  const picked = apps.filter(a => a.sel || a.status === 'picked');
  const done = s.status === 'confirmed';
  const summarized = apps.some(a => a.ai);
  box.innerHTML = `
    <div class="screen-h">
      <div><h2>${esc(s.company)} ${esc(s.job)} 신청서</h2><p class="sub">${done ? '참가자를 확정했습니다. 선정된 사람에게 결제 안내가 갔습니다' : `신청서를 읽고 ${s.cap}명까지 고르세요. 고른 사람만 결제합니다`}</p></div>
      ${done ? '' : `<button class="btn ghost sm" type="button" id="sc-ai" ${apps.length ? '' : 'disabled'}>${summarized ? 'AI 요약 다시 받기' : 'AI로 한 줄씩 요약'}</button>`}
    </div>
    ${apps.length ? `<table class="tbl screen">
      <thead><tr><th class="ck">선정</th><th>지원자</th><th>무엇을 보여주려는지</th><th>강점</th><th>도와줄 점</th><th></th></tr></thead>
      <tbody>${apps.map(a => `<tr class="${a.status === 'picked' || a.sel ? 'on' : ''}">
        <td class="ck"><input type="checkbox" data-pick="${a.id}" aria-label="${esc(a.name)} 선정" ${a.sel || a.status === 'picked' ? 'checked' : ''} ${done ? 'disabled' : ''}></td>
        <td data-l="지원자"><b>${esc(a.name)}</b>${a.mine ? '<small>방금 신청</small>' : ''}</td>
        <td data-l="요약">${a.ai ? esc(clean(a.ai.summary)) : `<span class="muted">${esc(a.question)}</span>`}</td>
        <td data-l="강점">${a.ai ? esc(clean(a.ai.strength)) : '<span class="muted">요약 전</span>'}</td>
        <td data-l="도와줄 점">${a.ai ? esc(clean(a.ai.help)) : `<span class="muted">${esc(a.ask)}</span>`}</td>
        <td class="end"><button class="linkbtn" type="button" data-read="${a.id}">원문</button></td>
      </tr>`).join('')}</tbody></table>` : '<p class="empty">아직 들어온 신청서가 없습니다</p>'}
    <div class="settle">
      <div class="sum"><span>${done ? '확정' : '선택'} ${picked.length}명 / 정원 ${s.cap}명</span><b>${won(picked.length * s.price)}</b><small>1인 ${won(s.price)} 기준 세션 총액</small></div>
      ${done ? '' : `<button class="btn primary" type="button" id="sc-confirm" ${picked.length ? '' : 'disabled'}>${picked.length}명으로 확정</button>`}
    </div>
    <p class="cost" id="sc-cost">${esc(S.screenCost || '')}</p>`;
}

$('#m-screen').addEventListener('change', e => {
  const id = e.target.dataset.pick; if (!id) return;
  const s = S.sessions.find(x => x.id === focusSid);
  const a = S.apps.find(x => x.id === id);
  const n = appsOf(s.id).filter(x => x.sel).length;
  if (e.target.checked && n >= s.cap) { e.target.checked = false; toast(`정원 ${s.cap}명을 넘을 수 없습니다`); return; }
  a.sel = e.target.checked; save(); renderScreen();
});

$('#m-screen').addEventListener('click', async e => {
  const r = e.target.closest('[data-read]');
  if (r) {
    const a = S.apps.find(x => x.id === r.dataset.read);
    $('#rd-h').textContent = `${a.name}의 신청서`;
    $('#rd-q').textContent = a.question;
    $('#rd-a').textContent = a.answer;
    $('#rd-ask').textContent = `묻고 싶은 것: ${a.ask}`;
    $('#read-dialog').showModal();
  }
  if (e.target.id === 'sc-ai') {
    const s = S.sessions.find(x => x.id === focusSid);
    const apps = appsOf(s.id);
    e.target.disabled = true; e.target.textContent = '읽는 중';
    try {
      const j = await ai('screen', { company: s.company, job: s.job, applications: apps.map(a => ({ id: a.id, question: a.question, answer: a.answer, ask: a.ask })) });
      for (const it of j.data.items || []) { const a = S.apps.find(x => x.id === it.id); if (a) a.ai = it; }
      S.screenCost = costLine(j); save(); renderScreen();
    } catch (err) { toast(err.message); renderScreen(); }
  }
  if (e.target.id === 'sc-confirm') {
    const s = S.sessions.find(x => x.id === focusSid);
    for (const a of appsOf(s.id)) { a.status = a.sel ? 'picked' : 'passed'; delete a.sel; }
    s.status = 'confirmed'; save(); renderMentorSide();
    toast('확정했습니다. 선정된 사람에게 결제 안내가 갑니다');
  }
});

$('#s-new').addEventListener('click', () => {
  const f = $('#session-form'); f.reset();
  const d = new Date(Date.now() + 10 * 864e5); d.setHours(20, 0, 0, 0);
  f.elements.when.value = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  sdTotal(); $('#session-dialog').showModal();
});
function sdTotal() {
  const f = $('#session-form');
  $('#sd-total').textContent = `정원을 다 채우면 세션 총액 ${won((Number(f.elements.cap.value) || 0) * (Number(f.elements.price.value) || 0))}`;
}
$('#session-form').addEventListener('input', sdTotal);
$('#session-dialog').addEventListener('close', () => {
  if ($('#session-dialog').returnValue !== 'open') return;
  const f = $('#session-form');
  const s = { id: 's' + Date.now().toString(36).slice(-5), owner: 'me', mentor: '박O준', years: 4, status: 'open', extraApplicants: 0,
    company: f.elements.company.value.trim(), job: f.elements.job.value.trim(), when: f.elements.when.value, place: f.elements.place.value.trim(),
    cap: Number(f.elements.cap.value), price: Number(f.elements.price.value) };
  S.sessions.push(s); focusSid = s.id; save(); renderMentorSide(); toast('세션을 열었습니다. 취준생 목록에 바로 보입니다');
});

$('#reset').addEventListener('click', () => {
  if (!confirm('입력한 경험, 신청, 결과를 지우고 예시로 되돌릴까요?')) return;
  S = fresh(); save(); renderExps(); renderResult(); route(); toast('예시로 되돌렸습니다');
});

renderSamples(); renderExps(); renderResult(); updateCount(); route();
