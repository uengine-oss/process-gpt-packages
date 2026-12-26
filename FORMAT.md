# 프로세스 패키지 형식 (schemaVersion 1)

이 문서에 적힌 것만 패키지에 넣을 수 있다. 모르는 칸이나 파일이 하나라도 있으면 설치하는 서버가 패키지를 받지 않는다. 서버와 `tools/check.mjs`는 같은 코드(`tools/lib`)로 확인한다.

## 받지 않는 것

- 실행 파일과 스크립트, 화면 코드(HTML), SQL
- 링크(symlink), 하위 저장소, 글(UTF-8)이 아닌 파일
- 쌓인 업무 자료나 진행 중인 건. 패키지는 **정의만** 담는다.
- 회사, 사용자, 에이전트의 식별자. 누가 맡을지는 설치하는 사람이 고른다.

크기는 파일 하나에 200KB, 패키지 하나에 1MB, 80개 파일까지다.

## manifest.json

```json
{
  "schemaVersion": 1,
  "componentId": "customer-register",
  "name": "고객사 등록",
  "version": "1.0.0",
  "icon": "🏢",
  "description": "새 고객사를 한 번 등록해 두고 …",
  "category": "고객",
  "tags": ["고객"],
  "author": "uEngine",
  "agentRoles": [],
  "dependencies": { "packages": [] }
}
```

| 칸 | 뜻 |
|---|---|
| `componentId` | 폴더 이름과 같다. 영문 소문자 · 숫자 · `-` |
| `version` | `주.부.수` 세 자리 숫자. **내용을 바꾸면 꼭 올린다.** 같은 버전의 내용은 바뀌지 않아야 한다 |
| `agentRoles` | 사람 대신 에이전트가 맡아도 되는 역할 |
| `dependencies.packages` | 함께 필요한 패키지. 설치할 때 없으면 같이 설치된다 |

`icon`, `category`, `tags`, `agentRoles`는 없어도 된다. 칸 이름과 폴더 배치는 process-gpt 마켓플레이스의 구성 요소 패키지를 따랐다.

## process/process-definition.json

Process GPT 엔진이 읽는 프로세스 정의(JSON)를 그대로 쓴다. **BPMN 그림 파일은 넣지 않는다.** 그림(BPMN XML)은 서버가 이 정의로 그린다. 정의와 그림을 따로 두면 둘이 달라질 수 있기 때문이다.

- 단계(`activities`)는 모두 `userTask`이고 `tool`은 `formHandler:<양식 id>`다. 스크립트 단계는 쓸 수 없다.
- 양식 id 는 `<processDefinitionId>_<단계 id>_form`이다.
- 단계에서 나가는 선은 하나다. 길이 여럿이면 `gw_<단계 id>` 갈림길(`exclusiveGateway`)로 간다.
- 단계의 `skills`에는 이 패키지에 든 스킬의 이름만 적는다.
- 단계가 문서를 남기면 `outputs`에 하나 적는다: `{ "name": "계획서", "format": "docx", "key": "plan_doc", "auto": true }`. `auto`면 단계가 열릴 때 초안을 저절로 쓴다. 파일을 만드는 프로그램은 서버에 있고 패키지에는 넣지 않는다.

### 갈림길

사람이 단계의 「결정」 칸에서 고른 값으로 길이 정해진다. 모델이 정하지 않는다.

```json
{ "id": "seq_gw_a_plan_a_build_1", "name": "이번에 하기로 하면", "source": "gw_a_plan", "target": "a_build", "condition": "이번에 하기로 하면",
  "properties": "{\"conditionFunction\":\"company_software_factory_a_plan_form: decision == 'approve'\",\"way\":\"go\",\"share\":0.8,\"priority\":1,\"roles\":[\"PO\"]}" }
```

| 칸 | 뜻 |
|---|---|
| `conditionFunction` | `<양식 id>: decision == '값'`이거나 `<양식 id>: True`(그 밖의 경우). 이 두 가지만 쓸 수 있다 |
| `way` | `go` 앞으로 · `back` 돌아감 · `finish` 마침 · `reject` 까닭을 적고 끝냄 |
| `share` | 이 길로 갈 것으로 보는 비율(0에서 1). 회사 프로세스 지도가 선의 굵기로 쓴다 |
| `roles` | 이 길을 고를 수 있는 역할. 없으면 단계를 맡은 사람 |

갈래는 `decision` 칸의 고르는 값과 하나씩 짝이 맞아야 한다. 짝이 없는 값 하나가 `True` 갈래가 된다.

## forms/&lt;양식 id&gt;.json

```json
{ "id": "company_customer_register_a_check_form", "step": "a_check",
  "fields": [ { "key": "grade", "text": "등급", "type": "select", "items": [ { "핵심": "핵심" }, { "일반": "일반" } ] } ] }
```

`type`은 `text` · `textarea` · `number` · `date` · `select` · `radio` · `file` 가운데 하나다. 고르는 칸(`select` · `radio`)에는 `items`를 `{ "값": "이름" }`으로 적는다. 단계가 남기는 문서와 `decision` · `decision_reason`도 여기에 칸으로 적는다. 화면은 서버가 이 칸으로 만든다.

## data/tables.json

회사 자료에 만들 테이블과, 단계에서 적은 칸이 어느 열에 쌓이는지를 적는다.

| 칸 | 뜻 |
|---|---|
| `ops` | 만들 테이블. `add_table`만 쓸 수 있다. 앞에 적은 테이블만 `ref`로 가리킨다 |
| `links` | `{ step, source, table, column }` — 단계의 칸이 쌓이는 열. `source`가 `$row:<테이블 id>`면 같은 건의 그 테이블 행을 가리킨다 |
| `tables` | 테이블마다 `rows`: `case` 건마다 한 줄, `step` 단계를 할 때마다 한 줄 |
| `owns` | 이 패키지가 채우는 테이블. 테이블 하나를 채우는 패키지는 하나뿐이다 |
| `ignored` | 쌓지 않는 칸. 단계의 칸은 모두 `links`나 `ignored`에 있어야 한다 |
| `queries` | 함께 만들 통계 |

열은 `{ id, name, label, sensitive, kind | ref, choices?, unit?, required?, desc? }`이다. `kind`는 `text` · `longtext` · `email` · `phone` · `number` · `money` · `date` · `datetime` · `choice` · `checkbox` · `file` 가운데 하나다. 다른 패키지의 테이블을 가리키려면 그 테이블의 정의를 **똑같이** 옮겨 적고 `owns`에는 넣지 않는다.

테이블과 열의 `id`는 버전이 올라가도 바꾸지 않는다. 새 버전에서는 테이블과 열을 **더하기만** 한다.

## skills/&lt;이름&gt;/

`SKILL.md`가 꼭 있어야 한다. 머리말에는 두 줄만 적는다.

```markdown
---
name: quote-writing
description: 견적서를 쓰는 방법. 품목 · 수량 · 단가 · 합계를 표로 맞추고 …
---
```

참고 자료는 `.md` · `.txt` · `.csv` · `.json`만 넣을 수 있다. 다른 패키지와 이름이 겹치지 않게 짓는다.

## 패키지 더하기

1. `packages/<id>/`를 만든다. 비슷한 패키지를 복사해 고치는 편이 쉽다.
2. `node tools/check.mjs`를 돌린다. 틀린 자리와 까닭이 나온다.
3. 실제 회사, 사람, 연락처가 들어 있지 않은지 본다.
4. Pull request 를 올린다.
