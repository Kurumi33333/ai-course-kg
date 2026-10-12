import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import openapiTS, { astToString } from 'openapi-typescript'

const repoRoot = fileURLToPath(new URL('../../', import.meta.url))
const backendRoot = join(repoRoot, 'backend')
const projectPython = join(
  repoRoot,
  '.venv',
  process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
)
const python = process.env.BACKEND_PYTHON || (existsSync(projectPython) ? projectPython : 'python')
const contractExport = `
import json
from app.main import app
from app.domain.constants import (
    DEFAULT_EXTRACTION_MODE,
    ExtractionMode,
    KnowledgeNodeType,
    KnowledgeRelationType,
    UserRole,
)
from app.domain.statuses import CandidateStatus, ExtractionTaskStatus, ResourceParseStatus
print(json.dumps({
    "openapi": app.openapi(),
    "frontend_vocabulary": {
        "knowledgeNodeTypes": [item.value for item in KnowledgeNodeType],
        "knowledgeRelationTypes": [item.value for item in KnowledgeRelationType],
        "extractionModes": [item.value for item in ExtractionMode],
        "defaultExtractionMode": DEFAULT_EXTRACTION_MODE.value,
        "roles": [item.value for item in UserRole],
        "candidateStatusValues": {item.name.lower(): item.value for item in CandidateStatus},
        "extractionTaskStatusValues": {item.name.lower(): item.value for item in ExtractionTaskStatus},
        "resourceParseStatusValues": {item.name.lower(): item.value for item in ResourceParseStatus},
    },
}))
`
const outputPath = new URL('../src/types/api.generated.ts', import.meta.url)
const backendVocabularyPath = new URL('../src/types/backendVocabulary.generated.ts', import.meta.url)
const isCheck = process.argv.includes('--check')

function normalize(source) {
  return source.replaceAll('\r\n', '\n').trimEnd() + '\n'
}

function readBackendContract() {
  const result = spawnSync(python, ['-c', contractExport], {
    cwd: backendRoot,
    env: {
      ...process.env,
      ENV: 'test',
      JWT_SECRET_KEY: 'openapi-generation-only-test-signing-key',
    },
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })

  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || result.stdout.trim() || `Python exited with status ${result.status}`)
  }

  return JSON.parse(result.stdout)
}

function generateBackendVocabulary(vocabulary) {
  return [
    '// Generated from backend domain vocabularies. Do not edit by hand.',
    `export const knowledgeNodeTypes = ${JSON.stringify(vocabulary.knowledgeNodeTypes, null, 2)} as const`,
    'export type KnowledgeNodeType = (typeof knowledgeNodeTypes)[number]',
    `export const knowledgeRelationTypes = ${JSON.stringify(vocabulary.knowledgeRelationTypes, null, 2)} as const`,
    'export type KnowledgeRelationType = (typeof knowledgeRelationTypes)[number]',
    `export const extractionModes = ${JSON.stringify(vocabulary.extractionModes, null, 2)} as const`,
    'export type ExtractionMode = (typeof extractionModes)[number]',
    `export const defaultExtractionMode = ${JSON.stringify(vocabulary.defaultExtractionMode)} satisfies ExtractionMode`,
    `export const roles = ${JSON.stringify(vocabulary.roles, null, 2)} as const`,
    `export const candidateStatusValues = ${JSON.stringify(vocabulary.candidateStatusValues, null, 2)} as const`,
    `export const extractionTaskStatusValues = ${JSON.stringify(vocabulary.extractionTaskStatusValues, null, 2)} as const`,
    `export const resourceParseStatusValues = ${JSON.stringify(vocabulary.resourceParseStatusValues, null, 2)} as const`,
    '',
  ].join('\n')
}

try {
  const backendContract = readBackendContract()
  const schema = await openapiTS(backendContract.openapi)
  const generated = normalize(astToString(schema))
  const generatedBackendVocabulary = normalize(generateBackendVocabulary(backendContract.frontend_vocabulary))

  if (isCheck) {
    const [current, currentBackendVocabulary] = await Promise.all([
      readFile(outputPath, 'utf8').then(normalize),
      readFile(backendVocabularyPath, 'utf8').then(normalize),
    ])
    if (current !== generated || currentBackendVocabulary !== generatedBackendVocabulary) {
      console.error('API types are out of date. Run `pnpm api:types` to regenerate them from the backend source.')
      process.exitCode = 1
    } else {
      console.log('Generated API types and backend vocabulary match the checked-out backend source.')
    }
  } else {
    await Promise.all([
      writeFile(outputPath, generated, 'utf8'),
      writeFile(backendVocabularyPath, generatedBackendVocabulary, 'utf8'),
    ])
    console.log(`Generated API types and backend vocabulary from ${backendRoot}`)
  }
} catch (error) {
  console.error(`Could not generate API types from the backend source using "${python}".`)
  console.error('Install the backend dependencies or set BACKEND_PYTHON to its Python interpreter.')
  console.error(error)
  process.exitCode = 1
}
