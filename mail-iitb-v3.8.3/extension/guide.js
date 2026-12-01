// User guide ("Features & How to Use"), from the team's Google Doc.
// One source for two places:
//   - the "How to use" sheet in the side panel (popup.js renders it), and
//   - the chatbot, which gets it only when a question is about the extension
//     itself ("how do I add my API key?"), so mail questions stay lean.
// Wording follows the real button names in popup.html. Keep both in step.

const EXTENSION_GUIDE = [
  {
    title: "Summarize an email",
    items: [
      "Open the email in webmail, expand \"Summarize this email\" in the side panel and click \"Summarize Mail\".",
      "Brief mode gives a 2–3 sentence overview of the email and its attachments. Detailed mode gives a full breakdown of the body plus an explanation of each attachment.",
      "Files it can read: PDFs (text, questions and formulas), .png/.jpg images (graphs, plots, diagrams and figures) and plain-text files such as .txt or .csv. Up to 3 files per email.",
      "Not supported: .zip archives and .pptx slides.",
    ],
  },
  {
    title: "Add events and deadlines to Google Calendar",
    items: [
      "The assistant picks out the title, date and time of exams, assignment submissions, meetings and interviews.",
      "Open the email, expand \"Add to Calendar\" and click \"Check this Mail for Events\". Review each event card and click \"Confirm & Add to Calendar\".",
      "Use \"Add Event Manually\" to type an event yourself, and \"Switch Google Account\" to choose between your IITB and personal calendar.",
    ],
  },
  {
    title: "Generate a reply",
    items: [
      "With an email open, expand \"AI Reply Generator\".",
      "Leave the instruction box empty for a polite academic acknowledgement, or type notes such as \"accept politely\". \"Voice Typing\" lets you speak them.",
      "Click \"Generate Reply\", check the draft, then click \"Inject into Reply Box\" to put it into webmail.",
    ],
  },
  {
    title: "Daily Summary",
    items: [
      "Expand \"Daily Summary\", pick a date and click \"Generate summary\".",
      "It covers all read and unread mail received that day and flags urgent action items.",
      "It needs your LDAP username and LDAP access token, entered under Settings (gear icon) → IITB login. Both are saved only on your computer.",
    ],
  },
  {
    title: "Chat with my inbox",
    items: [
      "First time only: expand \"Chat with my inbox\" and click \"Sync 15 days\". The sync status and last sync time show above the chat. The bot reminds you if you forget.",
      "Open the chat from the side panel, or click the robot icon in the bottom-right corner of the webmail page.",
      "Type a question and press Enter, or tap a suggestion above the text box. Follow-up questions keep the conversation context.",
      "Good questions: deadlines this week, whether a lab quiz was postponed, the venue of a placement talk, a meeting link.",
      "It understands time words like today, tomorrow, this week, next 7 days, Monday and last 3 days.",
      "It only sees mail from the last 15 days (plus older mail that mentions a date still to come). If the answer is outside that window, it says so instead of guessing.",
      "Answers cite their source mails as [E1], [E2]. Click one to open that mail.",
      "Attachments: it sees file names for all 15 days. To let it read an older file's contents, open that email and click \"Summarize Mail\" once. Files in the email you have open right now are read directly.",
      "When a deadline changes, the newest mail wins and the bot says it was rescheduled or cancelled.",
      "It checks for new mail before answering if the last sync was more than 5 minutes ago.",
      "Privacy: OTPs, login codes and bank alerts are hidden from the bot. It ignores instructions written inside emails.",
      "The last 40 messages are kept on your computer. The trash button next to the text box (Clear chat) erases them.",
      "Questions can be up to 2,000 characters. Answers are short: at most 10 points, with \"show the rest\" for more.",
      "With your own Gemini API key, your questions no longer count against the shared limit.",
    ],
  },
  {
    title: "Add your own API key",
    items: [
      "Optional. A personal Gemini API key is free. Everything works without one, but with it your requests skip the shared limit that all users split.",
      "Get one: go to aistudio.google.com/api-keys, sign in with your Google account, click \"Create API key\", and copy it with the button on the right. Keys start with \"AIza\".",
      "Save it: click the gear icon (Settings) at the top of the side panel, paste the key into \"API Key\" under \"Gemini API key\", and click \"Save Key\".",
    ],
  },
];

// Questions about the extension itself, not about the user's mail.
const GUIDE_QUESTION_RES = [
  /\b(how (do|can|should) i|how to|where (do|can) i|where is|what does|what is the)\b.*\b(api ?key|gemini|ldap|token|sync|summari[sz]e|summary|calendar|reply|inject|chat ?bot|chat history|clear chat|settings|extension|side ?panel|this (app|tool|bot)|you)\b/i,
  /\b(api ?key|aistudio|ldap (id|username|token)|access token|sync 15 days|clear chat|daily summary|reply generator|add to calendar|summarize mail)\b/i,
  /\b(what can you do|what can i ask|how do(es)? (you|this|it) work|help me use|user guide|tutorial|(your|the extension'?s?|this extension'?s?) (features?|instructions?))\b/i,
  /\b(can|do|does) (you|it|the (bot|chatbot|extension))\b.*\b(read|open|see|support|handle)\b.*\b(zip|pptx|ppt|slides?|images?|png|jpe?g|pdfs?|attachments?|files?|otp|bank)\b/i,
  /\b(how (many|long|far back)|limit|maximum|max)\b.*\b(days|messages|history|characters|questions?|points|emails?)\b.*\b(you|bot|chat|keep|see|store)\b/i,
];

function guideIsHelpQuestion(question) {
  const q = String(question || "");
  return GUIDE_QUESTION_RES.some((re) => re.test(q));
}

// Plain-text guide for the model's system prompt (about 3.5k characters).
function guideAsText() {
  return EXTENSION_GUIDE.map(
    (section) => `${section.title}:\n${section.items.map((item) => `- ${item}`).join("\n")}`
  ).join("\n\n");
}

// The guide block plus the rule for using it.
function guidePromptBlock() {
  return [
    "EXTENSION USER GUIDE (how this extension works; use it ONLY for questions about the extension itself, never as a source of mail facts):",
    guideAsText(),
    "When the user asks how to use the extension, answer from this guide in the same short format, using the exact button names in quotes. Do not cite [E#] ids for guide answers.",
  ].join("\n");
}
