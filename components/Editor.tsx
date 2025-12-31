import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import Toolbar from './Toolbar';

interface EditorComponentProps {
  content: string;
  onChange: (content: string) => void;
}

const EditorComponent: React.FC<EditorComponentProps> = ({ content, onChange }) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-600 underline',
        },
      }),
      Placeholder.configure({
        placeholder: 'Start writing... Use Markdown shortcuts like # for heading, > for quote, - for list.',
      }),
    ],
    content: content,
    editorProps: {
      attributes: {
        // prose-lg for larger text, prose-slate for color theme, max-w-none to fill container
        class: 'prose prose-lg prose-slate max-w-none focus:outline-none min-h-[calc(100vh-200px)] px-8 py-6',
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Sync content if it changes externally (e.g., switching notes)
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, editor]);

  return (
    <div className="flex flex-col h-full bg-white shadow-sm rounded-lg overflow-hidden border border-gray-200">
      <Toolbar editor={editor} />
      <div className="flex-1 overflow-y-auto cursor-text scroll-smooth" onClick={() => editor?.chain().focus().run()}>
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  );
};

export default EditorComponent;