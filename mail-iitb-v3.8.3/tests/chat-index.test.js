// Run: node tests/chat-index.test.js
// Chat mail index (context.js): compact lines, mails sent in full not repeated,
// capped for normal questions, complete for "list all" questions, time range.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

global.chrome = { storage: { local: { get(k, cb) { cb({}); }, set(v, cb) { if (cb) cb(); }, remove(k, cb) { if (cb) cb(); } } } };
// eslint-disable-next-line no-eval
eval(
  ["sensitive.js", "retrieval.js", "store.js", "context.js"]
    .map((file) => fs.readFileSync(path.join(__dirname, "..", "extension", file), "utf8"))
    .join("\n;\n")
);

const now = new Date();
const mails = [];
for (let i = 0; i < 400; i++) {
  const when = new Date(now.getTime() - (i / 400) * 14 * 86400000);
  mails.push({
    uid: 9000 + i,
    receivedAt: when.toISOString(),
    senderName: i % 2 ? "Moodle CS101" : "Prof A. Sharma",
    senderEmail: i % 2 ? "moodle@iitb.ac.in" : "sharma@iitb.ac.in",
    subject: `Notice number ${i} about the course schedule and other long subject words`,
    body: "General course notice.",
    isRead: i % 3 !== 0,
    attachments: i === 0 ? ["notes.PDF", "room.png", "more.pdf"] : [],
  });
}
getMailWindowEmails = async () => mails;
getMailWindowMeta = async () => ({ windowStart: "start", windowEnd: "end" });
getAttachmentTextCache = async () => ({});

const indexIds = (text) => {
  const part = text.slice(text.indexOf("MAIL WINDOW INDEX"), text.indexOf("FULL TEXT OF"));
  return (part.match(/^\[E(\d+)\] /gm) || []).map((s) => Number(s.slice(2, -2)));
};
const fullIds = (text) =>
  (text.slice(text.indexOf("FULL TEXT OF")).match(/^\[E(\d+)\]$/gm) || []).map((s) => Number(s.slice(2, -1)));

(async () => {
  // Line format.
  const line = chatIndexLine(mails[0], 1, true);
  assert.ok(/^\[E1\] \d{1,2}[A-Z][a-z]{2} \d\d:\d\d · Prof A\. Sharma F · /.test(line), line);
  assert.ok(line.endsWith(" · U A · pdf,png"), line);
  assert.ok(line.includes("…"), "long subject clipped");
  assert.ok(line.length < 110, `line is short (${line.length})`);

  // Normal question: capped, full mails not repeated.
  const normal = await buildMailContext("when is the next class?", {});
  const ids = indexIds(normal.systemText);
  const full = fullIds(normal.systemText);
  assert.strictEqual(ids.length, 150, "index capped at CHAT_INDEX_MAX_LINES");
  assert.ok(normal.stats.indexCapped);
  assert.ok(full.length > 0, "some mails in full");
  assert.ok(full.every((id) => !ids.includes(id)), "full mails not repeated in the index");
  assert.ok(normal.systemText.includes("lists only 150 of"), "model told the list is partial");
  assert.ok(ids.every((id, i) => i === 0 || id > ids[i - 1]), "index stays newest first");

  // List question: every mail (except those in full).
  const list = await buildMailContext("list all mails from Moodle", {});
  assert.strictEqual(indexIds(list.systemText).length + fullIds(list.systemText).length, mails.length);
  assert.ok(!list.stats.indexCapped);

  // Time range: only mails received yesterday.
  const y = await buildMailContext("what came yesterday?", {});
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  indexIds(y.systemText).forEach((id) => {
    const got = new Date(mails[id - 1].receivedAt);
    assert.strictEqual(new Date(got.getFullYear(), got.getMonth(), got.getDate()).getTime(), yesterday.getTime());
  });
  assert.ok(y.systemText.includes("match the question's time range"));

  // Count / complete-list wording gets the full index.
  [
    "list all mails from Moodle", "how many mails from placement cell?", "number of mails from Prof Rao",
    "no. of unread mails", "total quizzes this month", "count the assignments", "give me a breakdown by sender",
    "show the rest", "which mails mention the fest?", "everything from the hostel office",
    "kitne mails aaye aaj?", "sab deadlines batao", "saare quiz dikhao", "baaki dikhao",
    "मुझे कितने मेल आए?", "सभी डेडलाइन बताओ",
  ].forEach((q) => assert.ok(chatIsListQuestion(q), `list question: ${q}`));
  ["when is the CS101 quiz?", "where is the talk by Dr Rao?", "what did Rahul ask me?", "quiz kab hai?"]
    .forEach((q) => assert.ok(!chatIsListQuestion(q), `normal question: ${q}`));
  const counted = await buildMailContext("kitne mails aaye Moodle se?", {});
  assert.ok(!counted.stats.indexCapped, "Hinglish count question gets the full index");

  console.log("chat-index: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
