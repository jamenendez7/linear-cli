import { Command } from "@cliffy/command"
import { getMinimalIssue, requireIssueIdentifier } from "../../utils/agent.ts"
import { handleCommandError, writeJson } from "../../utils/machine.ts"

export const getCommand = new Command()
  .name("get")
  .description("Get a single issue with agent-friendly output")
  .arguments("[issueId:string]")
  .option("-j, --json", "Output minimal JSON")
  .action(async ({ json }, issueId) => {
    try {
      const identifier = await requireIssueIdentifier(issueId)
      const issue = await getMinimalIssue(identifier)

      if (json) {
        writeJson(issue)
        return
      }

      console.log(`${issue.identifier}\t${issue.status}\t${issue.title}`)
    } catch (error) {
      handleCommandError(error, {
        json,
        context: "Failed to get issue",
      })
    }
  })
