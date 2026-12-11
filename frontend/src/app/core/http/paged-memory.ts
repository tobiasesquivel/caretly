import { Page } from './page';

export interface PagedMemory<T> {
  key: string;
  stops: { cursor: string | null; offset: number }[];
  page: Page<T>;
}
