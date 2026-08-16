# local-llm

Local LLM service based on Ollama, exposed through a minimal HTTP API.

Designed to plug into the shared local microservice stack and route through Traefik.

## Goal

- Run a local LLM backend (Ollama)
- Expose stable API endpoints for apps (including Niki)
- Keep runtime configurable through environment variables
- Support full containerized execution in devcontainer workflows

## Architecture

- `ollama` container: model runtime and cache
- `api` container: Node.js HTTP wrapper around Ollama
- optional Traefik routing via `traefik-net`

## API Endpoints

- `GET /health`: service and Ollama reachability
- `GET /models`: list available local models
- `POST /generate`: text generation with configurable defaults
- `POST /chat`: chat completion with configurable defaults

## Quick Start

### Local tools mode

```sh
task install-tools
task serve
# in another terminal
task pull
task api-start
task api-check
```

### Full container mode

```sh
task stack-up
task stack-ps
task stack-logs
```

## Recommended Traefik Integration

To ensure everything is routed through the shared infra layer, connect this stack to `traefik-net` and add labels on the API service.

Example compose fragment:

```yaml
services:
  api:
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.local-llm.rule=Host(`local-llm.localhost`)"
      - "traefik.http.services.local-llm.loadbalancer.server.port=${LLM_API_PORT:-3100}"
    networks:
      - default
      - traefik-net

networks:
  traefik-net:
    name: traefik-net
    external: true
```

After this, endpoint becomes reachable through:

- `http://local-llm.localhost/health`

## Configuration

Copy `.env.example` to `.env` and tune:

- model: `LLM_DEFAULT_MODEL`
- generation params: context, temperature, top_p, seed, num_predict, think
- API port: `LLM_API_PORT`

## Key Tasks

```sh
task config      # effective generation config
task generate    # quick prompt against Ollama API
task bench       # compare model throughput
task status      # project state summary
task validate    # repository sanity checks
```

## LLM Ranking And Model Choice

This project is designed to compare local models and choose one default per use-case, not to lock into one model forever.

### Ranking dimensions

Use these dimensions to rank candidate models:

- quality: instruction following, factual consistency, formatting discipline
- latency: time to first useful answer and total response time
- throughput: tokens per second under your devcontainer constraints
- stability: repeatability with fixed seed and parameters
- footprint: RAM/VRAM pressure and startup/pull cost

### Practical process

1. Define your scenario set (short answers, long reasoning, code edits, summarization).
2. Run `task bench` on a fixed prompt set and fixed generation parameters.
3. Record objective metrics (eval tokens, tokens/s, total time).
4. Score subjective quality (readability, correctness, instruction fidelity).
5. Pick one default model for day-to-day usage and one fallback model.

### Suggested selection policy

- default model: best quality/latency balance for normal Niki workloads
- fast model: lower quality but very responsive, for quick iterations
- fallback model: robust behavior when default model degrades on a task

Keep choices explicit in `.env`:

```dotenv
LLM_DEFAULT_MODEL=ministral-3b:3b
LLM_BENCH_MODELS="ministral-3b:3b qwen3.5:4b"
```

### Decision checklist

- If answers are too shallow: increase model size before increasing temperature.
- If latency is too high: test a smaller model and reduce `LLM_NUM_PREDICT`.
- If outputs drift: keep `LLM_SEED` fixed and lower temperature.
- If context is truncated: increase `LLM_CONTEXT_SIZE` within machine limits.

## Related Repositories

- `Gildraen/infra`: Traefik shared entrypoint
- `Gildraen/Niki`: consumes local LLM capabilities
- `Gildraen/dx`: shared automation and devcontainer baseline
