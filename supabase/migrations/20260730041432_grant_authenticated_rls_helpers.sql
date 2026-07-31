-- These predicates are referenced by authenticated RLS policies. PostgreSQL evaluates
-- policy expressions as the querying role, so that role needs narrowly scoped access to
-- resolve and execute the predicates.
--
-- The private schema is not listed in api.schemas, so these functions are not exposed as
-- Data API RPC endpoints. They also keep their fixed empty search_path from the initial
-- migration to prevent SECURITY DEFINER search-path injection.
grant usage on schema private to authenticated;

grant execute on function private.is_active_member(uuid, uuid) to authenticated;
grant execute on function private.has_archive(uuid, uuid) to authenticated;
grant execute on function private.workspace_is_writable(uuid) to authenticated;
