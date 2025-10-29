export interface Item {
  id: string;
  title: string;
  titleFormat: 'h1' | 'h2' | 'p';
  content: string;
}

export interface TabData {
  id: string;
  title: string;
  description: string;
  items: Item[];
}
