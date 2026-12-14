/*
 * views.js — 항목을 화면(DOM)으로 바꾸는 객체들
 *
 *   ListView (공통 흐름: 비었으면 안내 문구, 아니면 layout → 화면 교체)
 *     ├─ CourseListView   : 상태(수강 중/수강 완료)별 소제목으로 묶어서 표시
 *     └─ ProjectListView  : 링크 + 설명 목록
 *   PanelView : 섹션의 펼침/접힘을 버튼·본문에 반영
 *
 * 모든 글자는 textContent 로만 넣는다(innerHTML 미사용) → 데이터에 태그가 있어도 실행되지 않는다.
 * document 를 밖에서 받으므로 브라우저 없이도(가짜 document 로) 테스트할 수 있다.
 */
(function () {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { Course } = isNode ? require('./model.js') : window.Portfolio;

  function el(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  class ListView {
    constructor(doc, container, emptyMessage) {
      this.doc = doc;
      this.container = container;
      this.emptyMessage = emptyMessage;
    }

    /** 항목들을 화면에 그린다. 이전 내용은 통째로 교체. (공통 흐름 — 하위 클래스는 아래 두 메서드만 바꾼다) */
    render(items) {
      const nodes = items.length > 0
        ? this.layout(items)
        : [el(this.doc, 'p', 'empty', this.emptyMessage)];
      this.container.replaceChildren(...nodes);
    }

    /** 기본 배치: <ul> 하나에 항목을 순서대로 */
    layout(items) {
      const ul = el(this.doc, 'ul', this.listClass);
      items.forEach((item) => ul.append(this.createItem(item)));
      return [ul];
    }

    get listClass() { return ''; }
    createItem() { throw new Error('하위 클래스에서 구현해야 합니다'); }
  }

  class CourseListView extends ListView {
    get listClass() { return 'course-list'; }

    /** 재정의: 상태별로 소제목(h3) + 목록을 만든다. 해당 상태의 과목이 없으면 그 묶음은 생략. */
    layout(courses) {
      const nodes = [];
      Course.STATUSES.forEach((status) => {
        const group = courses.filter((c) => c.status === status);
        if (group.length === 0) return;
        nodes.push(el(this.doc, 'h3', '', status));
        const ul = el(this.doc, 'ul', this.listClass);
        group.forEach((c) => ul.append(this.createItem(c)));
        nodes.push(ul);
      });
      return nodes;
    }

    createItem(course) {
      const li = el(this.doc, 'li');
      li.append(el(this.doc, 'span', '', course.name), el(this.doc, 'span', 'tag', course.category));
      return li;
    }
  }

  class ProjectListView extends ListView {
    get listClass() { return 'project-list'; }

    createItem(project) {
      const li = el(this.doc, 'li');
      const a = el(this.doc, 'a', '', project.title);
      a.setAttribute('href', project.url);
      li.append(a);
      if (project.description !== '') li.append(el(this.doc, 'p', '', project.description));
      return li;
    }
  }

  /** panels: { id: { button, body } } — 상태 자체는 Collapsible 이 갖고, 여기서는 화면에만 반영한다. */
  class PanelView {
    constructor(panels) { this.panels = panels; }

    update(id, expanded) {
      const { button, body } = this.panels[id];
      body.hidden = !expanded;
      button.setAttribute('aria-expanded', String(expanded));
    }
  }

  const exported = { ListView, CourseListView, ProjectListView, PanelView };
  if (isNode) module.exports = exported;
  else window.Portfolio = Object.assign(window.Portfolio || {}, exported);
})();
