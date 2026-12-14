/*
 * data.js — 포트폴리오에 실리는 내용(데이터)
 *
 * 새 과목/과제를 추가할 때는 이 파일에 한 줄만 추가하면 된다.
 * 다른 코드(model/catalog/views/page)는 수정하지 않는다.
 *
 *   과목: { name, category: '전공' | '교양', status: '수강 중' | '수강 완료' }
 *   과제: { title, url (http(s) 또는 상대 경로), description (선택) }
 *
 * 규칙을 어긴 줄은 화면에 나오지 않고, 브라우저 콘솔에 거부 이유가 출력된다. (나머지 항목은 정상 표시)
 */
(function () {
  'use strict';

  const DATA = {
    courses: [
      { name: '웹 프로그래밍', category: '전공', status: '수강 중' },
      { name: '알고리즘', category: '전공', status: '수강 중' },
      { name: '객체지향프로그래밍', category: '전공', status: '수강 중' },
      { name: '기초미적분학2', category: '교양', status: '수강 중' },

      { name: '자료구조', category: '전공', status: '수강 완료' },
      { name: '웹 디자인', category: '교양', status: '수강 완료' },
      { name: '기초미적분학1', category: '교양', status: '수강 완료' },
    ],
    projects: [
      {
        title: '동아리 홍보 사이트',
        url: '../club-site/',
        description: '수업 과제로 제작한 동아리 홍보용 웹 사이트입니다.',
      },
      {
        title: 'My Hometown 소개 사이트',
        url: '../hometown-site/',
        description: '수업 과제로 제작한 고향 소개 웹 사이트입니다.',
      },
    ],
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = { DATA };
  else window.Portfolio = Object.assign(window.Portfolio || {}, { DATA });
})();
