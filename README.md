# 자양한강도서관 상호대차 간지출력

상호대차 엑셀 파일을 올리면, 책에 끼우는 간지(카드)를 A4 한 장에 12장씩 만들어 인쇄해 주는 웹사이트입니다.

- 엑셀 파일은 담당자 PC의 브라우저 안에서만 읽습니다. 서버에 올라가거나 저장되지 않습니다.
- 요청도서관마다 카드 색이 다르고, 도서관 이름·색은 관리자 화면에서 바꿀 수 있습니다.

---

## 1. 사용 방법 (담당자용)

1. 사이트에 접속합니다.
2. 상호대차 엑셀 파일(.xlsx, .xls)을 끌어다 놓거나 클릭해서 올립니다.
3. 카드가 자동으로 정렬되어 나옵니다.
   - 예약전환 건 → 신착 자료실 → 나머지 자료실(가나다순) → 같은 자료실 안에서는 청구기호 순
4. 필요하면 카드를 끌어서 순서를 바꾸거나, 카드에 마우스를 올려 ✕로 뺄 수 있습니다.
   - 실수로 뺐다면 아래에 뜨는 "실행 취소"를 누르세요.
   - "정렬 초기화"를 누르면 처음 순서로 돌아갑니다.
5. "인쇄하기"를 누릅니다. 용지는 A4로 두면 됩니다. (여백·색 인쇄는 사이트가 자동으로 맞춥니다. 크롬 사용을 권장합니다)

### 도서관 이름·색 바꾸기 (관리자 화면)

1. 사이트에서 **Shift 키를 3초 안에 5번** 누릅니다.
2. 관리자 PIN을 입력합니다.
3. 도서관을 추가·수정·삭제합니다. 바꾼 내용은 바로 반영됩니다.
   - "원본명"은 엑셀의 요청도서관 칸에 적힌 이름과 같아야 합니다.

---

## 2. 사이트 구성

| 서비스 | 하는 일 | 요금제 |
| --- | --- | --- |
| GitHub | 프로그램 코드 보관 | 무료 |
| Vercel | 사이트를 인터넷에 띄움. GitHub 코드가 바뀌면 자동으로 다시 올림 | Hobby(무료) |
| Supabase | 도서관 이름·색 목록과 관리자 PIN 보관 | Free(무료) |

Supabase에 연결되지 않아도 사이트는 열립니다. 이때는 `src/data/library-config.json`의 기본 도서관 이름·색으로 카드가 나오고, 관리자 화면만 쓸 수 없습니다.

---

## 3. 처음 설치하기 (새 계정으로 옮길 때)

순서대로 한 번만 하면 됩니다.

### 3-1. Supabase (도서관 목록 저장소)

1. [supabase.com](https://supabase.com)에서 New project를 만듭니다. (Region: Northeast Asia (Seoul))
2. 왼쪽 메뉴 **SQL Editor**를 열고 `supabase/setup.sql` 내용을 전부 붙여넣고 **Run**을 누릅니다.
   - 광진구 도서관 15곳 기본 목록, 관리자 PIN(처음 값 1234), 보안 설정이 한 번에 만들어집니다.
   - 여러 번 실행해도 괜찮습니다.
3. 관리자 PIN을 바로 바꿉니다. SQL Editor에서:
   ```sql
   UPDATE app_config SET value = '새PIN' WHERE key = 'admin_pin';
   ```
   (숫자 12자리까지)
4. 예전 Supabase 프로젝트에서 고쳐 둔 도서관 목록을 옮기려면 `supabase/copy-libraries.sql`의 안내를 따르세요.
5. **Project Settings > API**에서 `Project URL`과 `anon public` 키를 복사해 둡니다.

### 3-2. Vercel (사이트 올리기)

1. [vercel.com](https://vercel.com)에 GitHub 계정으로 로그인합니다.
2. **Add New… > Project**에서 이 저장소를 **Import**합니다. (빌드 설정은 `vercel.json`에 있어 자동으로 잡힙니다)
3. **Environment Variables**에 두 개를 넣습니다.

   | 이름 | 값 |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Supabase의 Project URL |
   | `VITE_SUPABASE_ANON_KEY` | Supabase의 anon public 키 |

   > `service_role` 키는 절대 넣지 마세요. 브라우저에 공개되는 값입니다.
4. **Deploy**를 누르면 1~2분 뒤 사이트 주소가 나옵니다.
5. 환경변수를 나중에 바꿨다면 **Deployments > 맨 위 배포 > Redeploy**를 눌러야 반영됩니다.

### 3-3. 확인

- 실제 상호대차 엑셀로 카드가 잘 나오는지
- Shift 5번 → 새 PIN으로 관리자 화면이 열리는지, 색을 바꾸면 카드에 반영되는지

---

## 4. 평소 관리

- **한 달에 한 번**: 사이트가 열리고 인쇄가 되는지, 공용 메일에 Vercel·Supabase 경고 메일이 왔는지 확인합니다.
- **Vercel 무료 요금제는 월 사용량 한도가 있습니다.** 한도를 넘으면 계정의 사이트 전체가 멈춥니다. 이 계정에는 다른 사이트를 함께 올리지 않는 것을 권장합니다.
- **Supabase 무료 프로젝트는 일주일 넘게 안 쓰면 일시정지됩니다.** 긴 휴관 뒤 도서관 색이 기본값으로 나오면 Supabase에 로그인해 프로젝트의 **Restore**를 누르세요.

## 5. 문제가 생겼을 때

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| `402 Payment required` / `DEPLOYMENT_DISABLED` | Vercel 무료 사용량 초과 | Vercel 대시보드 > Usage 확인. 다음 달 초기화를 기다리거나 사용량 큰 프로젝트 정리 |
| `404 DEPLOYMENT_NOT_FOUND` | Vercel 프로젝트 삭제됨 | 3-2를 다시 진행 |
| 사이트는 열리는데 도서관 색이 기본값, 관리자 로그인이 안 됨 | Supabase 일시정지 또는 환경변수 누락 | Supabase Restore, Vercel 환경변수 확인 후 Redeploy |
| "PIN 인증이 만료되었습니다" | PIN이 다른 곳에서 바뀜 | 관리자 화면을 나갔다가 새 PIN으로 다시 로그인 |
| "데이터를 찾을 수 없습니다" | 엑셀 양식(머리글)이 바뀜 | 아래 개발자 안내의 `excel-parser.ts`에서 머리글 이름 추가 |
| 인쇄에 색 띠가 안 나옴 | 브라우저가 배경색 인쇄를 막음 | 크롬으로 열거나, 인쇄 창 > 설정 더보기 > 배경 그래픽 켜기 |

---

## 6. 개발자 안내

### 실행

Node.js 22 이상이 필요합니다.

```bash
pnpm install
cp .env.example .env.local   # 값 채우기 (없어도 기본값으로 실행됨)
pnpm dev                     # http://localhost:5173
pnpm check                   # 타입 검사 + 테스트 + 빌드 (고친 뒤 꼭 실행)
```

`main` 브랜치에 올리면 Vercel이 자동으로 다시 배포합니다.

### 자주 고치는 곳

| 바꾸고 싶은 것 | 파일 |
| --- | --- |
| 엑셀 머리글 이름(새 양식 대응) | `src/lib/excel-parser.ts`의 `findColumn(...)` 후보 목록 |
| 정렬 규칙, 신착 자료실 키워드 | `src/lib/call-number-sort.ts`의 `NEW_ARRIVAL_KEYWORDS` |
| A4 한 장의 카드 수(3×4) | `src/lib/layout.ts` |
| 카드 모양·글자 크기 | `src/components/LoanCard.tsx` |
| Supabase 연결이 안 될 때 쓰는 기본 이름·색 | `src/data/library-config.json` |
| DB 구조·보안 | `supabase/setup.sql` |

### 구조

```
src/
  App.tsx                 화면 배치, 드래그, 인쇄
  hooks/
    useLoanRecords.ts     카드 목록 상태(엑셀 읽기·삭제·실행 취소·순서 변경)
    useAdminMode.ts       Shift 5번 → PIN 확인 → 관리자 모드
  lib/
    excel-parser.ts       엑셀 → 카드 데이터 (xlsx는 업로드할 때만 불러옴)
    call-number-sort.ts   정렬 규칙
    library-utils.ts      도서관 표시명·색 결정 (Supabase → 기본값 순)
    library-api.ts        Supabase 읽기·쓰기(관리자 함수 호출)
    supabase.ts           Supabase 연결 (환경변수 없으면 null)
  components/             화면 조각
  data/library-config.json 비상용 기본값
supabase/
  setup.sql               설치 스크립트(테이블·기본 데이터·보안·PIN)
  copy-libraries.sql      옛 프로젝트 → 새 프로젝트 도서관 목록 옮기기
```

### 보안

- `libraries` 테이블은 읽기만 공개되고, 쓰기는 PIN을 DB 안에서 검사하는 `admin_*` 함수로만 됩니다.
- PIN은 `app_config` 테이블에만 있고 브라우저에서 읽을 수 없습니다.

### 기술 스택

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · SheetJS(xlsx) · @dnd-kit · Supabase · Vitest
