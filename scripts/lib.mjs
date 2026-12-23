import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA = path.join(ROOT, 'data');

/** 한국 시간 기준 YYYY-MM-DD */
export function kstDate(d = new Date(), offsetDays = 0) {
  const t = new Date(d.getTime() + 9 * 3600e3 + offsetDays * 86400e3);
  return t.toISOString().slice(0, 10);
}
export function kstIso(d = new Date()) {
  return new Date(d.getTime() + 9 * 3600e3).toISOString().replace('Z', '+09:00');
}

export function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
export function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 1) + '\n');
}

export function sha1(s) { return crypto.createHash('sha1').update(s).digest('hex'); }

export function stripTags(s = '') {
  return String(s).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
}

const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();

/** 브랜드 관련 글만 통과. needCategory=true 인 브랜드는 가구 관련 단어가 함께 나와야 함 */
export function matchesBrand(brand, text, categoryWords = []) {
  const t = norm(text);
  if (!brand.mustInclude.some((k) => t.includes(norm(k)))) return false;
  if ((brand.exclude || []).some((k) => t.includes(norm(k)))) return false;
  if (brand.needCategory && categoryWords.length && !categoryWords.some((k) => t.includes(norm(k)))) return false;
  return true;
}

/* ---------- 이슈·프로모션·상품 단어 (키워드 매칭 추정치) ---------- */
const ISSUE = ['리콜', '라돈', '유해물질', '발암물질', '폼알데하이드', '포름알데히드', '소송', '공정위', '과장광고', '허위광고', '부당광고', '표시광고법', '소비자원', '피해구제', '사기당', '사기 피해', '미배송', '연락두절', '연락 두절', '갑질', '영업정지', '판매중지'];
const MARKETING = ['신제품', '출시', '협업', '콜라보', '팝업', '모델', '캠페인', '앰버서더', '인플루언서', '체험단', '서포터즈', '입점', '박람회', '라이브', '기획전', '한정판', '리뉴얼', '이벤트', '쇼룸', '공동구매', '공구', '오늘의집', '집꾸미기'];
const PROMO = ['할인', '특가', '쿠폰', '1+1', '무료배송', '무료설치', '증정', '이벤트', '타임세일', '최저가', '적립', '선착순', '세일', '%', '원 할인', '사은품', '카드할인', '무이자', '풀패키지', '무료 업그레이드', '첫구매'];
const PRODUCTS = ['데이베드', '소파베드', '패밀리침대', '패밀리베드', '저상형침대', '수납침대', '침대프레임', '침대 프레임', '매트리스', '토퍼', '방수커버', '리클라이너', '소파', '식탁', '의자', '책상', '책장', '옷장', '서랍장', '화장대', '협탁', '거실장', '헤드보드'];

const hits = (text, list) => list.filter((k) => String(text).toLowerCase().includes(k.toLowerCase()));

/* 반응 분류 기준 (위에서부터 먼저 해당하는 것으로 정함)
   1. 홍보: 구매 링크(naver.me)·상세페이지 안내·수수료 고지가 있는 글 → 긍정/부정에서 제외
   2. 부정: 구매를 말리거나("사지 마세요") 직접 불만을 말한 문장. 소음·냄새·반품 같은 단어만으로는 부정이 아님
   3. 긍정: 직접 만족·추천을 말한 문장. 제목의 "추천" 단어만으로는 긍정이 아님
   4. 일반: 나머지(정보·비교·질문 등) */
const AD = /naver\.me|쇼핑\s?커넥트|파트너스|수수료|제공받|(상세|판매|상품)\s?페이지/;
const NEG_RE = [
  /(사지|구매하지|구입하지|이용하지)\s?(마(?!음)|말)/,
  /비추(천|합|해요|드려|드립|입니다|임)/,
  /최악(?!의 (경우|상황))/,
  /불친절(?!하지 않)/,
  /실망(했|스러|입니다|이에요|이네|임)/,
  /괜히\s?(샀|구매했)/,
  /(산|구매한|주문한|계약한)\s?(게|걸|거|것)?(을|를)?\s?(너무|진짜|정말|완전)?\s?후회(?!\s?(없|안|하지|는 없))/,
  /(다시는|다신)\s?(안|이용 안|구매 안|못 사)\s?(사|살|구매|이용|시키|할)/,
  /사기\s?당/,
  /환불\s?(거부|거절|안\s?(해|돼|되))/,
  /연락\s?두절|연락이?\s?안\s?(돼|되|옴|와)|전화(도|를)?\s?안\s?받/,
];
// 부정 문장처럼 보이지만 관심을 끄는 제목·문구인 경우
const NEG_SKIP = /이런\s?(분|사람|집).{0,14}(사지|구매하지)|(안|못)\s?(사|하)면.{0,14}후회|(없으면|모르면|놓치면).{0,14}후회/;
const POS_RE = [
  /(?<!불)만족(해요|합니다|스러웠|스럽네|스러워|스럽습|했어요|했습니다|하고 있|중)/,
  /강추/,
  /잘\s?샀/,
  /추천(해요|합니다|드려요|드립니다)/,
  /(정말|진짜|너무|넘|엄청|다들)\s?.{0,6}친절/,
  /마음에\s?(들어요|들었|들더|듭니다)/,
];
export function sentiment(text) {
  const t = String(text);
  if (AD.test(t)) return 'ad';
  if (!NEG_SKIP.test(t) && NEG_RE.some((r) => r.test(t))) return 'negative';
  if (POS_RE.some((r) => r.test(t))) return 'positive';
  return 'neutral';
}
export const issueHits = (t) => (AD.test(String(t)) ? [] : hits(t, ISSUE)); // 홍보 글은 이슈로 보지 않음
export const marketingHits = (t) => hits(t, MARKETING);
export const promoHits = (t) => hits(t, PROMO).filter((k) => k !== '%' || /\d+\s*%/.test(t));
export const productHits = (t) => hits(t, PRODUCTS);

/** 후킹 문구: 카피 중 첫 문장 또는 느낌표/물음표가 있는 짧은 문장 */
export function hookOf(copy = '') {
  const parts = String(copy).split(/(?<=[!?！？])|\n|\|/).map((s) => s.trim()).filter(Boolean);
  return parts.find((s) => /[!?！？]/.test(s) && s.length <= 60) || parts[0] || '';
}

export async function fetchJson(url, opts = {}, retries = 4) {
  let last;
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(20000) });
      const text = await r.text();
      if (!r.ok) { const e = new Error(`HTTP ${r.status}: ${text.slice(0, 300)}`); e.status = r.status; throw e; }
      return JSON.parse(text);
    } catch (e) {
      last = e;
      // 네이버 쇼핑인사이트는 일시적인 서버 오류를 HTTP 400 + errorCode 500 으로 돌려주므로 재시도 대상에 포함
      const transient = e.status === 429 || /"errorCode":\s*500/.test(e.message);
      if (e.status && e.status < 500 && !transient) break;
      if (i < retries) await new Promise((res) => setTimeout(res, 2000 * (i + 1)));
    }
  }
  throw last;
}
