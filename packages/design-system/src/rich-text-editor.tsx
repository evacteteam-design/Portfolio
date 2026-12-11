"use client";

import { Bold, Italic, List, ListOrdered, Redo2, Undo2 } from "lucide-react";
import { EditorContent, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useId, useRef, useState } from "react";

export type RichTextDocument = JSONContent;

export interface RichTextEditorProps {
  label: string;
  value?: RichTextDocument;
  defaultValue?: RichTextDocument;
  onChange?: (document: RichTextDocument) => void;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

const emptyDocument: RichTextDocument = { type: "doc", content: [{ type: "paragraph" }] };

export function RichTextEditor({ label, value, defaultValue, onChange, hint, error, disabled = false }: RichTextEditorProps) {
  const id = useId();
  const onChangeRef = useRef(onChange);
  const controlledRef = useRef(value !== undefined);
  const [revision, setRevision] = useState(0);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  useEffect(() => { controlledRef.current = value !== undefined; }, [value]);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ link: false })],
    content: value ?? defaultValue ?? emptyDocument,
    editable: !disabled,
    enableContentCheck: true,
    onContentError: ({ error: contentError }) => { throw contentError; },
    onUpdate: ({ editor: current }) => {
      onChangeRef.current?.(current.getJSON());
      if (controlledRef.current) setRevision((previous) => previous + 1);
    },
  });
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      bullets: current?.isActive("bulletList") ?? false,
      ordered: current?.isActive("orderedList") ?? false,
      undo: current?.can().undo() ?? false,
      redo: current?.can().redo() ?? false,
    }),
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled, false);
    editor.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
          "aria-labelledby": `${id}-label`,
          ...(hint || error ? { "aria-describedby": `${id}-description` } : {}),
          ...(error ? { "aria-invalid": "true" } : {}),
          ...(disabled ? { "aria-disabled": "true" } : {}),
        },
      },
    });
  }, [editor, id, hint, error, disabled]);

  useEffect(() => {
    if (!editor || value === undefined) return;
    const normalized = editor.schema.nodeFromJSON(value);
    normalized.check();
    if (JSON.stringify(normalized.toJSON()) !== JSON.stringify(editor.getJSON())) {
      editor.commands.setContent(value, { emitUpdate: false, errorOnInvalidContent: true });
    }
  }, [editor, value, revision]);

  const controls = [
    { label: "Bold", icon: Bold, pressed: state?.bold, run: () => editor?.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, pressed: state?.italic, run: () => editor?.chain().focus().toggleItalic().run() },
    { label: "Bulleted list", icon: List, pressed: state?.bullets, run: () => editor?.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", icon: ListOrdered, pressed: state?.ordered, run: () => editor?.chain().focus().toggleOrderedList().run() },
    { label: "Undo", icon: Undo2, unavailable: !state?.undo, run: () => editor?.chain().focus().undo().run() },
    { label: "Redo", icon: Redo2, unavailable: !state?.redo, run: () => editor?.chain().focus().redo().run() },
  ];

  return (
    <div className="av-field">
      <span className="av-label" id={`${id}-label`}>{label}</span>
      <div className="av-rich-text">
        <div className="av-rich-text__controls" role="group" aria-label={`${label} formatting`}>
          {controls.map(({ label: controlLabel, icon: Icon, pressed, unavailable, run }) => (
            <button key={controlLabel} type="button" className="av-rich-text__control" aria-label={controlLabel} title={controlLabel}
              aria-pressed={pressed} disabled={disabled || !editor || unavailable}
              onMouseDown={(event) => event.preventDefault()} onClick={run}>
              <Icon size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
        <EditorContent editor={editor} className="av-rich-text__editor" />
      </div>
      {(hint || error) && <span id={`${id}-description`} className={error ? "av-error" : "av-hint"}>{error ?? hint}</span>}
    </div>
  );
}
