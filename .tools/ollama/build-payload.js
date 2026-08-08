#!/usr/bin/env node
// Builds an Ollama /api/generate payload from environment variables.
//
// Required env vars: MODEL, PROMPT, THINK, TEMP, TOP_P, SEED, CTX, NUM_PREDICT
// Optional env vars: SYSTEM (system prompt)

const e = process.env;

const REQUIRED_ENV_VARS = [
    'MODEL',
    'PROMPT',
    'THINK',
    'TEMP',
    'TOP_P',
    'SEED',
    'CTX',
    'NUM_PREDICT',
];

function fail(message) {
    console.error(message);
    process.exit(1);
}

for (const key of REQUIRED_ENV_VARS) {
    if (!e[key]) {
        fail(`Missing required env var: ${key}`);
    }
}

if (e.THINK !== 'true' && e.THINK !== 'false') {
    fail('THINK must be "true" or "false"');
}

function parseNumber(name) {
    const value = Number(e[name]);
    if (!Number.isFinite(value)) {
        fail(`${name} must be a finite number`);
    }
    return value;
}

const payload = {
    model: e.MODEL,
    prompt: e.PROMPT,
    stream: false,
    think: e.THINK === 'true',
    options: {
        temperature: parseNumber('TEMP'),
        top_p: parseNumber('TOP_P'),
        seed: parseNumber('SEED'),
        num_ctx: parseNumber('CTX'),
        num_predict: parseNumber('NUM_PREDICT'),
    },
};

if (e.SYSTEM) payload.system = e.SYSTEM;

console.log(JSON.stringify(payload));
