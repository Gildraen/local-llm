# local-llm — Guide agent de developpement

Service local Ollama expose via une API HTTP minimale.
Concu pour s'integrer dans une architecture microservice locale — utilisable par Niki ou tout autre client.

## Distinction fondamentale

- `.agents/` : instructions pour les agents qui travaillent sur ce repository.
- `api/`, `.tools/`, `Taskfile.yml` : implementation du service.

## Structure

| Chemin | Role |
|---|---|
| `api/server.js` | HTTP API wrapper (Node.js, zero dependance) |
| `.tools/ollama/` | Installation et invocation Ollama |
| `.tools/mcp-server-github/` | MCP GitHub server |
| `.bin/mcp-run` | Dispatcher MCP |
| `.devcontainer/` | Environnement reproductible |
| `Taskfile.yml` | Taches de dev et d'exploitation |
| `renovate.json` | Mises a jour automatiques des versions |

## Commandes essentielles

```sh
task install-tools   # installe Ollama + MCP server
task serve           # demarre Ollama
task pull            # pull le modele par defaut
task generate        # prompt rapide via API
task api-start       # demarre le wrapper HTTP
task api-check       # verifie que l'API repond
task status          # etat du projet
task validate        # verifie les bits executables
```

## Endpoints de l'API

| Methode | Chemin | Description |
|---|---|---|
| GET | `/health` | Etat du service et d'Ollama |
| GET | `/models` | Modeles disponibles localement |
| POST | `/generate` | Generation texte avec defaults configurables |
| POST | `/chat` | Chat avec defaults configurables |

Variables d'environnement: copier `.env.example` vers `.env` et ajuster.

## Regles de contribution

- Git et workflow : `.agents/rules/git.md`
