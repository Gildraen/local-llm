#!/usr/bin/env node
// local-llm — HTTP API wrapper around Ollama
// Exposes a minimal REST interface with configurable defaults.
//
// Endpoints:
//   GET  /health      — check Ollama reachability
//   GET  /models      — list available local models
//   POST /generate    — generate (stream: false), merges request body with env defaults
//   POST /chat        — chat (stream: false), merges request body with env defaults

import http from 'http'

// ---------------------------------------------------------------------------
// Config from environment
// ---------------------------------------------------------------------------
const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434'
const PORT = parseInt(process.env.LLM_API_PORT || '3100', 10)
const DEFAULT_MODEL = process.env.LLM_DEFAULT_MODEL || 'ministral-3b:3b'
const DEFAULT_CTX = parseInt(process.env.LLM_CONTEXT_SIZE || '4096', 10)
const DEFAULT_TEMP = parseFloat(process.env.LLM_TEMPERATURE || '0.2')
const DEFAULT_TOP_P = parseFloat(process.env.LLM_TOP_P || '0.9')
const DEFAULT_SEED = parseInt(process.env.LLM_SEED || '42', 10)
const DEFAULT_NUM_PREDICT = parseInt(process.env.LLM_NUM_PREDICT || '256', 10)
const DEFAULT_THINK = (process.env.LLM_THINK || 'false') === 'true'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const ollamaUrl = (path) => {
  const base = OLLAMA_HOST.replace(/\/$/, '')
  return new URL(base + path)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')) }
      catch { reject(new Error('Invalid JSON body')) }
    })
    req.on('error', reject)
  })
}

function ollamaRequest(path, method, body) {
  return new Promise((resolve, reject) => {
    const url = ollamaUrl(path)
    const data = body ? JSON.stringify(body) : null
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    }
    const req = http.request(options, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString()) }) }
        catch { reject(new Error('Ollama response is not valid JSON')) }
      })
    })
    req.on('error', reject)
    if (data) req.write(data)
    req.end()
  })
}

function send(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload),
  })
  res.end(payload)
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------
async function handleHealth(res) {
  try {
    const r = await ollamaRequest('/api/tags', 'GET')
    send(res, 200, { status: 'ok', ollama: r.status === 200 ? 'up' : 'degraded' })
  } catch {
    send(res, 502, { status: 'error', ollama: 'unreachable' })
  }
}

async function handleModels(res) {
  const r = await ollamaRequest('/api/tags', 'GET')
  send(res, r.status, r.body)
}

async function handleGenerate(req, res) {
  const body = await readBody(req)
  const payload = {
    model: body.model || DEFAULT_MODEL,
    prompt: body.prompt || '',
    stream: false,
    think: body.think ?? DEFAULT_THINK,
    options: {
      temperature: body.temperature ?? DEFAULT_TEMP,
      top_p: body.top_p ?? DEFAULT_TOP_P,
      seed: body.seed ?? DEFAULT_SEED,
      num_ctx: body.num_ctx ?? DEFAULT_CTX,
      num_predict: body.num_predict ?? DEFAULT_NUM_PREDICT,
    },
  }
  if (body.system) payload.system = body.system
  const r = await ollamaRequest('/api/generate', 'POST', payload)
  send(res, r.status, r.body)
}

async function handleChat(req, res) {
  const body = await readBody(req)
  const payload = {
    model: body.model || DEFAULT_MODEL,
    messages: body.messages || [],
    stream: false,
    think: body.think ?? DEFAULT_THINK,
    options: {
      temperature: body.temperature ?? DEFAULT_TEMP,
      top_p: body.top_p ?? DEFAULT_TOP_P,
      seed: body.seed ?? DEFAULT_SEED,
      num_ctx: body.num_ctx ?? DEFAULT_CTX,
      num_predict: body.num_predict ?? DEFAULT_NUM_PREDICT,
    },
  }
  if (body.system) payload.system = body.system
  const r = await ollamaRequest('/api/chat', 'POST', payload)
  send(res, r.status, r.body)
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const { method, url } = req
  try {
    if (method === 'GET' && url === '/health') return await handleHealth(res)
    if (method === 'GET' && url === '/models') return await handleModels(res)
    if (method === 'POST' && url === '/generate') return await handleGenerate(req, res)
    if (method === 'POST' && url === '/chat') return await handleChat(req, res)
    send(res, 404, { error: 'Not found', available: ['GET /health', 'GET /models', 'POST /generate', 'POST /chat'] })
  } catch (err) {
    send(res, 500, { error: err.message })
  }
})

server.listen(PORT, () => {
  console.log(`local-llm API listening on http://0.0.0.0:${PORT}`)
  console.log(`  ollama: ${OLLAMA_HOST}`)
  console.log(`  model:  ${DEFAULT_MODEL}`)
})
