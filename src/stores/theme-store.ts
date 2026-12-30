import { z } from 'zod';
import { create } from 'zustand';
import { DEFAULT_MUSTACHE_THEME_CODE } from '@/services/themes/mustache-renderer';

export interface ResumeTheme {
  readonly builtIn?: boolean;
  readonly code: string;
  readonly description: string;
  readonly id: string;
  readonly name: string;
  readonly updatedAt: number;
}

const STORAGE_KEY = 'gerenciador-curriculos:themes:v1';

const ResumeThemeSchema = z.object({
  code: z.string(),
  description: z.string(),
  id: z.string().min(1),
  name: z.string().min(1),
  updatedAt: z.number(),
});

const StoredThemesSchema = z.array(ResumeThemeSchema);

export const BUILT_IN_THEMES: readonly ResumeTheme[] = [
  {
    builtIn: true,
    code: DEFAULT_MUSTACHE_THEME_CODE,
    description:
      'Layout clássico A4 em Typst com helpers #section, #entry e #skill usando placeholders {{ }}.',
    id: 'builtin-default-classic',
    name: 'Clássico A4 (Padrão)',
    updatedAt: 0,
  },
];

function loadCustomThemes(): ResumeTheme[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsedJson: unknown = JSON.parse(raw);
    const result = StoredThemesSchema.safeParse(parsedJson);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

function persistCustomThemes(themes: readonly ResumeTheme[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
  } catch {
    // Ignore storage quota errors in restricted contexts.
  }
}

interface ThemeStoreState {
  readonly createTheme: (input: { code: string; description: string; name: string }) => ResumeTheme;
  readonly customThemes: ResumeTheme[];
  readonly deleteTheme: (id: string) => void;
  readonly duplicateTheme: (theme: ResumeTheme) => ResumeTheme;
  readonly updateTheme: (
    id: string,
    patch: Partial<Pick<ResumeTheme, 'code' | 'description' | 'name'>>,
  ) => void;
}

export const useThemeStore = create<ThemeStoreState>((set) => ({
  createTheme: (input) => {
    const created: ResumeTheme = {
      code: input.code,
      description: input.description,
      id: `theme-${crypto.randomUUID()}`,
      name: input.name.trim() || 'Novo Tema',
      updatedAt: Date.now(),
    };
    set((state) => {
      const next = [created, ...state.customThemes];
      persistCustomThemes(next);
      return { customThemes: next };
    });
    return created;
  },
  customThemes: loadCustomThemes(),
  deleteTheme: (id) => {
    set((state) => {
      const next = state.customThemes.filter((theme) => theme.id !== id);
      persistCustomThemes(next);
      return { customThemes: next };
    });
  },
  duplicateTheme: (theme) => {
    const copy: ResumeTheme = {
      code: theme.code,
      description: theme.description,
      id: `theme-${crypto.randomUUID()}`,
      name: `${theme.name} (cópia)`,
      updatedAt: Date.now(),
    };
    set((state) => {
      const next = [copy, ...state.customThemes];
      persistCustomThemes(next);
      return { customThemes: next };
    });
    return copy;
  },
  updateTheme: (id, patch) => {
    set((state) => {
      const next = state.customThemes.map((theme) =>
        theme.id === id
          ? {
              ...theme,
              ...patch,
              updatedAt: Date.now(),
            }
          : theme,
      );
      persistCustomThemes(next);
      return { customThemes: next };
    });
  },
}));
