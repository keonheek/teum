# 틈 lite (AI캡스톤 9조, 2차 멘토링 반영판)

Live demo: https://teum-lite.vercel.app

Built 2026-11-10 from the 11/09 2차 멘토링 합의 사항: 공모전 추천은 부수 기능으로 내리고, 자소서 피드백과 현직자 멘토링을 중심으로 재구성. PoC 기준 1인당 LLM 비용 측정.

The earlier full PoC (the repo root, rule-based, no LLM, live at https://teum-kappa.vercel.app) is untouched. This app reuses its real listing feed (`feed.js`, copied 11-10).

## Two services, one page

| Tab | What it does |
|---|---|
| 자소서 피드백 (main) | 회사, 직무, 문항, 초안(선택) → 평가 패널 3명(인사담당자, 직무 현직자, 회사 팀장) 점수와 고칠 점 → 내 경험으로 다시 쓴 초안 → 맞는 경험 → 그 문항을 강하게 만들 역량의 모집 중 공모전/대외활동 → 현직자 세션 신청 |
| 현직자 멘토링 | 멘토 제안 모델: 같은 회사·직무 지원자들이 자소서로 신청 → 현직자가 읽고(AI 한 줄 요약) 정원만큼 선정 → 선정자만 1인 3만 원 결제, 소그룹 1시간. 취준생/현직자 보기 전환 |

Every AI call shows its tokens and the cost if moved to Groq paid pricing (the mentor's "1인당 비용" ask). Measured 11-10: one 자소서 review ≈ 2,000 to 4,000 tokens ≈ 1 to 2.5원.

## Run

```
cd lite && node dev.mjs   # http://localhost:5180, reads GROQ_API_KEY from env or lite/.env.local
```

Deploy: Vercel static + `api/ai.js` function with `lite/` as the project root; set `GROQ_API_KEY` in the project env.

## Guards

- Prompts are built server-side; the browser sends fields only, so the key is not an open proxy.
- The model may not invent facts. Missing details come back as `[대괄호]` blanks (yellow). Any number in the draft that is not in the student's experiences or draft is wavy-underlined.
- A draft shorter than half the limit is capped at 60 points server-side.
- Free-tier 429 on gpt-oss-120b falls back to gpt-oss-20b once.

## Known gaps

- No backend: experiences, sessions, applications live in one browser's localStorage. Mentor and student are a view toggle on the same device. Real use needs a DB and accounts.
- 현직자 재직 인증 and payment are not implemented (payment button is a demo toast).
- Listings are the 11-03 sweep; refresh with `shared/scrape/sweep.py` from the full PoC, then copy `shared/feed.js` here.
- Drafts run short of the limit when the experience has few facts (by design: blanks instead of invented content). Small fact-order slips still happen.
- Groq free tier rate limit was hit once during testing; a class-wide demo at the same minute may see the 1-minute retry message.
