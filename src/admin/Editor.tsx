import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";

import { upload } from "./github";

// The visual editor drops markup it does not understand, so such content opens as HTML.
const needsHtml = (html: string) => /<(div|figure|iframe|figcaption|span|section)\b|\sclass=/i.test(html);

function Visual({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } }), Image, TableKit],
    content: value,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEffect(() => () => editor?.destroy(), [editor]);
  if (!editor) return null;
  const run = () => editor.chain().focus();
  const tools: [string, boolean, () => void][] = [
    ["Bold", editor.isActive("bold"), () => run().toggleBold().run()],
    ["Italic", editor.isActive("italic"), () => run().toggleItalic().run()],
    ["H2", editor.isActive("heading", { level: 2 }), () => run().toggleHeading({ level: 2 }).run()],
    ["H3", editor.isActive("heading", { level: 3 }), () => run().toggleHeading({ level: 3 }).run()],
    ["List", editor.isActive("bulletList"), () => run().toggleBulletList().run()],
    ["1. List", editor.isActive("orderedList"), () => run().toggleOrderedList().run()],
    ["Quote", editor.isActive("blockquote"), () => run().toggleBlockquote().run()],
    ["Link", editor.isActive("link"), () => {
      const url = window.prompt("Link URL (leave empty to remove)", editor.getAttributes("link").href ?? "https://");
      if (url === null) return;
      if (url) run().extendMarkRange("link").setLink({ href: url }).run(); else run().unsetLink().run();
    }],
  ];
  return (
    <>
      <div className="toolbar">
        {tools.map(([label, on, act]) => <button type="button" key={label} className={on ? "on" : ""} onClick={act}>{label}</button>)}
        <label className="filebtn">Image<input type="file" accept="image/*" hidden onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file).then((src) => run().setImage({ src }).run(), (err) => alert(err.message));
        }} /></label>
      </div>
      <EditorContent editor={editor} className="prose editor" />
    </>
  );
}

export default function Editor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [html, setHtml] = useState(() => needsHtml(value));
  return (
    <div className="field">
      <span>Content</span>
      <button type="button" className="link" onClick={() => {
        if (html && needsHtml(value) && !window.confirm("The visual editor will remove some layout markup from this content. Continue?")) return;
        setHtml(!html);
      }}>{html ? "Switch to visual editor" : "Edit HTML"}</button>
      {html ? <textarea rows={22} value={value} onChange={(e) => onChange(e.target.value)} /> : <Visual value={value} onChange={onChange} />}
    </div>
  );
}
