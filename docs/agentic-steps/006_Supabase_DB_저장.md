# 006_Supabase_DB_저장

작성일: 2026-05-15 13:55 KST  
단계 목적: Supabase DB 테이블을 만들고 감성 분석 결과를 서버에서 저장한다.

---

## 1. 목표

완료 후 다음이 가능해야 한다.

- `sentiment_analysis_logs` 테이블 생성
- RLS 활성화
- 서버에서 Supabase service role key로 insert
- `/api/analyze` 성공 시 분석 로그 저장
- 저장 실패가 발생해도 분석 결과는 사용자에게 반환
- 응답 meta에 저장 성공 여부 표시

---

## 2. 테이블 생성 SQL

Supabase SQL Editor에서 실행한다.

```sql
create table if not exists sentiment_analysis_logs (
  id uuid primary key default gen_random_uuid(),
  input_text text not null,
  sentiment text not null check (sentiment in ('positive', 'negative', 'neutral')),
  label_ko text not null check (label_ko in ('긍정', '부정', '중립')),
  confidence integer not null check (confidence >= 0 and confidence <= 100),
  reason text not null,
  request_status text not null default 'success' check (request_status in ('success', 'failed')),
  error_message text,
  model_name text,
  created_at timestamptz not null default now()
);
```

---

## 3. 인덱스 생성 SQL

```sql
create index if not exists idx_sentiment_analysis_logs_created_at
on sentiment_analysis_logs (created_at desc);

create index if not exists idx_sentiment_analysis_logs_sentiment
on sentiment_analysis_logs (sentiment);
```

---

## 4. RLS 활성화

```sql
alter table sentiment_analysis_logs enable row level security;
```

MVP에서는 클라이언트에서 직접 insert/select하지 않는다. 서버의 `SUPABASE_SERVICE_ROLE_KEY`로만 insert한다. 따라서 public policy를 만들지 않는다.

---

## 5. Supabase 클라이언트 구현

`lib/supabase.js`

```javascript
import { createClient } from "@supabase/supabase-js";

export function createSupabaseAdminClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Supabase environment variables are missing.");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}
```

중요:
- 이 파일은 서버에서만 import한다.
- 프론트엔드 `public/app.js`에서 import하지 않는다.
- `SUPABASE_SERVICE_ROLE_KEY`는 브라우저에 절대 노출하지 않는다.

---

## 6. 저장 로직

OpenAI 분석 성공 이후 다음 로직을 추가한다.

```javascript
let saved = false;

try {
  await saveAnalysisLog({
    inputText: validation.text,
    result,
    modelName: OPENAI_MODEL
  });
  saved = true;
} catch (storageError) {
  console.error("Supabase save failed:", storageError);
  saved = false;
}

return sendJson(response, 200, {
  ok: true,
  data: result,
  meta: {
    saved,
    model: OPENAI_MODEL
  }
});
```

핵심:
- Supabase 저장 실패가 전체 분석 실패가 되면 안 된다.
- 사용자는 분석 결과를 받아야 한다.
- 저장 실패는 서버 로그와 `meta.saved=false`로만 표현한다.

---

## 7. 이 단계의 에이전트 프롬프트

```text
너는 Supabase DB 연동을 담당하는 백엔드 개발 에이전트다.

목표:
AI 감성 분석 결과를 Supabase의 sentiment_analysis_logs 테이블에 저장하라.

해야 할 일:
1. Supabase SQL Editor에서 실행할 테이블 생성 SQL을 제공한다.
2. created_at, sentiment 인덱스를 생성한다.
3. RLS를 활성화한다.
4. 클라이언트 직접 접근 policy는 만들지 않는다.
5. lib/supabase.js에 서버 전용 admin client 생성 함수를 구현한다.
6. api/analyze.js에서 OpenAI 분석 성공 후 Supabase insert를 수행한다.
7. 저장 성공 시 meta.saved=true를 반환한다.
8. 저장 실패 시 분석 결과는 그대로 반환하고 meta.saved=false를 반환한다.
9. 저장 실패의 상세 내용은 서버 로그에만 남긴다.

제약:
- SUPABASE_SERVICE_ROLE_KEY를 프론트엔드에 노출하지 않는다.
- public/app.js에서 Supabase client를 만들지 않는다.
- RLS를 끄지 않는다.
- 저장 실패 때문에 사용자 분석 결과 표시를 막지 않는다.
- DB 컬럼명을 PRD와 다르게 임의 변경하지 않는다.

완료 후 보고:
- 생성한 SQL
- 수정한 파일 목록
- 저장 성공 응답 예시
- 저장 실패 시 동작
- Supabase Dashboard에서 확인해야 할 항목
```

---

## 8. Supabase Dashboard 검증

- [ ] `sentiment_analysis_logs` 테이블 존재
- [ ] RLS enabled 상태
- [ ] 인덱스 생성 완료
- [ ] API 요청 후 row가 추가됨
- [ ] `input_text`가 정상 저장됨
- [ ] `sentiment`가 enum 범위 내 값으로 저장됨
- [ ] `confidence`가 0~100 사이로 저장됨
- [ ] `created_at`이 자동 생성됨

---

## 9. API 테스트

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"정말 만족스러운 하루였다.\"}"
```

기대:

- HTTP 200
- `ok: true`
- `meta.saved: true`
- Supabase row 추가

---

## 10. 다음 단계

`007_통합_에러처리_보안.md`로 이동한다.
