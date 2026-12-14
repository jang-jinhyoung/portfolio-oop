/*
 * 실행: node tests/run-tests.js   (Node 18 이상, 외부 패키지 없음)
 *
 * 각 사례는 "입력/요청 → 예상 결과"를 assert 로 확인하고, 통과하면 ✔ 를 출력한다.
 * 사례 번호(N/B/E/S/X)는 README 의 확인 사례 표와 같다.
 */
'use strict';
const assert = require('node:assert/strict');
const { ValidationError, ContentItem, Course, Project } = require('../js/model.js');
const { Catalog } = require('../js/catalog.js');
const { CourseFilter, Collapsible } = require('../js/state.js');
const { ListView, CourseListView, ProjectListView, PanelView } = require('../js/views.js');
const { PortfolioPage } = require('../js/page.js');
const { DATA } = require('../js/data.js');

// ---- 브라우저 없이 View 를 시험하기 위한 아주 작은 가짜 DOM ----
class FakeNode {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.textContent = ''; this.className = ''; }
  setAttribute(k, v) { this.attrs[k] = v; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = [...c]; }
}
const fakeDoc = { createElement: (tag) => new FakeNode(tag) };
const texts = (node) => [node.textContent, ...node.children.flatMap(texts)].filter((t) => t !== '');
const find = (node, tag) => [node.tag === tag ? node : null, ...node.children.flatMap((c) => find(c, tag))].filter(Boolean);

// 협력 순서를 확인하기 위한 기록용 View (수업의 RecordingNotifier 와 같은 역할)
class RecordingView {
  constructor() { this.calls = []; }
  render(items) { this.calls.push(items); }
  update(id, expanded) { this.calls.push([id, expanded]); }
}

function buildPage() {
  const courses = new Catalog(Course);
  const projects = new Catalog(Project);
  courses.addAll(DATA.courses);
  projects.addAll(DATA.projects);
  const courseView = new RecordingView();
  const projectView = new RecordingView();
  const panelView = new RecordingView();
  const filter = new CourseFilter();
  const panels = { courses: new Collapsible(true), projects: new Collapsible(true) };
  const page = new PortfolioPage({ courses, projects, filter, courseView, projectView, panels, panelView });
  return { page, courses, projects, courseView, projectView, panelView, filter, panels };
}

const cases = [];
const test = (id, title, fn) => cases.push({ id, title, fn });

// ================= N: 정상 동작 =================
test('N1', '데이터 7과목·2과제가 모두 등록된다', () => {
  const { courses, projects } = buildPage();
  assert.equal(courses.size, 7);
  assert.equal(projects.size, 2);
});

test('N2', '상태 "수강 중" 필터 → 4과목만 표시, 상태+구분 조합(수강 중 ∧ 교양) → 1과목', () => {
  const { page, courseView } = buildPage();
  page.start();
  const r1 = page.updateFilter({ status: '수강 중' });
  assert.deepEqual(r1, { ok: true, shown: 4 });
  assert.deepEqual(courseView.calls.at(-1).map((c) => c.name),
    ['웹 프로그래밍', '알고리즘', '객체지향프로그래밍', '기초미적분학2']);
  const r2 = page.updateFilter({ category: '교양' });   // status 는 이전 값 유지
  assert.deepEqual(r2, { ok: true, shown: 1 });
  assert.equal(courseView.calls.at(-1)[0].name, '기초미적분학2');
});

test('N3', '검색어는 대소문자·앞뒤 공백을 무시한다 ("  웹 " → 웹 프로그래밍, 웹 디자인)', () => {
  const { page, courseView } = buildPage();
  page.start();
  assert.equal(page.updateFilter({ query: '  웹 ' }).shown, 2);
  assert.deepEqual(courseView.calls.at(-1).map((c) => c.name), ['웹 프로그래밍', '웹 디자인']);
  const p = new Project('Club Site', 'https://example.com', '');
  assert.equal(p.matches('club'), true);
});

test('N4', 'CourseListView 는 상태별 소제목(h3)으로 묶고, ProjectListView 는 링크를 만든다', () => {
  const { courses, projects } = buildPage();
  const cBox = new FakeNode('div');
  new CourseListView(fakeDoc, cBox, '없음').render(courses.items());
  assert.deepEqual(find(cBox, 'h3').map((h) => h.textContent), ['수강 중', '수강 완료']);
  assert.equal(find(cBox, 'li').length, 7);
  const pBox = new FakeNode('div');
  new ProjectListView(fakeDoc, pBox, '없음').render(projects.items());
  const links = find(pBox, 'a');
  assert.equal(links.length, 2);
  assert.equal(links[0].attrs.href, '../club-site/');
});

// ================= B: 경계·잘못된 요청 =================
test('B1', '필수 정보 누락(과목명 공백) → ValidationError, Catalog 크기 그대로', () => {
  const courses = new Catalog(Course);
  courses.add(new Course('알고리즘', '전공', '수강 중'));
  assert.throws(() => new Course('   ', '전공', '수강 중'), ValidationError);
  assert.throws(() => new Course('X', '기타', '수강 중'), (e) => e instanceof ValidationError && e.field === '구분');
  assert.equal(courses.size, 1);
});

test('B2', '검색 결과 없음 → 안내 문구, 초기화하면 원래 7과목이 돌아온다', () => {
  const { page, courses, courseView } = buildPage();
  page.start();
  assert.equal(page.updateFilter({ query: '존재하지않는과목' }).shown, 0);
  const box = new FakeNode('div');
  new CourseListView(fakeDoc, box, '조건에 맞는 과목이 없습니다.').render([]);
  assert.deepEqual(texts(box), ['조건에 맞는 과목이 없습니다.']);
  assert.equal(page.resetFilter().shown, 7);
  assert.deepEqual(courseView.calls.at(-1).map((c) => c.name), courses.items().map((c) => c.name));
});

test('B3', '위험한 주소(javascript:)와 빈 제목의 과제는 거부, 상대 경로·https 는 허용', () => {
  assert.throws(() => new Project('나쁨', 'javascript:alert(1)', ''), ValidationError);
  assert.throws(() => new Project('나쁨', ' JaVaScRiPt:alert(1)', ''), ValidationError);
  assert.throws(() => new Project('', '../a/', ''), ValidationError);
  assert.doesNotThrow(() => new Project('좋음', '../club-site/', ''));
  assert.doesNotThrow(() => new Project('좋음2', 'https://example.com/x', ''));
});

test('B4', '같은 과목을 두 번 추가하면 두 번째는 거부되고 첫 항목이 유지된다', () => {
  const courses = new Catalog(Course);
  courses.add(new Course('알고리즘', '전공', '수강 중'));
  assert.throws(() => courses.add(new Course('알고리즘', '전공', '수강 완료')), (e) => e.field === 'key');
  assert.equal(courses.size, 1);
  assert.equal(courses.items()[0].status, '수강 중');
});

test('B5', 'addAll: 잘못된 줄은 이유와 함께 거부되고 나머지는 정상 등록된다', () => {
  const courses = new Catalog(Course);
  const result = courses.addAll([
    { name: '자료구조', category: '전공', status: '수강 완료' },
    { name: '', category: '전공', status: '수강 중' },
    null,
    { name: '웹 디자인', category: '교양', status: '수강 완료' },
  ]);
  assert.equal(result.added, 2);
  assert.deepEqual(result.rejected.map((r) => r.index), [1, 2]);
  assert.equal(courses.size, 2);
});

test('B6', 'Catalog 는 다른 타입 항목을 거부한다 (Course 용 Catalog 에 Project)', () => {
  const courses = new Catalog(Course);
  assert.throws(() => courses.add(new Project('p', '../a/', '')), (e) => e.field === 'type');
  assert.throws(() => new Catalog(Object), TypeError);
  assert.throws(() => new ContentItem(), TypeError);
});

// ================= E: 잘못된 변경 요청 (기존 유효 상태 유지) =================
test('E1', '잘못된 필터 값 → { ok:false }, 필터 상태와 화면(render 호출 수)이 그대로', () => {
  const { page, courseView, filter } = buildPage();
  page.start();
  page.updateFilter({ status: '수강 중', query: '웹' });
  const callsBefore = courseView.calls.length;
  const result = page.updateFilter({ status: '수강 완료', category: '없는구분', query: '자료' });
  assert.equal(result.ok, false);
  assert.equal(courseView.calls.length, callsBefore);        // 다시 그리지 않음
  assert.equal(filter.status, '수강 중');                     // 일부(status)만 바뀌지 않음 → 실패 원자성
  assert.equal(filter.query, '웹');
});

test('E2', '알 수 없는 섹션 id 로 접기 요청 → ValidationError, 기존 섹션 상태 그대로', () => {
  const { page, panels } = buildPage();
  assert.throws(() => page.togglePanel('nope'), ValidationError);
  assert.equal(panels.courses.expanded, true);
  assert.equal(panels.projects.expanded, true);
});

// ================= S: 상태 유지 =================
test('S1', '필터를 적용·해제해도 Catalog 원본은 그대로이고, 반환된 배열을 바꿔도 영향 없다', () => {
  const { page, courses } = buildPage();
  page.start();
  const before = courses.items().map((c) => c.name);
  page.updateFilter({ status: '수강 완료', query: '미적분' });
  assert.deepEqual(courses.items().map((c) => c.name), before);
  const snapshot = courses.items();
  snapshot.length = 0;                                        // 호출자가 배열을 망가뜨려도
  snapshot.push('엉뚱한 값');
  assert.deepEqual(courses.items().map((c) => c.name), before);
  assert.equal(courses.size, 7);
});

test('S2', '한 섹션을 접어도 다른 섹션의 상태는 유지된다 (섹션마다 별도 Collapsible)', () => {
  const { page, panels, panelView } = buildPage();
  page.start();
  assert.equal(page.togglePanel('courses'), false);
  assert.equal(panels.courses.expanded, false);
  assert.equal(panels.projects.expanded, true);
  assert.deepEqual(panelView.calls.at(-1), ['courses', false]);
  assert.equal(page.togglePanel('courses'), true);            // 다시 펴면 원래대로
});

test('S3', '항목은 만들어진 뒤 밖에서 바꿀 수 없다 (setter 없음, 필드는 #private)', () => {
  const c = new Course('알고리즘', '전공', '수강 중');
  assert.throws(() => { c.status = '수강 완료'; }, TypeError);   // 'use strict' 에서 getter-only 대입은 오류
  assert.equal(c.status, '수강 중');
  assert.deepEqual(Object.keys(c), []);                       // 바깥에서 보이는 필드 없음
});

test('S4', '필터를 한 섹션(과목)에 걸어도 과제 목록 View 는 다시 그려지지 않는다', () => {
  const { page, projectView } = buildPage();
  page.start();
  const n = projectView.calls.length;
  page.updateFilter({ status: '수강 중' });
  assert.equal(projectView.calls.length, n);
});

test('S5', 'View 는 태그가 들어 있는 데이터를 글자 그대로 표시한다 (textContent 사용)', () => {
  const box = new FakeNode('div');
  new ProjectListView(fakeDoc, box, '없음').render([new Project('<b>굵게</b>', '../a/', '<img src=x>')]);
  assert.deepEqual(texts(box), ['<b>굵게</b>', '<img src=x>']);
});

// ================= X: 확장·변경 =================
test('X1', '새 과목 한 건 추가(data 한 줄) → 기존 7과목과 함께 표시, 필터도 그대로 동작', () => {
  const courses = new Catalog(Course);
  courses.addAll([...DATA.courses, { name: '운영체제', category: '전공', status: '수강 중' }]);
  assert.equal(courses.size, 8);
  const f = new CourseFilter().update({ status: '수강 중', category: '전공' });
  assert.deepEqual(f.apply(courses.items()).map((c) => c.name),
    ['웹 프로그래밍', '알고리즘', '객체지향프로그래밍', '운영체제']);
});

test('X2', '새 종류(수상 Award) 추가 — Catalog/Page/ListView 코드는 수정하지 않는다', () => {
  class Award extends ContentItem {
    constructor(name, year) { super(); this.name = name; this.year = year; }
    get key() { return `${this.name}${this.year}`; }
    searchText() { return `${this.name} ${this.year}`; }
    static from(r) { return new Award(r.name, r.year); }
  }
  class AwardListView extends ListView {
    get listClass() { return 'award-list'; }
    createItem(a) { const li = fakeDoc.createElement('li'); li.textContent = `${a.year} ${a.name}`; return li; }
  }
  const awards = new Catalog(Award);
  assert.equal(awards.addAll([{ name: '우수상', year: 2026 }]).added, 1);
  const box = new FakeNode('div');
  new AwardListView(fakeDoc, box, '없음').render(awards.items());
  assert.deepEqual(texts(box), ['2026 우수상']);
  assert.equal(awards.items()[0].matches('우수'), true);       // 검색 규칙은 ContentItem 에서 상속
});

test('X3', 'PanelView 는 본문 hidden 과 aria-expanded 를 함께 갱신한다', () => {
  const button = new FakeNode('button');
  const body = new FakeNode('div');
  const view = new PanelView({ courses: { button, body } });
  view.update('courses', false);
  assert.equal(body.hidden, true);
  assert.equal(button.attrs['aria-expanded'], 'false');
  view.update('courses', true);
  assert.equal(body.hidden, false);
  assert.equal(button.attrs['aria-expanded'], 'true');
});

// ---- 실행 ----
let failed = 0;
for (const { id, title, fn } of cases) {
  try {
    fn();
    console.log(`✔ ${id}  ${title}`);
  } catch (e) {
    failed += 1;
    console.log(`✘ ${id}  ${title}\n    ${e.message.split('\n').join('\n    ')}`);
  }
}
console.log(`\n${cases.length - failed}/${cases.length} 통과`);
process.exit(failed === 0 ? 0 : 1);
