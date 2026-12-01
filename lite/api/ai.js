// 틈 AI endpoint. The browser sends structured fields only; prompts are built here
// so the key cannot be used as an open proxy. Model: Groq free tier, gpt-oss-120b.

const MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']; // second one only when the free-tier limit hits the first
const SKILLS = ['문제해결', '도전', '데이터', '고객', '협업', '의사소통', '직업윤리', '리더십'];

const cut = (s, n) => String(s ?? '').slice(0, n);

function reviewPrompt(p) {
  const exps = (p.experiences || []).slice(0, 8).map(e =>
    `[${cut(e.id, 8)}] ${cut(e.title, 60)}\n상황/문제: ${cut(e.situation, 400)}\n내가 한 일: ${cut(e.action, 500)}\n결과: ${cut(e.result, 300)}`
  ).join('\n\n');
  const limit = Math.max(200, Math.min(2000, Number(p.limit) || 800));
  const company = cut(p.company, 40) || '지원 회사';
  const job = cut(p.job, 40) || '지원 직무';
  const draft = cut(p.draft, 2500).trim();
  return [
    {
      role: 'system',
      content: `너는 한국 기업 신입 채용의 자기소개서 평가 패널이다.
평가 원칙: 평가자는 어떤 활동을 했는지보다, 지원자가 문제를 어떻게 받아들였고 누구와 어떻게 소통하며 풀어 갔는지, 그래서 어떤 사람인지를 본다. 활동 이름이나 수상 자체는 점수 근거가 아니다.
사용자 경험과 초안에 적힌 사실만 쓴다. 거기 없는 숫자, 성과, 행동, 사람, 감정은 절대 지어내지 마라. 더 쓰면 좋을 디테일은 [이때 한 말], [숫자]처럼 대괄호 빈칸으로 남겨라. 입력에 없는 숫자가 하나라도 들어가면 실패다.
점수 기준(엄격하게): 90 이상 = 바로 제출해도 되는 수준. 70대 = 소재는 좋지만 과정이나 소통이 덜 드러남. 50대 = 일반론이 많고 구체적 행동이 적음. 40 이하 = 문항에 답하지 못함. 초안이 글자 수 제한의 절반보다 짧으면 60점을 넘기지 마라. "중요성을 배웠다" 같은 일반론 마무리는 감점한다.
한국어로, 짧고 구체적으로 써라. 반드시 JSON 하나만 출력한다.`,
    },
    {
      role: 'user',
      content: `회사: ${company}
직무: ${job}
문항: ${cut(p.question, 400)}
글자 수 제한: ${limit}자

내 경험:
${exps || '(없음)'}

내 초안:
${draft || '(없음. 가장 맞는 경험을 소재로 평가하고 초안을 새로 써라)'}

아래 키를 가진 JSON 객체 하나로 답하라. 숫자는 따옴표 없는 정수.
- intent: 이 문항이 실제로 확인하려는 것, 1문장
- matches: 맞는 순서로 최대 2개 배열. 각 원소 {id: 경험 id 문자열, fit: 0~100, angle: 이 경험으로 보여줄 모습 1문장, ask: 초안에 더 넣어야 할 디테일을 묻는 질문 1개}. 맞는 경험이 없으면 []
- panel: '내 초안'을 평가한다(초안이 없으면 가장 맞는 경험 소재를 평가). 네가 다시 쓴 draft를 평가하지 마라. 정확히 3개 배열. role은 순서대로 "인사담당자", "${job} 현직자", "${company} 팀장". 각 원소 {role, score: 0~100, good: 잘된 점 1문장, fix: 고칠 점 1문장}
- draft: 개선한 자소서 본문. 문자열 3~4개짜리 배열(문단 하나가 원소 하나). 문단마다 공백 제외 약 ${Math.round(limit * 0.85 / 3.5)}자, 합쳐서 ${Math.round(limit * 0.8)}~${limit}자. matches 첫 번째 경험 하나만 소재로 쓰고 다른 경험의 사실을 섞지 마라. 첫 문단 첫 문장에 핵심. 문제를 어떻게 받아들였는지, 누구와 어떻게 이야기했는지, 무엇을 했는지 순서로. 입력된 사실만으로 분량이 모자라면 지어내지 말고, 학생이 직접 채울 대괄호 칸이 든 문장으로 분량을 맞춰라. 예: '처음 점장님께 [그때 드린 말]이라고 말씀드렸고, [점장님의 반응]', '가장 어려웠던 점은 [어려웠던 순간]이었습니다'. 대괄호 칸은 3~6개
- gap: 이 문항 답을 더 강하게 만들려면 새로 쌓을 경험이 필요한지. {need: true 또는 false, skill: 새로 쌓으면 가장 도움이 될 역량으로 ${SKILLS.map(x => `"${x}"`).join(', ')} 중 하나, why: 이 문항에 쓸 경험에서 부족한 점 1문장}

예시 모양: {"intent":"...","matches":[{"id":"e1","fit":82,"angle":"...","ask":"..."}],"panel":[{"role":"인사담당자","score":64,"good":"...","fix":"..."}],"draft":["...","...","..."],"gap":{"need":false,"skill":"협업","why":"..."}}}`,
    },
  ];
}

function screenPrompt(p) {
  const apps = (p.applications || []).slice(0, 30).map(a =>
    `[${cut(a.id, 12)}] 문항: ${cut(a.question, 200)}\n답변: ${cut(a.answer, 1200)}\n질문: ${cut(a.ask, 200)}`
  ).join('\n\n');
  return [
    {
      role: 'system',
      content: `너는 현직자 멘토가 소그룹 멘토링 참가자를 고르도록 돕는 비서다. 각 지원서를 공정하게 요약한다.
지원서에 없는 내용은 지어내지 마라. 한국어로 짧게. 반드시 JSON 하나만 출력한다.`,
    },
    {
      role: 'user',
      content: `세션: ${cut(p.company, 40)} ${cut(p.job, 40)}

지원서:
${apps}

아래 모양의 JSON 객체 하나로 답하라. 지원서마다 원소 하나.
{"items":[{"id":"a1","summary":"어떤 경험으로 무엇을 보여주려는지 1문장","strength":"가장 강한 점 1구절","help":"멘토가 도와주면 가장 좋아질 점 1구절"}]}`,
    },
  ];
}

export async function runTask(body, key) {
  const task = body?.task;
  const messages = task === 'review' ? reviewPrompt(body.payload || {})
    : task === 'screen' ? screenPrompt(body.payload || {})
    : null;
  if (!messages) return { status: 400, json: { error: '알 수 없는 요청입니다' } };
  if (!key) return { status: 500, json: { error: 'GROQ_API_KEY가 설정되지 않았습니다' } };

  const t0 = Date.now();
  let model = MODELS[0];
  const call = jsonMode => fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature: 0.3, reasoning_effort: 'medium', ...(jsonMode ? { response_format: { type: 'json_object' } } : {}) }),
  });
  let r = await call(true);
  let out = await r.json().catch(() => ({}));
  if (r.status === 429) { model = MODELS[1]; r = await call(true); out = await r.json().catch(() => ({})); }
  if (r.status === 400 && /json/i.test(out?.error?.message || '')) { r = await call(false); out = await r.json().catch(() => ({})); }
  const ms = Date.now() - t0;
  if (!r.ok) {
    const msg = out?.error?.message || `HTTP ${r.status}`;
    return { status: 502, json: { error: r.status === 429 ? '무료 사용량을 잠시 초과했습니다. 1분 뒤 다시 시도하세요' : `AI 응답 실패: ${msg}` } };
  }
  let data;
  try { const t = out.choices?.[0]?.message?.content || ''; data = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); }
  catch { return { status: 502, json: { error: 'AI가 형식에 맞지 않는 답을 보냈습니다. 다시 시도하세요' } }; }
  if (task === 'review') {
    if (Array.isArray(data.draft)) data.draft = data.draft.join('\n\n');
    // A draft under half the limit cannot be submission-ready, whatever the model says.
    const p = body.payload || {};
    const len = String(p.draft || '').replace(/\s/g, '').length;
    const limit = Number(p.limit) || 800;
    if (len && len < limit / 2) for (const r of data.panel || []) if (r.score > 60) { r.score = 60; r.capped = true; }
  }
  return { status: 200, json: { data, usage: out.usage || {}, model, ms } };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST만 받습니다' }); return; }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const { status, json } = await runTask(body, process.env.GROQ_API_KEY);
  res.status(status).json(json);
}
