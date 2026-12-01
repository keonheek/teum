// Seed data for the demo. People, experiences and sessions are examples; listings in feed.js are real.

const SEED_EXPS = [
  {
    id: 'e1', title: '마케팅 공모전 팀 방향 갈등 조율',
    situation: '4명 팀에서 타깃 고객을 두고 의견이 둘로 갈려 일주일 동안 진도가 멈췄습니다. 마감은 2주 남아 있었습니다.',
    action: '두 안의 장단점을 같은 기준표(시장 크기, 실행 비용, 차별성)로 정리하자고 제안했습니다.\n기준별 점수에서 밀린 안의 좋은 아이디어는 보조 전략으로 살렸습니다.\n매일 밤 10분 진행 점검 통화를 만들었습니다.',
    result: '3일 만에 합의했고 마감 전에 제출해 본선에 진출했습니다.',
  },
  {
    id: 'e2', title: '학회 홍보 채널 개편',
    situation: '학회 인스타그램이 행사 공지만 올라와 신입 모집 지원자가 전년보다 40% 줄었습니다.',
    action: '지원자 설문 52건을 분석해 활동 후기 콘텐츠 수요가 가장 크다는 것을 확인했습니다.\n주 2회 후기 카드뉴스와 릴스 일정을 만들고 학회원 6명에게 촬영을 나눠 맡겼습니다.',
    result: '3개월 만에 팔로워 380명에서 1,240명, 다음 학기 지원자 2.1배.',
  },
  {
    id: 'e3', title: '카페 아르바이트 발주 방식 개선',
    situation: '우유와 디저트 폐기가 주 2회씩 나와 점장님이 매주 손실을 걱정했습니다.',
    action: '요일별 판매량을 3주 동안 직접 기록해 엑셀 발주표를 만들었습니다.\n점장님과 다른 파트타이머에게 사용법을 설명하고 2주 동안 같이 써 보며 고쳤습니다.',
    result: '폐기량이 한 달 기준 31% 줄었고 발주표는 지금도 매장에서 씁니다.',
  },
];

const SAMPLE_QUESTIONS = [
  { label: '어려운 문제 해결', q: '본인이 경험한 가장 어려웠던 문제와 이를 해결하기 위해 했던 노력을 구체적으로 기술해 주십시오.', limit: 800 },
  { label: '협업과 갈등', q: '공동의 목표를 위해 다른 사람과 협업하는 과정에서 갈등을 겪고 이를 극복한 경험을 기술해 주십시오.', limit: 700 },
  { label: '지원 동기', q: '해당 직무에 지원한 이유와 입사 후 이루고 싶은 목표를 기술해 주십시오.', limit: 1000 },
];

// owner 'me' = the 현직자 demo account
const SEED_SESSIONS = [
  { id: 's1', owner: 'me', company: 'CJ제일제당', job: '국내영업', mentor: '박O준', years: 4, when: '2026-11-21T14:00', place: '온라인(Zoom)', cap: 10, price: 30000, status: 'open', extraApplicants: 17 },
  { id: 's2', owner: 'x', company: 'SK하이닉스', job: 'HR', mentor: '이O은', years: 6, when: '2026-11-24T20:00', place: '온라인(Zoom)', cap: 8, price: 30000, status: 'open', extraApplicants: 11 },
  { id: 's3', owner: 'x', company: '아모레퍼시픽', job: '브랜드 마케팅', mentor: '정O린', years: 3, when: '2026-11-27T19:30', place: '강남역 스터디룸', cap: 10, price: 30000, status: 'open', extraApplicants: 14 },
  { id: 's4', owner: 'x', company: '네이버', job: '서비스 기획', mentor: '최O우', years: 5, when: '2026-12-01T20:00', place: '온라인(Zoom)', cap: 8, price: 35000, status: 'open', extraApplicants: 6 },
];

// applications to s1 from other students, shown in the 현직자 view
const SEED_APPS = [
  { id: 'a1', session: 's1', name: '김O현', question: '지원 동기와 입사 후 목표', answer: '편의점 야간 아르바이트를 1년 하며 CJ 상온 HMR이 들어오는 날 매출이 오르는 것을 봤습니다. 점주님께 진열 위치를 계산대 옆으로 옮기자고 제안했고, 2주 동안 햇반컵반 판매가 [ ]개에서 1.6배로 늘었습니다. 현장에서 상품이 팔리는 구조를 만드는 영업 담당자가 되고 싶습니다.', ask: '영업 직무에서 숫자 경험을 어떻게 보여줘야 할까요?', status: 'pending' },
  { id: 'a2', session: 's1', name: '오O민', question: '가장 어려웠던 문제와 해결 노력', answer: '교내 축제 푸드트럭 섭외를 맡았는데 3곳이 일주일 전에 취소했습니다. 인근 상권 사장님 14분께 직접 찾아가 축제 유동 인구 자료를 보여 드리며 설득했고, 2곳을 새로 섭외해 행사를 열었습니다. 거절을 받은 뒤 다시 설득할 근거를 찾는 과정이 영업과 닮았다고 느꼈습니다.', ask: '거절 경험을 너무 길게 쓰면 안 좋을까요?', status: 'pending' },
  { id: 'a3', session: 's1', name: '한O서', question: '협업 경험', answer: '경영전략 수업 팀 프로젝트에서 조장을 맡았습니다. 팀원 한 명이 연락이 안 돼 일정이 밀렸고, 역할을 다시 나누고 중간 점검을 두 번 넣었습니다. 결과적으로 A+를 받았습니다.', ask: '평범한 팀플 경험을 어떻게 살릴 수 있을까요?', status: 'pending' },
  { id: 'a4', session: 's1', name: '윤O희', question: '지원 동기와 입사 후 목표', answer: '식품 유통 MD 인턴 3개월 동안 대형마트 바이어 미팅에 6번 동행했습니다. 행사 매대 협상에서 경쟁사가 가격만 이야기할 때, 우리 팀은 지난 행사 판매 데이터를 들고 가 매대를 하나 더 받았습니다. CJ제일제당 국내영업에서 데이터로 거래처를 설득하는 일을 하고 싶습니다.', ask: '인턴 경험과 지원 동기를 어떻게 이어야 할까요?', status: 'pending' },
  { id: 'a5', session: 's1', name: '서O진', question: '가장 어려웠던 문제와 해결 노력', answer: '봉사 동아리 회계를 맡았을 때 장부와 통장 잔액이 23만 원 맞지 않았습니다. 6개월 치 영수증을 다시 맞춰 보며 중복 입금 2건을 찾았고, 이후 매달 두 명이 교차 확인하는 규칙을 만들었습니다.', ask: '영업 직무에 회계 경험이 도움이 될까요?', status: 'pending' },
  { id: 'a6', session: 's1', name: '장O우', question: '협업 경험', answer: '해외 봉사에서 현지 학생들과 한 달 동안 교육 프로그램을 운영했습니다. 말이 잘 통하지 않아 그림 카드와 매일 아침 10분 회의로 일정을 맞췄고, 마지막 주에는 현지 학생들이 직접 수업을 진행했습니다.', ask: '이 경험을 영업 역량으로 연결할 수 있을까요?', status: 'pending' },
];

// 직무 text → feed tags
const JOB_TAGS = [
  [/마케팅|브랜드|광고|홍보|PR/i, ['마케팅', '콘텐츠', '기획']],
  [/영업|세일즈|sales|MD|유통/i, ['마케팅', '기획', '창업']],
  [/기획|PM|PO|전략|컨설팅/i, ['기획', '창업', '정책']],
  [/HR|인사|조직|교육/i, ['교육', '기획', '봉사']],
  [/개발|엔지니어|IT|SW|소프트웨어|백엔드|프론트/i, ['개발', '공학', 'AI']],
  [/데이터|AI|분석/i, ['데이터', 'AI', '공학']],
  [/재무|회계|금융|투자|은행|증권/i, ['금융', '정책']],
  [/디자인|UX|UI/i, ['디자인', '콘텐츠']],
  [/글로벌|해외|무역/i, ['글로벌']],
  [/ESG|지속가능|환경/i, ['ESG', '환경']],
];

// Groq paid prices, USD per 1M tokens (console.groq.com/docs/model/..., checked 2026-11-10). The KRW rate is an assumption.
const PRICES = { 'openai/gpt-oss-120b': { in: 0.15, out: 0.60 }, 'openai/gpt-oss-20b': { in: 0.075, out: 0.30 } };
const KRW_PER_USD = 1400;
