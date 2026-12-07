import type { NoteDeck } from "./notes";

export const escapeNoteHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );

/** A portable, offline slide deck. User/model text is never treated as HTML. */
export function notesHtml(deck: NoteDeck, imageData?: string) {
  const e = escapeNoteHtml;
  const image =
    imageData &&
    /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(imageData)
      ? `<img src="${imageData}" alt="Topic illustration or original museum artwork">`
      : "";
  const pages = deck.slides
    .map(
      (slide, index) => `<section class="page tone-${index % 4}">
    <header>${e(deck.title)}<span>${String(index + 2).padStart(2, "0")}</span></header>
    <h2>${e(slide.title)}</h2>
    <div class="blocks ${slide.layout === "connections" ? "columns" : ""}">${slide.blocks
      .map(
        (block) =>
          `<article><h3>${e(block.label)}</h3><p>${e(block.text)}</p></article>`,
      )
      .join("")}</div>
    <footer>${slide.layout === "conversation" ? "Conversation notes are interpretations, not authentic historical quotations. " : ""}Sources: ${slide.sourceIds.map((id) => e(deck.sources.find((s) => s.id === id)?.label || "")).join("; ")}</footer>
  </section>`,
    )
    .join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="light"><title>${e(deck.title)} — Educated? notes</title>
    <style>
    *{box-sizing:border-box}body{margin:0;background:#f4f4f7;color:#282833;font-family:Arial,sans-serif;line-height:1.5}.guide{padding:20px;text-align:center;font-size:14px}.page{position:relative;max-width:1120px;min-height:630px;margin:24px auto;background:#fbfbfb;padding:48px 60px;break-after:page;page-break-after:always}.page:last-child{break-after:auto;page-break-after:auto}header{display:flex;justify-content:space-between;border-bottom:2px solid #e9e6f2;padding-bottom:18px;color:#656173;font-size:14px}h1{font-family:Georgia,serif;font-weight:400;font-size:64px;line-height:1.08;max-width:720px;margin:70px 0 24px}h2{font-family:Georgia,serif;font-weight:400;font-size:42px;line-height:1.12;margin:38px 0}h3{font-size:22px;margin:0 0 8px}p{font-size:20px;margin:0 0 24px;white-space:pre-wrap}.cover{border-top:12px solid #d4c6ed}.cover img{max-width:34%;max-height:330px;object-fit:contain;float:right;margin:30px 0 20px 24px}.cover p{max-width:680px}.blocks{display:grid;gap:24px}.columns{grid-template-columns:repeat(2,minmax(0,1fr))}article{border-left:5px solid #d4c6ed;padding-left:22px}footer{font-size:12px;color:#696577;margin-top:36px}.tone-0{border-top:12px solid #cce6ee}.tone-1{border-top:12px solid #ffd8df}.tone-2{border-top:12px solid #e6def4}.tone-3{border-top:12px solid #ffe797}a{color:#55507d;overflow-wrap:anywhere}.sources p{font-size:16px}.sources li{margin-bottom:14px}.disclosure{font-size:14px;color:#696577}.ribbon{display:flex;gap:0;height:12px;max-width:280px;margin-top:48px}.ribbon i{flex:1;background:#ffd8df}.ribbon i:nth-child(2){background:#ffe797}.ribbon i:nth-child(3){background:#cce6ee}.ribbon i:nth-child(4){background:#d4c6ed}
    @media(max-width:700px){.page{padding:28px;min-height:0}h1{font-size:42px;margin-top:40px}h2{font-size:32px}p{font-size:17px}.columns{grid-template-columns:1fr}.cover img{float:none;max-width:100%;max-height:240px;margin:20px 0}}
    @page{size:A4 landscape;margin:0}@media print{body{background:#fbfbfb}.guide{display:none}.page{width:297mm;max-width:none;min-height:210mm;margin:0;padding:16mm 20mm;print-color-adjust:exact;-webkit-print-color-adjust:exact}.page h1{font-size:45pt;margin-top:22mm}.page h2{font-size:30pt}.page p{font-size:14pt}.page h3{font-size:17pt}.page footer{font-size:9pt}.page header{font-size:10pt}.page .columns{grid-template-columns:repeat(2,minmax(0,1fr))}}
    </style></head><body><div class="guide">Educated? visual learning notes. Open your browser’s Print menu to print or save as PDF.</div>
    <section class="page cover"><header>Educated? / Learning notes<span>01</span></header>${image}<h1>${e(deck.title)}</h1><p>${e(deck.subtitle)}</p>
    <p class="disclosure">${deck.mode === "live" ? "AI-generated draft. Check important claims against the sources." : "Prepared topic notes. Conversation questions are copied, not AI-summarised. A custom focus requires live AI."}${deck.edited ? " Edited by the learner." : ""}</p>
    ${deck.focus ? `<p class="disclosure">Requested focus: ${e(deck.focus)}</p>` : ""}
    <div class="ribbon"><i></i><i></i><i></i><i></i></div></section>${pages}
    <section class="page sources"><header>Educated? / Reading list<span>${String(deck.slides.length + 2).padStart(2, "0")}</span></header><h2>Sources & context</h2>
    <ul>${deck.sources.map((s) => `<li><a href="${e(s.href)}" rel="noreferrer">${e(s.label)}</a></li>`).join("")}</ul>
    <p>${deck.conversationTitles.length ? `Based on selected conversations: ${e(deck.conversationTitles.join("; "))}.` : "Based on selected topic records."}</p>
    <p class="disclosure">Historical avatars are simulations and event guides are fictional composites. Their dialogue is not eyewitness evidence. Artwork meanings may be interpretations. This file contains your selected notes, so share it thoughtfully.</p></section></body></html>`;
}

export const noteFilename = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9 -]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 70) || "educated-learning-notes";
