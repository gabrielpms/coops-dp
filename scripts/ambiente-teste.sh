#!/usr/bin/env bash
# Sobe um banco PostgreSQL local e descartável, com as tabelas do projeto, para testar a plataforma sem tocar em produção.
# Uso:  source scripts/ambiente-teste.sh   (exporta DATABASE_URL, SESSION_SECRET, APP_URL e S3_* no shell atual)
#       npx next dev -p 3000               (depois, no mesmo shell)
# Porta do banco: COOPS_PG_PORT (padrão 54329). Para apagar tudo: scripts/ambiente-teste.sh parar
_coops_ambiente() {
  local dir="${COOPS_PG_DIR:-/tmp/coops-pg-teste}" porta="${COOPS_PG_PORT:-54329}" bin como=()
  bin="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
  [ -n "$bin" ] || bin="$(dirname "$(command -v initdb 2>/dev/null)" 2>/dev/null)"
  [ -x "$bin/initdb" ] || { echo "PostgreSQL não encontrado nesta máquina." >&2; return 1; }
  # O PostgreSQL não roda como root: na nuvem, usa o usuário postgres.
  [ "$(id -u)" = 0 ] && como=(runuser -u postgres --)

  if [ "${1:-}" = parar ]; then
    [ -f "$dir/PG_VERSION" ] || { echo "Nenhum banco de teste em $dir."; return 0; }
    (cd / && "${como[@]}" "$bin/pg_ctl" -D "$dir" -m immediate stop >/dev/null 2>&1)
    rm -rf "$dir"; echo "Banco de teste apagado."; return 0
  fi

  if [ ! -f "$dir/PG_VERSION" ]; then
    (cd / && "${como[@]}" "$bin/initdb" -D "$dir" -U coops -A trust -E UTF8 >/dev/null) || return 1
  fi
  if ! (cd / && "${como[@]}" "$bin/pg_ctl" -D "$dir" status >/dev/null 2>&1); then
    (cd / && "${como[@]}" "$bin/pg_ctl" -D "$dir" -w -l "$dir/servidor.log" -o "-p $porta -k /tmp -c listen_addresses=127.0.0.1" start >/dev/null) || return 1
  fi
  export DATABASE_URL="postgresql://coops@127.0.0.1:$porta/postgres"
  export SESSION_SECRET="segredo-so-para-teste-local-1234567890"
  export APP_URL="${APP_URL:-http://localhost:3000}"
  export COOPS_EQUIPE="${COOPS_EQUIPE:-equipe@coops.test}"
  # Anexos: os roteiros mcp-flow e iniciativas-ic sobem um armazenamento falso nesta porta. Fora deles, enviar anexo falha.
  export S3_ENDPOINT="http://127.0.0.1:${S3_PORT:-3199}" S3_BUCKET="coops-teste" S3_ACCESS_KEY_ID="teste" S3_SECRET_ACCESS_KEY="teste"
  npx prisma db push >/dev/null || { echo "prisma db push falhou no banco de teste." >&2; return 1; }
  echo "Banco de teste pronto em $DATABASE_URL"
}
_coops_ambiente "$@"
