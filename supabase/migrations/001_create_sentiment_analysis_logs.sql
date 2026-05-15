-- 001_create_sentiment_analysis_logs.sql
-- 감성 분석 이력을 저장하는 테이블을 생성합니다.

CREATE TABLE IF NOT EXISTS sentiment_analysis_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  input_text TEXT NOT NULL,
  sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'negative', 'neutral')),
  label_ko TEXT NOT NULL CHECK (label_ko IN ('긍정', '부정', '중립')),
  confidence INTEGER NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  reason TEXT NOT NULL,
  request_status TEXT NOT NULL DEFAULT 'success' CHECK (request_status IN ('success', 'failed')),
  error_message TEXT,
  model_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 성능 최적화를 위한 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_sentiment_analysis_logs_created_at 
ON sentiment_analysis_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sentiment_analysis_logs_sentiment 
ON sentiment_analysis_logs (sentiment);

-- RLS (Row Level Security) 활성화
ALTER TABLE sentiment_analysis_logs ENABLE ROW LEVEL SECURITY;

-- 서버(Service Role)에서만 접근 가능하도록 설정 
-- (MVP에서는 클라이언트 직접 조회를 허용하지 않으므로 추가 정책을 생성하지 않음)
