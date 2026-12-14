/*
 * main.js — 조립 지점(composition root)
 * 객체를 만들고 서로 연결한 뒤, 브라우저 이벤트를 Page 의 메서드 호출로 바꿔 주는 일만 한다.
 * 규칙·상태·화면 그리기는 모두 다른 객체의 몫이다.
 */
(function () {
  'use strict';
  const {
    Course, Project, Catalog, CourseFilter, Collapsible,
    CourseListView, ProjectListView, PanelView, PortfolioPage, DATA,
  } = window.Portfolio;
  const $ = (id) => document.getElementById(id);

  // 1) 데이터 → 항목 객체. 규칙을 어긴 항목은 거부하고 이유를 콘솔에 남긴다.
  const courses = new Catalog(Course);
  const projects = new Catalog(Project);
  [['과목', courses, DATA.courses], ['과제', projects, DATA.projects]].forEach(([label, catalog, records]) => {
    catalog.addAll(records).rejected.forEach((r) =>
      console.warn(`[포트폴리오] ${label} ${r.index + 1}번째 항목을 거부했습니다: ${r.reason}`, r.record));
  });

  // 2) 화면 요소 연결
  const statusSelect = $('course-status');
  const categorySelect = $('course-category');
  const queryInput = $('course-query');
  const countLabel = $('course-count');
  Course.STATUSES.forEach((s) => statusSelect.append(new Option(s, s)));
  Course.CATEGORIES.forEach((c) => categorySelect.append(new Option(c, c)));

  const panelEls = {
    courses: { button: $('courses-toggle'), body: $('courses-body') },
    projects: { button: $('projects-toggle'), body: $('projects-body') },
  };

  // 3) 객체 조립 (생성자 주입)
  const page = new PortfolioPage({
    courses,
    projects,
    filter: new CourseFilter(),
    courseView: new CourseListView(document, $('course-results'), '조건에 맞는 과목이 없습니다.'),
    projectView: new ProjectListView(document, $('project-results'), '등록된 수업 과제가 없습니다.'),
    panels: { courses: new Collapsible(true), projects: new Collapsible(true) },
    panelView: new PanelView(panelEls),
  });

  function showCount() {
    countLabel.textContent = `${page.shownCourseCount}개 과목 표시 중`;
  }

  // 4) 이벤트 → Page 메서드
  function onFilterChange() {
    page.updateFilter({
      status: statusSelect.value,
      category: categorySelect.value,
      query: queryInput.value,
    });
    showCount();
  }
  statusSelect.addEventListener('change', onFilterChange);
  categorySelect.addEventListener('change', onFilterChange);
  queryInput.addEventListener('input', onFilterChange);
  $('course-reset').addEventListener('click', () => {
    statusSelect.value = '';
    categorySelect.value = '';
    queryInput.value = '';
    page.resetFilter();
    showCount();
  });
  Object.keys(panelEls).forEach((id) =>
    panelEls[id].button.addEventListener('click', () => page.togglePanel(id)));

  page.start();
  showCount();

  // 5) GitHub Pages 주소(<아이디>.github.io)에서 열렸을 때만 GitHub 링크를 채운다.
  const m = /^([^.]+)\.github\.io$/.exec(location.hostname);
  if (m) {
    const link = $('github-link');
    link.textContent = `github.com/${m[1]}`;
    link.href = `https://github.com/${m[1]}`;
    $('github-contact').hidden = false;
  }
})();
