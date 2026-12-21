// Extract only explicit requirements for the in-browser guide. Keep the
// qualifier (e.g. a threshold or group) together with the rule it limits.
export function trialRules(text: string) {
  const statements = text.split(/(?:[.!?;](?:\s+|$)|\n+)/).map(line => line.trim()).filter(Boolean);
  const required = statements.filter(line =>
    /\b(?:must|shall|need to keep|required|mandatory|cannot|can't|may not|never|only allowed|do not|always keep|preserve|keep the|without skipping)\b/i.test(line));
  const reviewPattern = /\b(?:second|2nd|dual|two[- ](?:person|step|stage)|two independent|two separate|two|2)\s+(?:review|approval|sign[ -]?off|reviewers?|approvers?|approvals?)\b/i;
  const review = statements.find(line => reviewPattern.test(line)
    && !/\b(?:remove|drop|eliminate|no longer|unless|skip|cancel|waive|without|no|don't require|do not require)\b/i.test(
      line.replace(/(?:never|cannot|must not|do not|can't|without) (?:remov|drop|skip|waiv)\w*/gi, "")));
  const suffix = review?.split(reviewPattern)[1]?.trim();
  const scope = suffix?.match(/^(?:for|on|when|if|above|over)\s+[^!?]{2,80}$/i)?.[0]
    ?? review?.match(/^(?:for|when|if)\s+[^,]{2,80}(?=,)/i)?.[0].toLowerCase();
  const applies = scope ? " " + scope : "";
  const critical = review ? {
    title: "Keep the second review",
    detail: "Require both reviews" + applies + ". A backup can take an absent reviewer’s place but cannot sign for both.",
    criterion: "Keep the second review" + applies + ". The request stays pending after one approval. Only a second reviewer can release it.",
    exception: "If a reviewer is away, use an authorized backup. A single reviewer cannot complete both reviews.",
    measure: "Count cases that bypass the required second review. Stop the trial if even one gets through.",
  } : undefined;
  const other = [...new Set(required.filter(s => s !== review && s.length <= 202))].slice(0, 2);
  return { critical, other };
}
