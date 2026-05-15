import { createClient } from "@supabase/supabase-js";

/**
 * 서버 전용 Supabase 관리자 클라이언트 생성
 * (Service Role Key를 사용하여 RLS를 우회하고 DB 작업을 수행합니다)
 */
export function createSupabaseAdminClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}
