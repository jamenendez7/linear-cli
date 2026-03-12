import { Command } from "@cliffy/command"
import { moveIssueToStatus, requireIssueIdentifier } from "../../utils/agent.ts"
import { ValidationError } from "../../utils/errors.ts"
import { handleCommandError, writeJson } from "../../utils/machine.ts"

export const moveCommand = new Command()
  .name("move")
  .description("Move an issue to an exact workflow status")
  .arguments("[issueId:string] [status:string]")
  .option("-j, --json", "Output minimal JSON")
  .action(async ({ json }, issueId, status) => {
    try {
      const identifier = await requireIssueIdentifier(issueId)
      if (!status) {
        throw new ValidationError(
          "Status is required",
          { suggestion: "Provide an exact workflow status name." },
        )
      }

      const issue = await moveIssueToStatus(identifier, status)

      if (json) {
        writeJson(issue)
        return
      }

      console.log(`${issue.identifier}\t${issue.status}`)
    } catch (error) {
      handleCommandError(error, {
        json,
        context: "Failed to move issue",
      })
    }
  })
