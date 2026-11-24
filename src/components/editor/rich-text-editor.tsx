'use client';

import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { MathInline } from './math-extension';
import { uploadQuestionImageAction } from '@/app/(dashboard)/questions/actions';
import 'katex/dist/katex.min.css';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      MathInline,
      Placeholder.configure({
        placeholder: placeholder || 'Type your question here... (Use $x$ for inline math or $$3x+5=20$$ for equations)',
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'max-w-full rounded-md border border-gray-200 shadow-sm my-4',
        },
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          'min-h-[150px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500',
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer?.files?.[0]) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            uploadImage(file);
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const currentHtml = editor.getHTML();
    const normalizedValue = value || '';

    if (
      normalizedValue !== currentHtml &&
      !(normalizedValue === '' && currentHtml === '<p></p>')
    ) {
      editor.commands.setContent(normalizedValue, { emitUpdate: false });
    }
  }, [value, editor]);

  const uploadImage = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    const result = await uploadQuestionImageAction(formData);
    if (!result.success) {
      alert(result.error || 'Failed to upload image.');
      return;
    }

    if (result.data) {
      editor?.chain().focus().setImage({ src: result.data }).run();
    }
  };

  const insertEquation = (displayMode: boolean) => {
    const formula = window.prompt(
      displayMode
        ? 'Enter block LaTeX equation (e.g., 3x + 5 = 20):'
        : 'Enter inline LaTeX variable/expression (e.g., x):'
    );
    if (!formula || !formula.trim()) return;

    editor
      ?.chain()
      .focus()
      .insertContent({
        type: 'mathInline',
        attrs: { latex: formula.trim(), displayMode },
      })
      .run();
  };

  if (!editor) return null;

  return (
    <div className="flex flex-col space-y-2">
      <div className="flex flex-wrap items-center gap-2 rounded-t-md border-b bg-gray-50 p-2">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`rounded px-2 py-1 text-sm font-medium ${
            editor.isActive('bold')
              ? 'bg-gray-200 text-gray-900'
              : 'text-gray-600 hover:bg-gray-200'
          }`}
        >
          Bold
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`rounded px-2 py-1 text-sm font-medium ${
            editor.isActive('italic')
              ? 'bg-gray-200 text-gray-900'
              : 'text-gray-600 hover:bg-gray-200'
          }`}
        >
          Italic
        </button>
        <button
          type="button"
          onClick={() => insertEquation(false)}
          className="rounded px-2 py-1 text-sm font-medium text-blue-700 hover:bg-blue-100"
          title="Insert Inline Math ($...$)"
        >
          Inline Math ($x$)
        </button>
        <button
          type="button"
          onClick={() => insertEquation(true)}
          className="rounded px-2 py-1 text-sm font-medium text-blue-700 hover:bg-blue-100"
          title="Insert Block Equation ($$...$$)"
        >
          Equation ($$...$$)
        </button>

        <label className="cursor-pointer rounded px-2 py-1 text-sm font-medium text-gray-600 hover:bg-gray-200">
          Insert Image
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) uploadImage(e.target.files[0]);
            }}
          />
        </label>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}