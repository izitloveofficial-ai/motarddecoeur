#!/usr/bin/env bash
# Hook PreToolUse : demande une confirmation explicite avant toute action
# qui touche aux données de production ou aux secrets (.env).
# Voir AGENTS.md : aucune donnée, aucun compte ni média ne doit être écrasé.

input="$(cat)"
tool="$(printf '%s' "$input" | jq -r '.tool_name // empty')"
reason=""

case "$tool" in
  Bash)
    cmd="$(printf '%s' "$input" | jq -r '.tool_input.command // empty')"
    if printf '%s' "$cmd" | grep -Eq 'admin:provision|preinscriptions:migrate|scripts/provision-admin\.mjs|scripts/migrate-preinscriptions\.mjs'; then
      reason="Script opérateur qui écrit en production avec la clé service role."
    elif printf '%s' "$cmd" | grep -Eq 'supabase[[:space:]]+(db[[:space:]]+(reset|push)|functions[[:space:]]+deploy)'; then
      reason="Commande Supabase qui modifie la base ou les edge functions de production."
    elif printf '%s' "$cmd" | grep -Eq '(^|[[:space:]/"'"'"'=])\.env($|[[:space:]"'"'"';|&<>)]|\.local)'; then
      reason="La commande touche au fichier .env (secrets)."
    fi
    ;;
  Read|Edit|Write|MultiEdit|NotebookEdit)
    path="$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')"
    base="${path##*/}"
    if [ "$base" = ".env" ] || [ "$base" = ".env.local" ] || [ "$base" = ".dev.vars" ]; then
      reason="Accès au fichier de secrets $base."
    fi
    ;;
  mcp__*[Ss]upabase*__*)
    op="${tool##*__}"
    case "$op" in
      apply_migration|execute_sql|deploy_edge_function|create_edge_function_secret)
        reason="Outil MCP Supabase ($op) qui peut modifier la base ou les fonctions de production."
        ;;
      create_project|pause_project|restore_project|create_branch|delete_branch|merge_branch|reset_branch|rebase_branch)
        reason="Outil MCP Supabase ($op) qui modifie un projet ou une branche Supabase."
        ;;
    esac
    ;;
esac

if [ -n "$reason" ]; then
  jq -n --arg r "Garde-fou prod (AGENTS.md) : $reason Confirmation requise." \
    '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: $r}}'
fi
exit 0
