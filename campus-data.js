/* 서림대학교 캠퍼스 데이터
 * 명칭·학과·시설·캐릭터·건물 위치는 모두 이 파일에서 수정합니다.
 *
 * 좌표: x = 오른쪽(+), z = 정문 쪽(+). 중앙광장 앞이 원점 부근입니다.
 * size: [가로(x), 깊이(z), 높이]   floors: 층수
 * view: 앞이 다른 건물에 가려진 시설을 선택했을 때의 시점 (theta 좌우, phi 위아래, r 거리)
 */
window.CAMPUS = {
  /* 교표의 상징. layer: img/symbol/의 레이어 PNG 이름, about: 소개 페이지의 설명 */
  identity: {
    name: "서림대학교", hanja: "西林大學校", en: "SEORIM UNIVERSITY",
    symbols: [
      { name: "은행나무", text: "배움과 성장, 함께 이루는 숲.", layer: "ginkgo",
        about: "마주 선 두 그루입니다. 줄기에서 갈라진 가지마다 부채꼴 은행잎이 펼쳐지고, 두 나무의 잎이 가운데에서 만나 숲을 이룹니다." },
      { name: "나침반별", text: "각자의 꿈과 나아갈 방향.", layer: "star",
        about: "네 방위를 가리키는 긴 빛과 그 사이의 짧은 빛으로 이루어진 여덟 갈래 별입니다. 둘레의 가는 선은 별빛이 퍼지는 모습입니다." },
      { name: "방패", text: "학문의 가치와 신뢰.", layer: "shield",
        about: "다른 세 문양을 담는 바탕입니다. 네이비 면에 금색 선을 두 겹으로 두르고, 맨 위에 작은 별을 올렸습니다." },
      { name: "지평선", text: "새로운 가능성과 미래.", layer: "horizon",
        about: "두 나무가 뿌리내린 둥근 땅의 선입니다. 그 아래 꺾인 선 세 개는 지평선을 향해 위로 나아갑니다." }
    ]
  },

  /* 학과. file: 학과 페이지 주소(dept.html#file)와 img/dept/ PNG 이름, back: 과잠 등판의 줄 나눔, study: 배우는 것 */
  departments: [
    { no: "01", name: "호텔조리학과", mark: "HC", file: "hotel-culinary", back: ["HOTEL", "CULINARY ARTS"],
      study: ["조리", "식음료", "메뉴 개발", "위생관리", "외식서비스"] },
    { no: "02", name: "모델학과", mark: "M", file: "model", back: ["MODEL"],
      study: ["워킹", "포징", "패션쇼", "촬영", "이미지 연출"] },
    { no: "03", name: "방송영상학과", mark: "BF", file: "broadcasting-film", back: ["BROADCASTING", "& FILM"],
      study: ["촬영", "편집", "연출", "콘텐츠 제작"] },
    { no: "04", name: "실용음악학과", mark: "PM", file: "practical-music", back: ["PRACTICAL MUSIC"],
      study: ["보컬", "작곡", "악기", "공연", "음향"] },
    { no: "05", name: "패션디자인학과", mark: "FD", file: "fashion-design", back: ["FASHION DESIGN"],
      study: ["의상 디자인", "제작", "스타일링"] },
    { no: "06", name: "뷰티미용학과", mark: "B", file: "beauty", back: ["BEAUTY", "& COSMETOLOGY"],
      study: ["헤어", "메이크업", "뷰티 스타일링"] },
    { no: "07", name: "시각디자인학과", mark: "VD", file: "visual-design", back: ["VISUAL DESIGN"],
      study: ["그래픽", "광고", "편집디자인", "브랜딩"] },
    { no: "08", name: "호텔관광경영학과", mark: "TM", file: "tourism-management", back: ["HOTEL & TOURISM", "MANAGEMENT"],
      study: ["관광", "호텔 서비스", "행사 운영", "경영"] }
  ],

  /* 학과끼리 함께하는 일 */
  together: [
    { depts: ["호텔조리학과", "모델학과"], work: "서림제 연합 주점 BACKSTAGE" },
    { depts: ["모델학과", "패션디자인학과"], work: "교내 패션쇼와 졸업작품전" },
    { depts: ["모델학과", "뷰티미용학과"], work: "촬영과 메이크업 실습" },
    { depts: ["방송영상학과", "실용음악학과"], work: "뮤직비디오와 공연 촬영" },
    { depts: ["시각디자인학과", "방송영상학과"], work: "영상 그래픽과 광고 제작" },
    { depts: ["호텔조리학과", "호텔관광경영학과"], work: "식음료 서비스와 행사 운영" }
  ],

  /* 캐릭터. 사진: img/people/에 id-face.webp(얼굴, 정사각형)와 id.webp(학과 페이지) */
  characters: {
    yijun: {
      name: "류이준",
      dept: "호텔조리학과", year: "2학년", friend: "yohan",
      photo: "흰 조리복을 입고 거품기로 반죽을 젓는 류이준",
      role: "메뉴 준비와 조리, 음료 제조, 바 운영을 맡았습니다.",
      drink: { name: "AFTERTASTE", ko: "애프터테이스트", what: "얼그레이 유자 스파클링", price: "4,000원", about: "첫 모금은 상큼하고, 차의 향이 은은하게 남습니다." },
      note: "최요한과는 겹지인을 통해 친해진 대학 친구."
    },
    yohan: {
      name: "최요한",
      dept: "모델학과", year: "2학년", friend: "yijun",
      photo: "짙은 정장을 입고 긴 복도를 걸어오는 최요한",
      role: "콘셉트와 포스터, 홍보, 주문과 서빙, 포토존을 맡았습니다.",
      drink: { name: "FLASH", ko: "플래시", what: "블루 레몬 스파클링", price: "4,000원", about: "촬영장의 카메라 플래시에서 따온 푸르고 청량한 음료입니다." },
      note: "류이준과는 겹지인을 통해 친해진 대학 친구."
    }
  },

  facilities: [
    {
      id: "main", photo: "img/main.webp", no: "01", name: "본관",
      summary: "학사행정과 공통 교양 수업이 이루어지는 캠퍼스의 중심 건물.",
      depts: [], use: "학사행정, 공통 교양",
      places: ["학사행정 부서", "일반 강의실", "공통 교양 강의실"],
      people: [],
      pos: [0, -30], size: [96, 18, 20], floors: 5
    },
    {
      id: "arts", photo: "img/arts.webp", no: "02", name: "예술관",
      summary: "모델·패션·뷰티 전공의 실습 건물.",
      depts: ["모델학과", "패션디자인학과", "뷰티미용학과"],
      places: ["모델학과 실습 공간", "패션디자인학과 실습 공간", "뷰티미용학과 실습 공간"],
      people: [["yohan", "전공 수업과 실습을 듣는 건물"]],
      pos: [-57, 29], size: [46, 20, 12], floors: 2
    },
    {
      id: "culinary", photo: "img/culinary.webp", no: "03", name: "조리실습관",
      summary: "조리와 식음료 실습, 메뉴 개발이 이루어지는 건물.",
      depts: ["호텔조리학과", "호텔관광경영학과"],
      places: ["조리실", "식음료 실습실", "메뉴 개발 공간"],
      people: [["yijun", "전공 수업과 실습을 듣는 건물"]],
      pos: [64, 22], size: [26, 44, 16], floors: 3
    },
    {
      id: "media", photo: "img/media.webp", no: "04", name: "공연·미디어관",
      summary: "공연 연습부터 녹음, 촬영까지 가능한 제작 공간.",
      depts: ["방송영상학과", "실용음악학과", "시각디자인학과"],
      places: ["공연 연습실", "녹음실", "촬영 스튜디오"],
      people: [],
      pos: [-78, -70], size: [24, 50, 16], floors: 4
    },
    {
      id: "union", photo: "img/union.webp", no: "05", name: "학생회관",
      summary: "학생 자치와 동아리, 식사가 모이는 생활 공간.",
      depts: [], use: "학생회, 동아리실, 학생식당",
      places: ["학생회실", "동아리실", "학생식당", "편의시설"],
      people: [],
      pos: [-77, -26], size: [36, 18, 12], floors: 3,
      view: { theta: 0.35, phi: 0.92, r: 72 }
    },
    {
      id: "library", photo: "img/library.webp", no: "06", name: "도서관",
      summary: "시험공부와 과제, 조별 활동을 위한 학습 공간.",
      depts: [], use: "열람실, 학습 공간",
      places: ["열람실", "학습 공간"],
      people: [],
      pos: [0, -67], size: [44, 18, 12], floors: 2,
      view: { theta: 0.65, phi: 0.77, r: 72 }
    },
    {
      id: "gym", photo: "img/gym.webp", no: "07", name: "체육관",
      summary: "체육대회와 동아리 활동, 실내 행사가 열리는 곳.",
      depts: [], use: "실내 체육 및 행사",
      places: ["실내 체육 공간", "실내 행사 공간"],
      people: [],
      pos: [47, -77], size: [28, 26, 11], floors: 2,
      view: { theta: 0.5, phi: 0.95, r: 85 }
    },
    {
      id: "field", photo: "img/field.webp", no: "08", name: "운동장",
      summary: "야외 체육 공간. 서림제 기간에는 메인 무대가 들어섭니다.",
      depts: [], use: "야외 체육 및 축제 메인 무대",
      places: ["축구장", "육상 트랙", "축제 메인 무대 (서림제 기간)"],
      people: [],
      pos: [86, -54], size: [44, 68, 0]
    },
    {
      id: "plaza", photo: "img/plaza.webp", no: "09", name: "중앙광장",
      summary: "학생들이 오가는 광장. 서림제 기간에는 학과 부스와 연합 주점 BACKSTAGE가 열립니다.",
      depts: [], use: "서림제 및 BACKSTAGE 운영 공간",
      places: ["학과 행사 공간", "축제 부스 (서림제 기간)", "BACKSTAGE (10.23~10.25, 15:00~22:30)"],
      people: [
        ["yijun", "BACKSTAGE에서 음료·조리·바 운영 담당"],
        ["yohan", "BACKSTAGE에서 콘셉트·홍보·주문·서빙 담당"]
      ],
      pos: [0, 24], size: [56, 56, 0]
    },
    {
      id: "gate", photo: "img/gate.webp", no: "10", name: "정문",
      summary: "캠퍼스의 주 출입구. 길을 건너면 대학가로 이어집니다.",
      depts: [], use: "대학가 연결 및 주 출입구",
      places: ["주 출입구", "대학가 연결 보행로"],
      people: [],
      pos: [0, 73], size: [26, 6, 5]
    }
  ],

  /* 배치도에 보이지만 번호가 없는 건물. 마지막 둘은 예술관과 공연·미디어관의 날개동 */
  annexes: [
    { pos: [-40, -77], size: [12, 24, 13], floors: 3 },
    { pos: [-13, -92], size: [20, 9, 9], floors: 2 },
    { pos: [17, -92], size: [18, 9, 9], floors: 2 },
    { pos: [-72, 12.4], size: [16, 13.4, 11], floors: 2 },
    { pos: [-61.6, -85], size: [9, 18, 15], floors: 4 }
  ],

  /* 운동장 북쪽 작은 구장 */
  court: { pos: [86, -99], size: [26, 9] },

  /* 외곽 도로 중심선. 캠퍼스를 한 바퀴 돈다 (북쪽 가운데에서 시작해 서쪽으로) */
  road: [[0, -118], [-60, -118], [-98, -115], [-117, -99], [-121, -60], [-121, 10], [-117, 48], [-98, 74], [-62, 83], [0, 84], [62, 83], [102, 74], [122, 48], [126, 10], [126, -60], [122, -99], [103, -115], [62, -118], [0, -118]],

  /* 보행로: 꺾은선 + 폭 */
  paths: [
    { w: 14, pts: [[0, 74], [0, 48]] },
    { w: 4.5, pts: [[-18, 7], [-54.5, 7], [-54.5, -50], [58, -50], [58, -8], [20, -8], [14, 1]] },
    { w: 4.5, pts: [[-54.5, -50], [-54.5, -73]] },
    { w: 4, pts: [[-54.5, -64.3], [-66, -64.3]] },
    { w: 4, pts: [[-54.5, -11], [-76, -11], [-76, -15]] },
    { w: 3.5, pts: [[-28, -50], [-28, -81.5], [27.5, -81.5], [27.5, -50]] },
    { w: 4.5, pts: [[0, -50], [0, -56]] },
    { w: 4.5, pts: [[47, -50], [47, -64]] },
    { w: 4.5, pts: [[58, -50], [64, -50]] },
    { w: 6, pts: [[-27, 29], [-34, 29]] },
    { w: 6, pts: [[27, 22.4], [51, 22.4]] }
  ]
};
