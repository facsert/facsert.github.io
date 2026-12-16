export interface GroupMeta {
  name: string;
  english: string;
  description: string;
  icon: string;
  tone: GroupTone;
}

export type GroupTone = 'persimmon' | 'teal' | 'ochre' | 'plum' | 'moss' | 'slate';

export const groupTones: GroupTone[] = [
  'persimmon',
  'teal',
  'ochre',
  'plum',
  'moss',
  'slate',
];

/**
 * 分组由 Markdown 文件所在的一级目录决定：
 *   src/content/posts/git/xxx.md  ->  group = "git"
 * 在这里可以为分组配置展示名称、简介、图标与主题色。
 * 未在此处登记的新目录也会自动成为一个分组，使用目录名作为展示名。
 */
export const groupMeta: Record<string, GroupMeta> = {
  git: {
    name: 'Git 手记',
    english: 'VERSION CONTROL',
    description: '分支、变基、回滚与协作：把版本控制用得从容一点。',
    icon: 'git-branch',
    tone: 'persimmon',
  },
  frontend: {
    name: '前端手记',
    english: 'FRONTEND',
    description: '关于 Astro、CSS、TypeScript 与现代 Web 开发的实践笔记。',
    icon: 'code',
    tone: 'teal',
  },
  notes: {
    name: '思考随笔',
    english: 'ESSAYS',
    description: '写作、阅读、学习方法，以及那些需要慢慢想明白的事。',
    icon: 'pen-line',
    tone: 'ochre',
  },
  life: {
    name: '生活切片',
    english: 'LIFE',
    description: '咖啡、散步、四季与日常里微小而明亮的瞬间。',
    icon: 'coffee',
    tone: 'plum',
  },
};

