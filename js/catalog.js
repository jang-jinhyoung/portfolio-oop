/*
 * catalog.js — 같은 종류의 항목 묶음을 관리하는 Catalog
 *
 * 책임: 어떤 항목이 들어올 수 있는가(타입·중복 규칙)와 원본 목록 보관.
 * 보여 주는 일(View)이나 걸러내는 일(CourseFilter)은 하지 않는다.
 */
(function () {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { ValidationError, ContentItem } = isNode ? require('./model.js') : window.Portfolio;

  class Catalog {
    #itemType;
    #items = new Map(); // key → item (삽입 순서 유지)

    /** @param itemType ContentItem 의 하위 클래스 (예: Course) */
    constructor(itemType) {
      if (typeof itemType !== 'function' || !(itemType.prototype instanceof ContentItem)) {
        throw new TypeError('Catalog 는 ContentItem 하위 클래스로만 만들 수 있습니다');
      }
      this.#itemType = itemType;
    }

    get size() { return this.#items.size; }

    /** 규칙: 정해진 타입만, 같은 key 는 한 번만. 거부되면 목록은 그대로다. */
    add(item) {
      if (!(item instanceof this.#itemType)) {
        throw new ValidationError(`${this.#itemType.name} 만 추가할 수 있습니다`, 'type');
      }
      if (this.#items.has(item.key)) {
        throw new ValidationError(`이미 등록된 항목입니다: ${item.key}`, 'key');
      }
      this.#items.set(item.key, item);
      return this;
    }

    /**
     * 원시 데이터(data.js)를 항목으로 바꿔 넣는다.
     * 한 건이 잘못돼도 나머지는 계속 처리하고, 거부된 건은 이유와 함께 돌려준다.
     */
    addAll(records) {
      const rejected = [];
      records.forEach((record, index) => {
        try {
          this.add(this.#itemType.from(record));
        } catch (e) {
          if (!(e instanceof ValidationError)) throw e; // 프로그램 오류는 숨기지 않는다
          rejected.push({ index, record, reason: e.message });
        }
      });
      return { added: records.length - rejected.length, rejected };
    }

    /** 복사본(스냅숏)을 돌려준다. 호출자가 배열을 바꿔도 Catalog 는 영향받지 않는다. */
    items() { return [...this.#items.values()]; }
  }

  const exported = { Catalog };
  if (isNode) module.exports = exported;
  else window.Portfolio = Object.assign(window.Portfolio || {}, exported);
})();
