import type { DocEditorProps } from "@/components/screens/doc-editor";

/** The Riverside house rules, being updated for January. */
export const docEditor: Omit<DocEditorProps, "className"> = {
  author: "Inès Laurent",
  content: `<p>Everything members need to know about working at Riverside. Changes for January are marked in the quote below.</p>
<blockquote><p>From January 4, the building opens at 7:00 on weekdays instead of 7:30.</p></blockquote>
<h2>Getting in</h2>
<p>Badges work at the main door and the bike room from 7:00 to 22:00. Guests sign in at the front desk and get a day badge.</p>
<ul><li>Lost badge: tell the front desk, a new one is €15.</li><li>After 22:00, call Karim on the night line.</li></ul>
<h2>Meeting rooms</h2>
<p>Book rooms in the app. Private office members get 10 hours a month, hot desk members get 4.</p>
<h3>Cancelling</h3>
<p>Cancel up to 2 hours before and the hours come back to you.</p>
<h2>Kitchen and quiet areas</h2>
<p>The Library is a quiet zone. Calls go in the phone booths on each floor.</p>
<p></p>`,
  editedAt: "edited 4 min ago",
  title: "Riverside house rules",
};
