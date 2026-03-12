import { Command } from "@cliffy/command"
import { listIssuesByStatus, requireTeamKey } from "../../utils/agent.ts"
import { ValidationError } from "../../utils/errors.ts"
import { handleCommandError, writeJson } from "../../utils/machine.ts"

export const listCommand = new Command()
  .name("list")
  .description(
    "List issues by exact workflow status with agent-friendly output",
  )
  .option("--status <status:string>", "Exact workflow status name")
  .option("--team <team:string>", "Team key")
  .option("--limit <limit:number>", "Maximum number of issues to fetch", {
    default: 50,
  })
  .option("-j, --json", "Output minimal JSON")
  .action(async ({ status, team, limit, json }) => {
    try {
      if (!status) {
        throw new ValidationError(
          "--status is required",
          { suggestion: "Provide an exact workflow status name." },
        )
      }

      if (limit != null && limit < 0) {
        throw new ValidationError(
          "--limit must be zero or greater",
        )
      }

      const teamKey = requireTeamKey(team)
      const issues = await listIssuesByStatus(
        teamKey,
        status,
        limit === 0 ? undefined : limit,
      )

      if (json) {
        writeJson({
          status,
          count: issues.length,
          issues,
        })
        return
      }

      if (issues.length === 0) {
        console.log("No issues found.")
        return
      }

      for (const issue of issues) {
        console.log(`${issue.identifier}\t${issue.status}\t${issue.title}`)
      }
    } catch (error) {
      handleCommandError(error, {
        json,
        context: "Failed to list issues",
      })
    }
  })
