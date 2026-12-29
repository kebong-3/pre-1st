import { createContext } from "react";

/** 이야기 속에서 겹쳐 연 손놀이가 끝나거나(true) 도중에 나올 때(false) 부르는 곳. 없으면 원래 화면으로 가는 링크를 쓴다 */
export const LifeExit = createContext<((done: boolean) => void) | null>(null);
