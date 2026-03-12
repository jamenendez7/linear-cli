import { Command } from "@cliffy/command"
import { addCommentToIssue, requireIssueIdentifier } from "../../utils/agent.ts"
import { ValidationError } from "../../utils/errors.ts"
import { handleCommandError, writeJson } from "../../utils/machine.ts"

export const commentCommand = new Command()
  .name("comment")
  .description("Add a comment with agent-friendly output")
  .arguments("[issueId:string] [message:string]")
  .option("-j, --json", "Output minimal JSON")
  .action(async ({ json }, issueId, message) => {
    try {
      const identifier = await requireIssueIdentifier(issueId)
      if (message == null) {
        throw new ValidationError(
          "Comment message is required",
          { suggestion: "Provide a comment message as the second argument." },
        )
      }

      const result = await addCommentToIssue(identifier, message)

      if (json) {
        writeJson(result)
        return
      }

      console.log(`${result.identifier}\t${result.commentId}`)
    } catch (error) {
      handleCommandError(error, {
        json,
        context: "Failed to add comment",
      })
    }
  })
