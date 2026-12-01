/** 파일 묶음. 폴더 기준 파일 경로 → 파일 내용(문자열). 토큰 파일과 아이콘 SVG가 같은 모양을 쓴다 */
export type FileBundle = Readonly<Record<string, string>>;
