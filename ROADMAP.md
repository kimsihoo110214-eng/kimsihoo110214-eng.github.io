# SemiLab 프로젝트 구성 및 개발 로드맵

공식 웹사이트: https://kimsihoo110214-eng.github.io/

---

## 1. 완성된 웹 플랫폼 10대 페이지 구조

| 파일명 | 역할 및 주요 기능 |
| :--- | :--- |
| `index.html` / `app.js` | 8대 공정 수율 시뮬레이터 · EDS 웨이퍼 빈 맵 공간 통계 분석기 · 논리 게이트 & 4-bit ALU(Verilog 연동) |
| `tycoon.html` / `tycoon.js` | 파운드리 타이쿤 전략 경영 시뮬레이션 (원판 시세, 전력 MW, 미세공정 수율 방어, 납기 계약, 점유율 경쟁) |
| `market.html` / `market.js` | 반도체 시장·기업 데이터 분석기 (2020~2026 사이클 차트, CapEx vs 이익률 버블 맵, 1:1 비교, 민감도 분석) |
| `valuechain.html` | 설계(팹리스) → 전공정 → 파운드리·메모리 → 후공정 패키징·테스트 4단계 글로벌·국내 공급망 디렉터리 |
| `tools.html` | 클릭형 진리표(Truth Table) → 논리식·Verilog 자동 변환기, 8비트 2의 보수 변환기, 웨이퍼 DPW 원가 계산기 |
| `quiz.html` | 소자 · 공정 · 디지털 회로 · 산업 분업 구조를 점검하는 12문항 역량 진단 및 해설 |
| `guide.html` | 도핑, MOSFET, DRAM/NAND, HBM, 파운드리, EUV, GAA, 수율, 유리기판 등 12선 핵심 기술 가이드 |
| `research.html` | Python 3.12 기반 1,500장 300mm 웨이퍼 불량 패턴 분류 실험 논문 및 오차 행렬(정확도 94.00%) |
| `about.html` / `privacy.html` | 서비스 소개, 문의 채널, 개인정보처리방침 및 쿠키·광고 운영 정책 |

---

## 2. Python 연구 · 데이터 분석 실험실 (`research_lab/`)

1. **`wafer_defect_experiment.py`**: 1,500장 가상 300mm 웨이퍼 빈 맵 생성, 공분산 고유값 선형성 등 6차원 특징 추출, 순수 수학 기반 2층 다층 퍼셉트론(MLP) 역전파 학습 및 SVG 차트 3종·CSV 출력
2. **`market_analyzer.py`**: 글로벌 반도체 업황 시계열 및 12대 핵심 기업의 영업이익률·R&D·설비투자(CapEx) 상관계수 분석 및 시나리오 스트레스 테스트 CSV·JSON 출력
