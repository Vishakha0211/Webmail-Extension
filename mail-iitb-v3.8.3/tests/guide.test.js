// Run: node tests/guide.test.js
// User guide (guide.js): help-question detection, and the chat prompt gets the
// guide only for questions about the extension itself.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

global.chrome = { storage: { local: { get(k, cb) { cb({}); }, set(v, cb) { if (cb) cb(); }, remove(k, cb) { if (cb) cb(); } } } };
// eslint-disable-next-line no-eval
eval(
  ["sensitive.js", "retrieval.js", "store.js", "guide.js", "context.js"]
    .map((file) => fs.readFileSync(path.join(__dirname, "..", "extension", file), "utf8"))
    .join("\n;\n") + "\n;globalThis.EXTENSION_GUIDE = EXTENSION_GUIDE;"
);
getMailWindowMeta = async () => ({ windowStart: "start", windowEnd: "end" });
getAttachmentTextCache = async () => ({});

const help = [
  "how do I add my API key?",
  "where do I get the LDAP token",
  "what can you do",
  "can you read pptx files?",
  "how many messages do you keep",
  "how to sync",
  "how does the daily summary work",
];
const mail = [
  "any deadlines this week?",
  "was the lab quiz postponed",
  "venue of the placement talk",
  "which mails have a pdf",
  "list all mails from moodle",
  "instructions for the endsem exam",
  "what is the meeting link for tomorrow",
];
help.forEach((q) => assert.ok(guideIsHelpQuestion(q), `help question missed: ${q}`));
mail.forEach((q) => assert.ok(!guideIsHelpQuestion(q), `mail question taken as help: ${q}`));

// Every section has a title and items; the text names the real buttons.
assert.ok(EXTENSION_GUIDE.length >= 6);
EXTENSION_GUIDE.forEach((s) => assert.ok(s.title && s.items.length));
const text = guideAsText();
["Summarize Mail", "Sync 15 days", "Save Key", "Inject into Reply Box", "Generate summary", "Check this Mail for Events"].forEach((label) =>
  assert.ok(text.includes(label), `guide should name "${label}"`)
);

// The popup must name the same buttons, so the guide stays true.
const popup = fs.readFileSync(path.join(__dirname, "..", "extension", "popup.html"), "utf8");
["Summarize Mail", "Sync 15 days", "Save Key", "Generate summary", "Check this Mail for Events", "id=\"help-section\"", "guide.js"].forEach((label) =>
  assert.ok(popup.includes(label), `popup.html should contain ${label}`)
);

(async () => {
  getMailWindowEmails = async () => [];
  const empty = await buildMailContext("how do I add my API key?");
  assert.ok(empty.systemText.includes("EXTENSION USER GUIDE"), "unsynced help question gets the guide");
  const emptyMail = await buildMailContext("any deadlines this week?");
  assert.ok(!emptyMail.systemText.includes("EXTENSION USER GUIDE"));

  const now = Date.now();
  getMailWindowEmails = async () => [
    { uid: 1, receivedAt: new Date(now - 3600000).toISOString(), senderName: "Prof A", senderEmail: "a@iitb.ac.in", subject: "Quiz", body: "Quiz on Friday." },
  ];
  const withHelp = await buildMailContext("what can you do");
  assert.ok(withHelp.systemText.includes("EXTENSION USER GUIDE") && withHelp.stats.usedGuide);
  const plain = await buildMailContext("when is the quiz");
  assert.ok(!plain.systemText.includes("EXTENSION USER GUIDE") && !plain.stats.usedGuide);
  console.log("guide: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
