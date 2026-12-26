# Process GPT 프로세스 패키지

Process GPT Lite 에 설치해 바로 쓸 수 있는 업무 프로세스 모음이다. 패키지 하나에 **프로세스 정의**, 단계가 쓰는 **스킬**, 업무 자료를 쌓을 **데이터 테이블 정의**가 함께 들어 있다.

| 패키지 | 하는 일 | 함께 필요한 패키지 |
|---|---|---|
| [🏭 소프트웨어 공장](packages/software-factory/) | 제품에 대한 요청을 받아 계획을 검토하고, 만들고 검증해 검수한 뒤 반영하고 알린다 | 없음 |
| [💼 영업기회 관리](packages/sales-pipeline/) | 리드를 등록해 상담하고, 제안서와 견적서를 내고, 계약 · 수금 · 유지보수 · 갱신까지 이어 간다 | 고객사 등록 |
| [🎧 CS 관리](packages/customer-support/) | 고객 문의를 받아 원인을 찾고 답변과 조치를 내고, 현장에서 해결을 확인해 지식으로 남긴다 | 고객사 등록 |
| [🏢 고객사 등록](packages/customer-register/) | 새 고객사를 한 번 등록해 두고, 다른 업무의 고객 칸에서는 여기서 등록한 고객을 고른다 | 없음 |

자료와 이름은 모두 지어낸 것이다. 실제 고객이나 사람의 정보는 들어 있지 않다.

## 설치하기

1. Process GPT Lite 의 **보드** 화면에서 **「패키지 가져오기」**를 누른다. 회사 관리자에게만 보인다.
2. 패키지를 골라 단계 · 스킬 · 테이블을 살펴본다.
3. 역할마다 맡을 사람을 고르고 **「설치」**를 누른다.

서버는 이 저장소의 정해진 가지에서만 받아 오고, 받은 커밋을 기록한다. 패키지 안의 파일을 실행하지 않는다.

## 폴더 구조

```
packages/<패키지 id>/
  manifest.json                    이름 · 버전 · 함께 필요한 패키지
  process/process-definition.json  프로세스 정의 (단계 · 갈림길 · 역할)
  forms/<양식 id>.json             단계마다 적는 칸
  data/tables.json                 회사 자료에 만들 테이블과, 단계의 칸을 잇는 선
  skills/<스킬 이름>/SKILL.md      단계가 쓰는 스킬
  README.md                        흐름 그림과 설명
tools/                             형식을 확인하는 도구
```

형식은 [FORMAT.md](FORMAT.md)에 자세히 적혀 있다.

## 확인하기

Node.js 20 이상만 있으면 된다. 따로 설치할 것은 없다.

```bash
node tools/check.mjs                  # 모든 패키지가 형식에 맞는지
node tools/check.mjs --against main   # 내용을 바꾸고 버전을 올리지 않은 것도 찾는다
```

## 라이선스

[LICENSE](LICENSE) — Process GPT Lite 와 같다.
