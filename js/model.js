/*
 * model.js — 포트폴리오 콘텐츠 항목(도메인 객체)
 *
 * ContentItem (추상)  ─┬─ Course   (수강 과목)
 *                      └─ Project  (수업 과제)
 *
 * 각 항목은 자신의 규칙(빈 값 금지, 허용된 값만, 안전한 URL)을 생성자에서 직접 지킨다.
 * 필드는 #private 이고 setter 가 없으므로, 한 번 만들어진 항목은 밖에서 깨뜨릴 수 없다.
 */
(function () {
  'use strict';

  /** 규칙을 어긴 입력에 대해 던지는 오류. field 는 어떤 값이 문제인지 알려 준다. */
  class ValidationError extends Error {
    constructor(message, field) {
      super(message);
      this.name = 'ValidationError';
      this.field = field;
    }
  }

  function requireText(value, label) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new ValidationError(`${label}은(는) 비어 있을 수 없습니다`, label);
    }
    return value.trim();
  }

  function requireOneOf(value, allowed, label) {
    if (!allowed.includes(value)) {
      throw new ValidationError(
        `${label}은(는) ${allowed.join(', ')} 중 하나여야 합니다 (받은 값: ${String(value)})`, label);
    }
    return value;
  }

  /** http(s) 이거나 스킴이 없는 상대 경로만 허용한다. (javascript: 같은 스킴 차단) */
  function isSafeUrl(url) {
    const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(url);
    return scheme === null || ['http', 'https'].includes(scheme[1].toLowerCase());
  }

  function requireRecord(record) {
    if (record === null || typeof record !== 'object') {
      throw new ValidationError('항목 데이터가 객체가 아닙니다', 'record');
    }
    return record;
  }

  /** 모든 콘텐츠 항목의 공통 부분: 식별 키(key)와 검색(matches). */
  class ContentItem {
    constructor() {
      if (new.target === ContentItem) {
        throw new TypeError('ContentItem 은 직접 만들 수 없고 하위 클래스로만 만들 수 있습니다');
      }
    }

    /** 같은 항목인지 가리는 값. Catalog 가 중복 검사에 쓴다. */
    get key() { throw new Error('하위 클래스에서 구현해야 합니다'); }

    /** 검색 대상이 되는 문자열. */
    searchText() { throw new Error('하위 클래스에서 구현해야 합니다'); }

    /** 검색어가 비어 있으면 모두 통과, 아니면 대소문자 무시 부분 일치. (공통 규칙은 한 곳에만 둔다) */
    matches(query) {
      const q = String(query ?? '').trim().toLowerCase();
      return q === '' || this.searchText().toLowerCase().includes(q);
    }
  }

  class Course extends ContentItem {
    static CATEGORIES = Object.freeze(['전공', '교양']);
    static STATUSES = Object.freeze(['수강 중', '수강 완료']);

    #name;
    #category;
    #status;

    constructor(name, category, status) {
      super();
      this.#name = requireText(name, '과목명');
      this.#category = requireOneOf(category, Course.CATEGORIES, '구분');
      this.#status = requireOneOf(status, Course.STATUSES, '상태');
    }

    static from(record) {
      const r = requireRecord(record);
      return new Course(r.name, r.category, r.status);
    }

    get name() { return this.#name; }
    get category() { return this.#category; }
    get status() { return this.#status; }
    get key() { return this.#name; }
    searchText() { return `${this.#name} ${this.#category} ${this.#status}`; }
  }

  class Project extends ContentItem {
    #title;
    #url;
    #description;

    constructor(title, url, description) {
      super();
      this.#title = requireText(title, '제목');
      const u = requireText(url, '주소');
      if (!isSafeUrl(u)) {
        throw new ValidationError(`주소는 http(s) 또는 상대 경로만 허용됩니다 (받은 값: ${u})`, '주소');
      }
      this.#url = u;
      // 설명은 선택 항목: 없으면 빈 문자열
      this.#description = typeof description === 'string' ? description.trim() : '';
    }

    static from(record) {
      const r = requireRecord(record);
      return new Project(r.title, r.url, r.description);
    }

    get title() { return this.#title; }
    get url() { return this.#url; }
    get description() { return this.#description; }
    get key() { return this.#title; }
    searchText() { return `${this.#title} ${this.#description}`; }
  }

  const exported = { ValidationError, ContentItem, Course, Project };
  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
  else window.Portfolio = Object.assign(window.Portfolio || {}, exported);
})();
