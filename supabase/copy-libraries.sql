-- ============================================================================
-- 기존 Supabase 프로젝트의 도서관 목록을 새 프로젝트로 옮길 때 쓰는 쿼리
-- ----------------------------------------------------------------------------
-- 1. "기존" 프로젝트의 SQL Editor에서 아래 SELECT를 실행합니다.
-- 2. 결과로 나온 INSERT 문(한 칸)을 복사합니다.
-- 3. "새" 프로젝트에서 setup.sql을 먼저 실행한 뒤, 복사한 INSERT 문을 실행합니다.
--    (같은 이름의 도서관은 기존에 고친 표시명·색상·순서로 덮어씁니다)
-- ============================================================================
SELECT
  'INSERT INTO libraries (name, display_name, color, type, sort_order) VALUES '
  || string_agg(
       format('(%L, %L, %L, %L, %s)', name, display_name, color, type, sort_order),
       ', ' ORDER BY sort_order, created_at
     )
  || ' ON CONFLICT (name) DO UPDATE SET display_name = EXCLUDED.display_name, color = EXCLUDED.color, type = EXCLUDED.type, sort_order = EXCLUDED.sort_order;'
  AS copy_this
FROM libraries;
