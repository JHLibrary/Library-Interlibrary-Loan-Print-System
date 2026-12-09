-- ============================================================================
-- 상호대차 간지출력 — Supabase 설치 스크립트 (이 파일 하나만 실행하면 됩니다)
-- ----------------------------------------------------------------------------
-- 실행 방법: Supabase 대시보드 > SQL Editor > 이 파일 내용을 전부 붙여넣고 Run
--
-- 여러 번 실행해도 안전합니다(이미 있는 테이블·데이터·PIN은 그대로 둡니다).
--
-- 보안 구조
--   - libraries(도서관 목록): 누구나 읽기만 가능, 직접 쓰기는 막혀 있음
--   - 쓰기(추가·수정·삭제): 관리자 PIN을 DB 안에서 확인하는 함수로만 가능
--   - app_config(PIN 보관): 브라우저에서 읽을 수 없음
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) 도서관 목록 테이블 + 광진구 도서관 기본 데이터
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS libraries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,          -- 엑셀에 표시되는 원본 도서관명
  display_name TEXT NOT NULL,          -- 카드에 표시될 짧은 이름
  color TEXT NOT NULL DEFAULT '#6366F1', -- 배지 색상 (HEX)
  type TEXT NOT NULL DEFAULT 'general' CHECK (type IN ('general', 'smart')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO libraries (name, display_name, color, type, sort_order) VALUES
  ('광진정보도서관', '광진정보도서관', '#044984', 'general', 0),
  ('자양한강도서관', '한강도서관', '#e8630f', 'general', 1),
  ('중곡문화체육센터도서관', '중곡도서관', '#406d0f', 'general', 2),
  ('자양제4동도서관', '자양4동도서관', '#d9c000', 'general', 3),
  ('구의제3동도서관', '구의3동도서관', '#6969be', 'general', 4),
  ('군자동도서관', '군자동도서관', '#e591ab', 'general', 5),
  ('아차산숲속도서관', '아차산숲속', '#487497', 'general', 6),
  ('광진어린이영어도서관', '어린이영어', '#e84b4b', 'general', 7),
  ('군자역스마트도서관', '군자역 스마트', '#8bbeeb', 'smart', 8),
  ('중곡스마트도서관', '중곡 스마트', '#abe46e', 'smart', 9),
  ('구의역스마트도서관', '구의역 스마트', '#8bbeeb', 'smart', 10),
  ('광진구민체육센터스마트도서관', '구민체육센터 스마트', '#8bbeeb', 'smart', 11),
  ('광진문화예술회관스마트도서관', '문화예술회관 스마트', '#f4ac80', 'smart', 12),
  ('어린이대공원역스마트도서관', '어린이대공원 스마트', '#f4ac80', 'smart', 13),
  ('아차산역스마트도서관', '아차산역 스마트', '#abe46e', 'smart', 14)
ON CONFLICT (name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2) 관리자 PIN 저장용 설정 테이블
--    - 프론트엔드 번들에 PIN을 넣지 않고 DB에만 보관한다.
--    - RLS로 SELECT/쓰기를 모두 막아, anon 키로는 값을 읽을 수도 없다.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;
-- 정책을 하나도 만들지 않으면 anon/authenticated 는 접근 불가(기본 거부).
-- SECURITY DEFINER 함수만 소유자 권한으로 이 테이블을 읽는다.

-- 처음 PIN은 1234 — 설치가 끝나면 이 파일 맨 아래 방법으로 반드시 바꾸세요.
-- (이미 PIN이 있으면 건드리지 않습니다)
INSERT INTO app_config (key, value)
VALUES ('admin_pin', '1234')
ON CONFLICT (key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3) libraries 테이블 RLS 재설정: 읽기만 공개, 쓰기는 차단
-- ----------------------------------------------------------------------------
ALTER TABLE libraries ENABLE ROW LEVEL SECURITY;

-- 예전 버전이 만든 "누구나 쓰기" 정책이 남아 있으면 지운다
DROP POLICY IF EXISTS "Anyone can read libraries" ON libraries;
DROP POLICY IF EXISTS "Anyone can insert libraries" ON libraries;
DROP POLICY IF EXISTS "Anyone can update libraries" ON libraries;
DROP POLICY IF EXISTS "Anyone can delete libraries" ON libraries;

-- 읽기만 공개 (카드 색상/표시명은 모두가 조회 가능해야 함)
-- 이미 있으면 지우고 다시 만든다 → 여러 번 실행해도 안전(멱등)
DROP POLICY IF EXISTS "Public read libraries" ON libraries;
CREATE POLICY "Public read libraries"
  ON libraries FOR SELECT
  USING (true);

-- 2026년 이후 새로 만든 Supabase 프로젝트는 사이트 키(anon)에 표 읽기 권한을 자동으로 주지 않는다.
-- 이 줄이 없으면 사이트가 도서관 목록(색·표시명)을 못 불러온다. 읽기 권한만 준다.
GRANT SELECT ON libraries TO anon, authenticated;

-- INSERT/UPDATE/DELETE 정책은 만들지 않는다 → anon/authenticated 직접 쓰기 전면 차단.
-- (쓰기는 아래 SECURITY DEFINER 함수를 통해서만 수행)

-- ----------------------------------------------------------------------------
-- 4) PIN 검증 함수 (관리자 로그인과 아래 쓰기 함수에서 사용)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION verify_admin_pin(p_pin TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_pin TEXT;
BEGIN
  SELECT value INTO stored_pin FROM app_config WHERE key = 'admin_pin';
  RETURN stored_pin IS NOT NULL AND stored_pin = p_pin;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5) 쓰기 함수들 (PIN 검증 후에만 동작)
-- ----------------------------------------------------------------------------

-- 5-1) 도서관 추가
CREATE OR REPLACE FUNCTION admin_add_library(
  p_pin TEXT,
  p_name TEXT,
  p_display_name TEXT,
  p_color TEXT,
  p_type TEXT,
  p_sort_order INTEGER
)
RETURNS libraries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_row libraries;
BEGIN
  IF NOT verify_admin_pin(p_pin) THEN
    RAISE EXCEPTION 'INVALID_PIN' USING ERRCODE = '28000';
  END IF;

  INSERT INTO libraries (name, display_name, color, type, sort_order)
  VALUES (p_name, p_display_name, p_color, p_type, p_sort_order)
  RETURNING * INTO new_row;

  RETURN new_row;
END;
$$;

-- 5-2) 도서관 수정 (표시명/색상)
CREATE OR REPLACE FUNCTION admin_update_library(
  p_pin TEXT,
  p_id UUID,
  p_display_name TEXT,
  p_color TEXT
)
RETURNS libraries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_row libraries;
BEGIN
  IF NOT verify_admin_pin(p_pin) THEN
    RAISE EXCEPTION 'INVALID_PIN' USING ERRCODE = '28000';
  END IF;

  UPDATE libraries
  SET display_name = p_display_name, color = p_color
  WHERE id = p_id
  RETURNING * INTO updated_row;

  RETURN updated_row;
END;
$$;

-- 5-3) 도서관 삭제
CREATE OR REPLACE FUNCTION admin_delete_library(
  p_pin TEXT,
  p_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT verify_admin_pin(p_pin) THEN
    RAISE EXCEPTION 'INVALID_PIN' USING ERRCODE = '28000';
  END IF;

  DELETE FROM libraries WHERE id = p_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6) 권한 정리
--    - anon/authenticated 는 쓰기 함수와 PIN 검증 함수만 실행 가능.
--    - app_config 테이블에는 직접 접근 불가(함수 내부에서만 사용).
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION verify_admin_pin(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION verify_admin_pin(TEXT) TO anon, authenticated;

GRANT EXECUTE ON FUNCTION admin_add_library(TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_update_library(TEXT, UUID, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_delete_library(TEXT, UUID) TO anon, authenticated;

-- ============================================================================
-- 관리자 PIN 바꾸기 (설치 후 꼭 한 번 실행, 숫자 12자리까지)
--   UPDATE app_config SET value = '새PIN' WHERE key = 'admin_pin';
-- ============================================================================
