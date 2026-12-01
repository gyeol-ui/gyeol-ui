/** 명령 하나가 동기화하는 대상. 동기화 영역({@link SyncPanel})의 문구와 dispatch할 workflow를 정한다 */
export interface SyncTarget {
  /** PR 제목의 Conventional Commit scope. workflow가 이 scope만 받는다 */
  scope: "tokens" | "icons";
  /** 실행할 동기화 workflow */
  workflow: SyncWorkflow;
  /** 문구에 쓰는 동기화 단위의 이름. 예: `토큰`, `Icon` */
  noun: string;
  /** PR 제목 설명의 기본값 */
  defaultDescription: string;
  /** PR 타입(`feat`/`fix`)과 `!`를 고르는 안내 */
  typeGuide: string;
}

/** 동기화 workflow. 파일 묶음은 `input` 이름의 dispatch input으로 넘긴다 */
export interface SyncWorkflow {
  /** workflow 이름. `.github/workflows/<name>.yml` 파일 이름을 API 경로에서 workflow id 대신 쓴다. 예: `figma-sync` */
  name: string;
  /** 파일 묶음을 넘기는 dispatch input 이름. 예: `tokens` */
  input: string;
}
