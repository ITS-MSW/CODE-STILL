import type { DocEditorProps } from "@/components/screens/doc-editor";

const body = (opening: string, cancel: string) => `<p>Everything members need to know about working at Riverside. Changes for January are marked in the quote below.</p>
<blockquote><p>From January 4, the building opens at <span data-comment="c1">${opening}</span> instead of 7:30.</p></blockquote>
<h2>Getting in</h2>
<p>Badges work at the main door and the bike room from 7:00 to 22:00. Guests sign in at the front desk and get a day badge.</p>
<ul><li><p>Lost badge: tell the front desk, a new one is <span data-comment="c2">€15</span>.</p></li><li><p>After 22:00, call Karim on the night line.</p></li></ul>
<h2>Meeting rooms</h2>
<p>Book rooms in the app. Private office members get 10 hours a month, hot desk members get 4.</p>
<h3>Cancelling</h3>
<p>${cancel}</p>
<h2>Kitchen and quiet areas</h2>
<p>The Library is a quiet zone. Calls go in the phone booths on each floor.</p>
<h2>Before January 4</h2>
<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Update the door schedule</p></li><li data-type="taskItem" data-checked="false"><p>Tell the cleaning team about the earlier start</p></li><li data-type="taskItem" data-checked="false"><p>Send this page to all Riverside members</p></li></ul>`;

const today = body("7:00 on weekdays", "Cancel up to 2 hours before and the hours come back to you.");

/** The Riverside house rules, being updated for January. */
export const docEditor: Omit<DocEditorProps, "className"> = {
  access: [
    { name: "Inès Laurent", role: "Owner" },
    { name: "Karim Haddad", role: "Can edit" },
    { name: "Salma Idrissi", role: "Can edit" },
    { name: "Noah Berger", role: "Can comment" },
  ],
  comments: [
    {
      at: "2h",
      author: "Karim Haddad",
      id: "c1",
      replies: [{ at: "1h", author: "Inès Laurent", text: "Yes, the door schedule changes on the 3rd." }],
      text: "Is the bike room on the new hours too?",
    },
    { at: "35m", author: "Salma Idrissi", id: "c2", replies: [], text: "Finance raised badges to €20 last month." },
  ],
  content: today,
  editedAt: "4 min ago",
  me: "Inès Laurent",
  path: ["Riverside", "Guides"],
  status: "In review",
  title: "Riverside house rules",
  versions: [
    { at: "Today, 10:42", author: "Inès Laurent", content: today, id: "v3" },
    { at: "Yesterday, 17:05", author: "Karim Haddad", content: body("7:00", "Cancel up to 24 hours before and the hours come back to you."), id: "v2" },
    {
      at: "Dec 18, 09:30",
      author: "Inès Laurent",
      content: "<p>Everything members need to know about working at Riverside.</p><h2>Getting in</h2><p>Badges work at the main door from 7:30 to 22:00.</p><h2>Meeting rooms</h2><p>Book rooms in the app.</p>",
      id: "v1",
    },
  ],
  viewers: ["Karim Haddad", "Salma Idrissi"],
};
