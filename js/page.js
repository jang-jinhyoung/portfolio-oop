/*
 * page.js — PortfolioPage: 요청을 받아 다른 객체에게 일을 나눠 주는 조율자
 *
 * 주요 기능 "수강 상태 필터 적용" 의 메시지 흐름:
 *   main.js(이벤트) → page.updateFilter(조건)
 *                       1) filter.update(조건)          조건이 올바른지 검사하고 반영 (실패 시 상태 유지)
 *                       2) catalog.items()              원본 목록 스냅숏
 *                       3) filter.apply(스냅숏)         조건에 맞는 새 배열
 *                       4) courseView.render(새 배열)   화면 교체 (없으면 안내 문구)
 *
 * Page 는 DOM 을 직접 만지지 않고, 필요한 객체를 생성자로 받는다(생성자 주입).
 * 그래서 실제 화면 객체 대신 기록용 가짜 객체를 넣어 협력 순서를 테스트할 수 있다.
 */
(function () {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { ValidationError } = isNode ? require('./model.js') : window.Portfolio;

  class PortfolioPage {
    #courses;
    #projects;
    #filter;
    #courseView;
    #projectView;
    #panels;
    #panelView;
    #shownCourseCount = 0;

    /**
     * @param courses,projects  Catalog
     * @param filter            CourseFilter
     * @param courseView,projectView  render(items) 를 가진 객체
     * @param panels            { id: Collapsible }
     * @param panelView         update(id, expanded) 를 가진 객체
     */
    constructor({ courses, projects, filter, courseView, projectView, panels, panelView }) {
      this.#courses = courses;
      this.#projects = projects;
      this.#filter = filter;
      this.#courseView = courseView;
      this.#projectView = projectView;
      this.#panels = panels;
      this.#panelView = panelView;
    }

    get shownCourseCount() { return this.#shownCourseCount; }

    /** 처음 화면을 그린다. */
    start() {
      this.#renderCourses();
      this.#projectView.render(this.#projects.items());
      Object.keys(this.#panels).forEach((id) => this.#panelView.update(id, this.#panels[id].expanded));
    }

    /**
     * 필터 조건 변경 요청.
     * 잘못된 조건이면 { ok:false } 를 돌려주고, 필터 상태와 화면은 이전 그대로 둔다.
     */
    updateFilter(conditions) {
      try {
        this.#filter.update(conditions);
      } catch (e) {
        if (e instanceof ValidationError) return { ok: false, error: e.message };
        throw e;
      }
      this.#renderCourses();
      return { ok: true, shown: this.#shownCourseCount };
    }

    /** 조건을 모두 해제하고 원래 목록을 다시 보여 준다. */
    resetFilter() {
      this.#filter.reset();
      this.#renderCourses();
      return { ok: true, shown: this.#shownCourseCount };
    }

    /** 해당 섹션만 접거나 편다. 다른 섹션의 상태는 건드리지 않는다. */
    togglePanel(id) {
      if (!Object.hasOwn(this.#panels, id)) throw new ValidationError(`알 수 없는 섹션: ${id}`, 'id');
      const expanded = this.#panels[id].toggle();
      this.#panelView.update(id, expanded);
      return expanded;
    }

    #renderCourses() {
      const shown = this.#filter.apply(this.#courses.items());
      this.#shownCourseCount = shown.length;
      this.#courseView.render(shown);
    }
  }

  const exported = { PortfolioPage };
  if (isNode) module.exports = exported;
  else window.Portfolio = Object.assign(window.Portfolio || {}, exported);
})();
