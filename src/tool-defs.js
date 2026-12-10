import { z } from 'zod'

import { ytEdit, ytMe, ytPublish, ytUpload, ytVideo, ytVideos } from './tools.js'

function clientOpts(deps) {
  return {
    fetchImpl: deps.fetchImpl,
    configPath: deps.configPath,
    env: deps.env,
    nowMs: deps.nowMs,
    uuidImpl: deps.uuidImpl,
    sleepImpl: deps.sleepImpl,
    pollAttempts: deps.pollAttempts,
    pollMs: deps.pollMs,
    readFileImpl: deps.readFileImpl,
  }
}

function ytMeDef(deps) {
  return {
    name: 'yt_me',
    description: 'Canal logado no YouTube Studio (channelId, título, handle). Sem e-mail.',
    schema: {},
    run: async (args) => ytMe(args, clientOpts(deps)),
  }
}

function ytVideosDef(deps) {
  return {
    name: 'yt_videos',
    description:
      'Lista os vídeos do canal no YouTube Studio. shorts true = Shorts, false = longos; omitido = todos.',
    schema: {
      shorts: z.boolean().optional().describe('true = Shorts, false = longos; omitido = todos'),
      limit: z.number().int().positive().optional().describe('pageSize; padrão 30'),
    },
    run: async (args) => ytVideos(args, clientOpts(deps)),
  }
}

function ytVideoDef(deps) {
  return {
    name: 'yt_video',
    description:
      'Ficha de um vídeo do YouTube Studio (URL /watch /shorts /video ou 11 caracteres).',
    schema: {
      url: z.string().describe('URL youtube.com/watch|/shorts|/video ou videoId de 11 caracteres'),
    },
    run: async (args) => ytVideo(args, clientOpts(deps)),
  }
}

function ytUploadDef(deps) {
  return {
    name: 'yt_upload',
    description:
      'Sobe um mp4 para o YouTube Studio como rascunho PRIVATE. Só use quando o usuário pedir para publicar ou subir vídeo. Tool timeout 180s. Se pending, não reenviar o mesmo arquivo na sequência — use yt_video.',
    schema: {
      path: z.string().describe('caminho local do vídeo mp4'),
      title: z.string().optional().describe('título inicial do rascunho'),
      shorts: z.boolean().optional().describe('presumedShort; true para Shorts'),
      pollAttempts: z
        .number()
        .int()
        .positive()
        .optional()
        .describe('tentativas de feedback; padrão 30'),
      pollMs: z
        .number()
        .int()
        .nonnegative()
        .optional()
        .describe('espera entre tentativas em ms; padrão 2000'),
    },
    run: async (args) => ytUpload(args, clientOpts(deps)),
  }
}

function ytEditDef(deps) {
  return {
    name: 'yt_edit',
    description:
      'Edita título, descrição ou made-for-kids de um vídeo no Studio. Só use quando o usuário pedir para editar o vídeo.',
    schema: {
      url: z.string().describe('URL ou videoId'),
      title: z.string().optional().describe('novo título'),
      description: z.string().optional().describe('nova descrição'),
      madeForKids: z.boolean().optional().describe('true = MFK, false = NOT_MFK'),
    },
    run: async (args) => ytEdit(args, clientOpts(deps)),
  }
}

function ytPublishDef(deps) {
  return {
    name: 'yt_publish',
    description:
      'Publica um rascunho (PUBLIC + tira o draft). Só use quando o usuário pedir para publicar. privacy padrão PUBLIC.',
    schema: {
      url: z.string().describe('URL ou videoId'),
      privacy: z
        .enum(['PUBLIC', 'UNLISTED', 'PRIVATE'])
        .optional()
        .describe('visibilidade; padrão PUBLIC'),
    },
    run: async (args) => ytPublish(args, clientOpts(deps)),
  }
}

/** MCP tool list for the youtube-studio stdio server.
 * @example buildTools({ fetchImpl, configPath, env: {} })
 */
export function buildTools(deps = {}) {
  return [
    ytMeDef(deps),
    ytVideosDef(deps),
    ytVideoDef(deps),
    ytUploadDef(deps),
    ytEditDef(deps),
    ytPublishDef(deps),
  ]
}
