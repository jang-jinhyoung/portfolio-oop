/*
 * state.js — 화면 상태를 담는 객체들
 *   CourseFilter : 어떤 조건으로 과목을 보여 줄지 (원본은 건드리지 않음)
 *   Collapsible  : 섹션 하나의 펼침/접힘 상태 (섹션마다 따로 하나씩)
 */
(function () {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { ValidationError, Course } = isNode ? require('./model.js') : window.Portfolio;

  /** '' (또는 null/undefined) = 조건 없음. 아니면 allowed 중 하나여야 한다. */
  function normalizeChoice(value, allowed, label) {
    if (value === '' || value === null || value === undefined) return '';
    if (!allowed.includes(value)) {
      throw new ValidationError(`${label} 조건이 올바르지 않습니다: ${String(value)}`, label);
    }
    return value;
  }

  class CourseFilter {
    #status = '';
    #category = '';
    #query = '';

    get status() { return this.#status; }
    get category() { return this.#category; }
    get query() { return this.#query; }

    /** 조건이 하나라도 걸려 있는가 */
    get isActive() { return this.#status !== '' || this.#category !== '' || this.#query !== ''; }

    /**
     * 조건을 한꺼번에 바꾼다. 하나라도 잘못되면 아무것도 바꾸지 않는다(실패 원자성).
     * 넘기지 않은 항목은 현재 값을 유지한다.
     */
    update({ status = this.#status, category = this.#category, query = this.#query } = {}) {
      const nextStatus = normalizeChoice(status, Course.STATUSES, '상태');
      const nextCategory = normalizeChoice(category, Course.CATEGORIES, '구분');
      const nextQuery = String(query ?? '').trim();
      // 여기까지 오면 모두 유효 → 이제 한 번에 반영
      this.#status = nextStatus;
      this.#category = nextCategory;
      this.#query = nextQuery;
      return this;
    }

    reset() {
      this.#status = '';
      this.#category = '';
      this.#query = '';
      return this;
    }

    /** 조건에 맞는 과목만 담은 새 배열. 받은 배열은 바꾸지 않는다. */
    apply(courses) {
      return courses.filter((c) =>
        (this.#status === '' || c.status === this.#status) &&
        (this.#category === '' || c.category === this.#category) &&
        c.matches(this.#query));
    }
  }

  class Collapsible {
    #expanded;

    constructor(expanded = true) {
      if (typeof expanded !== 'boolean') throw new TypeError('expanded 는 true/false 여야 합니다');
      this.#expanded = expanded;
    }

    get expanded() { return this.#expanded; }

    /** 상태를 뒤집고 바뀐 뒤의 값을 돌려준다. */
    toggle() {
      this.#expanded = !this.#expanded;
      return this.#expanded;
    }
  }

  const exported = { CourseFilter, Collapsible };
  if (isNode) module.exports = exported;
  else window.Portfolio = Object.assign(window.Portfolio || {}, exported);
})();
