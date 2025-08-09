import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

type PolicyRow = {
  schema: string
  table: string
  polname: string
  polcmd: string
  using: string | null
  with_check: string | null
  roles: string[] | null
}

export async function GET() {
  try {
    const sql = neon(process.env.POSTGRES_URL as string)

    // 1) Which tables have RLS turned on?
    const rlsTables = await sql /* sql */`
      select
        n.nspname as schema,
        c.relname as table,
        c.relrowsecurity as rls_enabled,
        c.relforcerowsecurity as rls_forced
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where c.relkind = 'r'
        and n.nspname not in ('pg_catalog', 'information_schema')
      order by n.nspname, c.relname;
    `

    // 2) All policies for those tables
    const policies = await sql<PolicyRow> /* sql */`
      select
        n.nspname as schema,
        c.relname as table,
        pol.polname,
        pol.polcmd,
        pg_get_expr(pol.polqual, pol.polrelid)  as using,
        pg_get_expr(pol.polwithcheck, pol.polrelid) as with_check,
        array(select rolname from pg_roles where oid = any(pol.polroles)) as roles
      from pg_policy pol
      join pg_class c on c.oid = pol.polrelid
      join pg_namespace n on n.oid = c.relnamespace
      order by n.nspname, c.relname, pol.polname;
    `

    // 3) Heuristics for common failures
    const findings: string[] = []
    const policyMap = new Map<string, PolicyRow[]>()
    for (const p of policies) {
      const key = `${p.schema}.${p.table}`
      const arr = policyMap.get(key) || []
      arr.push(p)
      policyMap.set(key, arr)
    }

    const tablesToCheck = ["public.user_profiles", "public.clients", "public.appointments"]
    for (const key of tablesToCheck) {
      const arr = policyMap.get(key) || []
      const hasSelect = arr.some((p) => p.polcmd === "r" || p.polcmd === "ALL" || p.polcmd === "all")
      if (!hasSelect) findings.push(`Missing SELECT policy on ${key}`)
      const hasAuthRole = arr.some((p) => (p.roles || []).includes("authenticated"))
      if (!hasAuthRole) findings.push(`No policy grants access to role "authenticated" on ${key}`)
      const dangerousRecursion = arr.some(
        (p) =>
          (p.using || "").toLowerCase().includes("user_profiles") ||
          (p.with_check || "").toLowerCase().includes("user_profiles"),
      )
      if (dangerousRecursion) findings.push(`Possible recursive reference to user_profiles inside policy on ${key}`)
    }

    const success = findings.length === 0

    return NextResponse.json({
      success,
      policies,
      rlsTables,
      findings,
      policies_active: policies.length > 0,
      recommendations: success
        ? ["RLS looks healthy for checked tables. If specific queries fail, capture the SQL and test with EXPLAIN."]
        : [
            ...findings,
            'Ensure user_profiles has a simple SELECT policy: id = auth.uid() for role "authenticated".',
            "Avoid calling functions that read the same table from inside USING/WITH CHECK expressions.",
          ],
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        policies: [],
        rlsTables: [],
        findings: ["Failed to inspect policies"],
      },
      { status: 500 },
    )
  }
}
