import type { ThemeMessageRule, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import type { SkinId } from './sprites.js'

export type Skin = {
  id: SkinId
  name: string
  /** Lo que se manda a $.theme.set */
  args: ThemeSetArgs
  /** Avisos de contraste de makeColors (para depurar) */
  problems: string[]
}

// ---------------------------------------------------------------------------
// 1. Claude Enhanced: grises de Claude, acento naranja, estilo retro
// ---------------------------------------------------------------------------

const enhancedColors = makeColors({
  label: 'Claude Enhanced',
  roles: { accent: '#d97757', danger: '#d4483f', success: '#5fa86b', warning: '#d9a441', pro: '#a98bd6' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#ece9e1',
        'surface-1': '#f3f1ea',
        'surface-2': '#faf9f5',
        'text-primary': '#1f1e1d',
        'text-secondary': '#4a4743',
        'text-muted': '#656158',
      },
    },
    roles: { accent: '#b8532f' },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1f1e1d',
        'surface-1': '#262624',
        'surface-2': '#2e2d2b',
        'surface-3': '#302f2c',
        'text-primary': '#f2efe9',
        'text-secondary': '#c9c4ba',
        'text-muted': '#a39e94',
      },
    },
  },
})

const retroBox: ThemeMessageRule = {
  radius: 0,
  borderColor: '#d97757',
  borderWidth: 2,
  shadow: { x: 3, y: 3, blur: 0, color: '#d9775766' },
  paddingX: 14,
  paddingY: 10,
}

const enhanced: ThemeSetArgs = {
  colors: enhancedColors.theme,
  backdrop: { scene: 'enhanced', glass: { blur: 3, opacity: 0.4 } },
  style: {
    Text: { fontFamily: ['mono'], fontSize: 14, lineHeight: 22 },
    Heading: { fontFamily: ['mono'], fontWeight: 'bold' },
    UserMessage: { ...retroBox, backgroundColor: 'surface-1' },
    AssistantMessage: {
      radius: 0,
      borderColor: '#7a766d',
      borderWidth: 1,
      paddingX: 12,
      paddingY: 8,
    },
    ToolUse: { fontFamily: ['mono'], backgroundColor: 'surface-2', radius: 0, paddingX: 8 },
  },
}

// ---------------------------------------------------------------------------
// 2. Tokyo Night: atardecer azul y violeta, frio pero con color
// ---------------------------------------------------------------------------

const tokyoColors = makeColors({
  label: 'Tokyo Night',
  only: 'dark',
  roles: { accent: '#7aa2f7', danger: '#f7768e', success: '#9ece6a', warning: '#e0af68', pro: '#bb9af7' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#252b4d',
        'surface-1': '#2c3358',
        'surface-2': '#343c66',
        'surface-3': '#373f6c',
        'text-primary': '#e6e9ff',
        'text-secondary': '#c0c7f2',
        'text-muted': '#a9b2ea',
      },
    },
  },
  codeTheme: { dark: 'tokyo-night' },
})

const tokyo: ThemeSetArgs = {
  colors: tokyoColors.theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'tokyo', glass: { blur: 4, opacity: 0.35 } },
  style: {
    UserMessage: {
      backgroundColor: '#3a4280',
      color: '#eef0ff',
      radius: 14,
      paddingX: 14,
      paddingY: 10,
      borderColor: '#7aa2f7',
      borderWidth: 1,
    },
    ToolUse: { color: '#a9bdff', backgroundColor: '#2e3560', radius: 8, paddingX: 8 },
  },
}

// ---------------------------------------------------------------------------
// 3. Lofi Home: claro, calido, verdes menta, cafes claros y blancos suaves
// ---------------------------------------------------------------------------

const lofiColors = makeColors({
  label: 'Lofi Home',
  only: 'light',
  roles: { accent: '#4f8f5e', danger: '#bf5444', success: '#58883b', warning: '#a97823', pro: '#85689f' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e8eddc',
        'surface-1': '#f0f3e6',
        'surface-2': '#f8f7ee',
        'text-primary': '#2f2c26',
        'text-secondary': '#575145',
        'text-muted': '#6a6354',
      },
    },
  },
})

const lofi: ThemeSetArgs = {
  colors: lofiColors.theme,
  overrideColorScheme: 'light',
  backdrop: { scene: 'lofi', glass: { blur: 3, opacity: 0.4 } },
  style: {
    Text: { fontSize: 15, lineHeight: 24 },
    UserMessage: {
      backgroundColor: '#efdfc4',
      color: '#3a2f22',
      radius: 18,
      paddingX: 16,
      paddingY: 11,
      borderColor: '#cfb48a',
      borderWidth: 1,
      shadow: { x: 0, y: 2, blur: 8, color: '#8a6a3a22' },
    },
    ToolUse: { color: '#4a5b3c', backgroundColor: '#e3ebd2', radius: 10, paddingX: 9 },
  },
}

export const SKINS: Record<SkinId, Skin> = {
  enhanced: { id: 'enhanced', name: 'Claude Enhanced', args: enhanced, problems: enhancedColors.problems },
  tokyo: { id: 'tokyo', name: 'Tokyo Night', args: tokyo, problems: tokyoColors.problems },
  lofi: { id: 'lofi', name: 'Lofi Home', args: lofi, problems: lofiColors.problems },
}

export const SKIN_IDS = ['enhanced', 'tokyo', 'lofi'] as const

/** Acepta el nombre, el numero (1-3) o un apodo corto. */
export function parseSkin(text: string): SkinId | undefined {
  const t = text.trim().toLowerCase()

  if (t === '1' || t.includes('enhanced') || t.includes('claude')) {
    return 'enhanced'
  }

  if (t === '2' || t.includes('tokyo') || t.includes('koi') || t.includes('night')) {
    return 'tokyo'
  }

  if (t === '3' || t.includes('lofi') || t.includes('home') || t.includes('gato') || t.includes('cat')) {
    return 'lofi'
  }

  return undefined
}
