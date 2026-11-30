/**
 * Plugin API로 읽은 로컬 Variables 그대로의 모양. main이 읽어 UI로 보내므로 직렬화할 수 있는 값만 담는다.
 * 필드 이름은 Plugin API의 `VariableCollection`, `Variable`과 같다.
 */
export interface VariablesSnapshot {
  collections: SnapshotCollection[];
  variables: SnapshotVariable[];
}

export interface SnapshotCollection {
  id: string;
  key: string;
  name: string;
  defaultModeId: string;
  modes: { name: string; modeId: string }[];
  variableIds: string[];
}

export interface SnapshotVariable {
  id: string;
  key: string;
  name: string;
  variableCollectionId: string;
  resolvedType: VariableResolvedDataType;
  scopes: VariableScope[];
  description: string;
  hiddenFromPublishing: boolean;
  codeSyntax: { [platform in CodeSyntaxPlatform]?: string };
  valuesByMode: Record<string, VariableValue>;
}
