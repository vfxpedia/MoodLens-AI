# 009_Vercel_배포_운영

작성일: 2026-05-15 13:55 KST  
단계 목적: Vercel에 서비스를 배포하고 환경변수, 로그, Preview/Production 동작을 검증한다.

---

## 1. 목표

완료 후 다음이 가능해야 한다.

- Vercel 프로젝트 생성
- GitHub 저장소 연결 또는 Vercel CLI 배포
- 환경변수 등록
- Preview 배포 테스트
- Production 배포
- API 함수 로그 확인
- 배포 실패 시 롤백

---

## 2. 배포 전 필수 확인

### 2.1 로컬 테스트

- [ ] `npm install` 성공
- [ ] `npm run dev` 성공
- [ ] `/` 페이지 정상 표시
- [ ] `/api/analyze` 정상 응답
- [ ] Supabase 저장 성공
- [ ] 보안 테스트 통과

### 2.2 환경변수 준비

Vercel Dashboard에 다음 환경변수를 등록한다.

```bash
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

주의:
- `.env` 파일을 GitHub에 올리지 않는다.
- Vercel의 Production, Preview, Development 환경변수 범위를 확인한다.
- Preview와 Production에서 같은 Supabase DB를 쓸지 분리할지 결정한다.

---

## 3. GitHub 기반 배포

절차:

1. GitHub 저장소 생성
2. 로컬 프로젝트 push
3. Vercel Dashboard 접속
4. Add New Project
5. GitHub 저장소 import
6. Framework Preset은 Other 또는 자동 감지 사용
7. Environment Variables 등록
8. Deploy 클릭

권장 설정:

| 항목 | 값 |
|---|---|
| Framework Preset | Other |
| Build Command | 비워둠 또는 없음 |
| Output Directory | public |
| Install Command | npm install |
| Development Command | vercel dev |

---

## 4. Vercel CLI 배포

```bash
npm install -g vercel
vercel login
vercel
vercel --prod
```

개발 중에는 먼저 preview 배포를 사용한다.

```bash
vercel
```

Production 확정 시:

```bash
vercel --prod
```

---

## 5. 배포 후 테스트

화면 테스트:

```text
https://your-project.vercel.app
```

확인:

- [ ] 페이지 정상 표시
- [ ] 스타일 정상 로드
- [ ] textarea 입력 가능
- [ ] 버튼 클릭 가능
- [ ] 모달 표시 가능

API 테스트:

```bash
curl -X POST https://your-project.vercel.app/api/analyze \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"오늘은 배포가 잘 되어서 기분이 좋다.\"}"
```

기대:

- HTTP 200
- `ok: true`
- `meta.saved: true`

---

## 6. Vercel 로그 확인

Vercel Dashboard에서 확인한다.

```text
Project → Deployments → Latest Deployment → Functions → Logs
```

확인할 것:

- OpenAI API 오류
- Supabase 저장 오류
- 환경변수 누락
- Function timeout
- Unexpected 500

---

## 7. 배포 실패 원인별 대응

| 증상 | 가능 원인 | 대응 |
|---|---|---|
| 404 | public 라우팅 문제 | 폴더 구조, vercel.json 확인 |
| 500 | 환경변수 누락 | Vercel 환경변수 확인 |
| 502 | OpenAI API 실패 | API Key, 모델명, quota 확인 |
| saved false | Supabase 저장 실패 | URL, service role key, 테이블명 확인 |
| CSS 미적용 | 경로 문제 | `/styles.css` 경로 확인 |
| API가 로컬만 동작 | Vercel Function 구조 오류 | `/api/analyze.js` 위치 확인 |

---

## 8. 롤백 전략

Vercel Dashboard:

1. Project → Deployments
2. 이전 정상 Deployment 선택
3. Promote to Production 또는 Rollback 실행

Git 기준:

```bash
git log --oneline
git revert <commit_hash>
git push
```

---

## 9. 에이전트 프롬프트

```text
너는 Vercel 배포와 운영 검증을 담당하는 DevOps 에이전트다.

목표:
AI 감성 분석 서비스를 Vercel에 안전하게 배포하고, 환경변수와 서버리스 함수가 정상 작동하는지 검증하라.

해야 할 일:
1. 배포 전 로컬 테스트 통과 여부를 확인한다.
2. Vercel 배포에 필요한 환경변수 목록을 정리한다.
3. GitHub 연동 배포 또는 Vercel CLI 배포 방법을 안내한다.
4. Preview 배포를 먼저 수행한다.
5. Preview URL에서 UI와 API를 테스트한다.
6. Supabase 저장 여부를 확인한다.
7. 브라우저와 Network 탭에서 민감한 키 노출 여부를 확인한다.
8. 문제가 없으면 Production 배포 절차를 안내한다.
9. 배포 실패 시 원인별 대응표를 제공한다.
10. 롤백 절차를 문서화한다.

제약:
- .env 파일을 GitHub에 커밋하지 않는다.
- Vercel 환경변수 값을 문서나 로그에 그대로 출력하지 않는다.
- Preview 테스트 없이 Production 배포를 강행하지 않는다.

완료 후 보고:
- 배포 URL
- 환경변수 등록 여부
- Preview 테스트 결과
- Production 배포 여부
- 롤백 가능 상태
```

---

## 10. 배포 완료 보고 템플릿

```md
# 배포 완료 보고

## 배포일
YYYY-MM-DD

## 배포 URL
- Preview:
- Production:

## 환경변수
- OPENAI_API_KEY: 등록 완료 / 미등록
- OPENAI_MODEL: 등록 완료 / 미등록
- SUPABASE_URL: 등록 완료 / 미등록
- SUPABASE_SERVICE_ROLE_KEY: 등록 완료 / 미등록

## 테스트 결과
| 항목 | 결과 |
|---|---|
| 페이지 접속 | PASS |
| API 요청 | PASS |
| OpenAI 응답 | PASS |
| Supabase 저장 | PASS |
| 모바일 | PASS |
| 키 노출 확인 | PASS |

## 배포 판단
- [ ] Production 운영 가능
- [ ] 수정 후 재배포 필요
```

---

## 11. 다음 단계

`010_에이전틱_반복개선_체크리스트.md`로 이동한다.
