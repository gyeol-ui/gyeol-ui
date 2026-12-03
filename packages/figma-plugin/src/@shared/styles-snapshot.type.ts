import type { VariablesSnapshot } from "./variables-snapshot.type.ts";

/**
 * Plugin API로 읽은 로컬 Text Style과 Effect Style 중 내보내기에 필요한 것만 담은 모양. main이 읽어 UI로 보내므로 직렬화할 수 있는 값만 담는다.
 * 필드 이름은 Plugin API의 `TextStyle`, `EffectStyle`, `Effect`와 같다. 값은 바인딩한 변수에서 오므로 바인딩과 검사할 값만 담는다.
 */
export interface StylesSnapshot {
  textStyles: SnapshotTextStyle[];
  effectStyles: SnapshotEffectStyle[];
}

export interface SnapshotTextStyle {
  /** Figma의 Style 이름 그대로. 예: `body/md` */
  name: string;
  paragraphSpacing: number;
  paragraphIndent: number;
  boundVariables: { [field in VariableBindableTextField]?: VariableAlias };
}

export interface SnapshotEffectStyle {
  /** Figma의 Style 이름 그대로. 예: `raised` */
  name: string;
  effects: SnapshotEffect[];
}

export interface SnapshotEffect {
  type: Effect["type"];
  /** 그림자가 아닌 효과(blur 등)는 바인딩할 필드가 달라 비어 있을 수 있다 */
  boundVariables: { [field in VariableBindableEffectField]?: VariableAlias };
}

/** 토큰 내보내기가 읽는 스냅샷. Variables와 Style을 함께 읽어 한 번에 바꾼다 */
export type TokenSourceSnapshot = VariablesSnapshot & StylesSnapshot;
