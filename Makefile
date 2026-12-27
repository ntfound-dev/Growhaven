.DEFAULT_GOAL := help
.PHONY: help install fe fe-stellar be api sc sc-v015 dev redis build check test test-fe test-be test-api test-sc test-sc-runtime test-sc-unified-runtime test-be-integration test-api-integration check-docs

help:
	@printf '%s\n' 'make install              Install Node dependencies' 'make fe                   Frontend (4173)' 'make fe-stellar           Stellar Testnet frontend from dist (4173)' 'make be / make api        Local backend/API (4174; requires Redis)' 'make dev                  Frontend + API on the same port (4173)' 'make redis                Disposable loopback Redis (6379)' 'make sc                   Local Unified V0.1.6 node (26669)' 'make sc-v015              Previous V0.1.5 local node (26669)' 'make test                 All JavaScript suites' 'make test-fe              Frontend tests' 'make test-be              Backend tests' 'make test-api             API tests' 'make test-sc              Contract checks and native Gno tests' 'make test-sc-runtime      Signed V0.1.5 onboarding tests' 'make test-sc-unified-runtime Signed Unified V0.1.6 tests' 'make test-be-integration  Backend with local Redis' 'make test-api-integration API with local Redis' 'make build                Production frontend build' 'make check                Source, lint and JavaScript tests' 'make check-docs           Gno API documentation checks'

install:
	npm ci

fe:
	node --env-file-if-exists=.env tools/script/frontend/serve.mjs

fe-stellar:
	@if [ ! -d node_modules ]; then npm ci; fi
	@if [ ! -d packages/wallet/stellar/node_modules ]; then npm ci --prefix packages/wallet/stellar --ignore-scripts --no-audit --no-fund; fi
	npm run build -- --stellar
	GROWHAVEN_SERVE_DIST=1 node --env-file-if-exists=.env tools/script/frontend/serve.mjs

be:
	node --env-file-if-exists=.env tools/script/backend/serve.mjs

api: be

dev:
	GROWHAVEN_LOCAL_API=1 node --env-file-if-exists=.env tools/script/frontend/serve.mjs

redis:
	redis-server --bind 127.0.0.1 --port 6379 --save '' --appendonly no --daemonize no --protected-mode yes

sc:
	bash tools/script/contracts/local.sh run

sc-v015:
	bash tools/script/contracts/local.sh run-v015

build:
	npm run build

check:
	npm run check

test:
	npm test

test-fe:
	npm run test:frontend

test-be:
	npm run test:backend

test-api:
	npm run test:api

test-sc:
	npm run test:contracts
	bash tools/script/contracts/local.sh test

test-sc-runtime:
	bash tools/script/contracts/local.sh runtime

test-sc-unified-runtime:
	bash tools/script/contracts/local.sh runtime-unified

test-be-integration:
	npm run test:backend:integration

test-api-integration:
	npm run test:api:integration

check-docs:
	python3 -m unittest discover -s tools/tests/docs -p 'test_*.py'
	python3 tools/script/docs/validate.py
