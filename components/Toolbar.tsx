import React, { useRef } from 'react';
import { Editor } from '@tiptap/react';
import { 
  Bold, Italic, Strikethrough, Code, 
  Heading1, Heading2, Quote, List, ListOrdered, 
  Image as ImageIcon, Undo, Redo 
} from 'lucide-react';

interface ToolbarProps {
  editor: Editor | null;
}

interface ButtonProps {
  onClick: () => void;
  isActive?: boolean;
  children: React.ReactNode;
  title?: string;
}

const Button: React.FC<ButtonProps> = ({ onClick, isActive, children, title }) => (
  <button
    onClick={onClick}
    title={title}
    className={`p-2 rounded hover:bg-gray-200 transition-colors ${isActive ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
  >
    {children}
  </button>
);

const Toolbar: React.FC<ToolbarProps> = ({ editor }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!editor) {
    return null;
  }

  const addImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        editor.chain().focus().setImage({ src: result }).run();
      };
      reader.readAsDataURL(file);
    }
    // Reset value to allow selecting same file again
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-1 p-2 border-b border-gray-200 bg-white sticky top-0 z-10 flex-wrap">
      <Button
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive('bold')}
        title="Bold (Cmd+B)"
      >
        <Bold size={18} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive('italic')}
        title="Italic (Cmd+I)"
      >
        <Italic size={18} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive('strike')}
        title="Strike (Cmd+Shift+X)"
      >
        <Strikethrough size={18} />
      </Button>
      
      <div className="w-px h-6 bg-gray-300 mx-1"></div>

      <Button
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        isActive={editor.isActive('heading', { level: 1 })}
        title="Heading 1 (# )"
      >
        <Heading1 size={18} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        isActive={editor.isActive('heading', { level: 2 })}
        title="Heading 2 (## )"
      >
        <Heading2 size={18} />
      </Button>
      
      <div className="w-px h-6 bg-gray-300 mx-1"></div>

      <Button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive('bulletList')}
        title="Bullet List (* )"
      >
        <List size={18} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive('orderedList')}
        title="Ordered List (1. )"
      >
        <ListOrdered size={18} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        isActive={editor.isActive('blockquote')}
        title="Quote (> )"
      >
        <Quote size={18} />
      </Button>
      <Button
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        isActive={editor.isActive('codeBlock')}
        title="Code Block (```)"
      >
        <Code size={18} />
      </Button>

      <div className="w-px h-6 bg-gray-300 mx-1"></div>

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={addImage}
        className="hidden"
      />
      <Button onClick={() => fileInputRef.current?.click()} title="Insert Image">
        <ImageIcon size={18} />
      </Button>

      <div className="flex-1"></div>

      <Button onClick={() => editor.chain().focus().undo().run()} title="Undo (Cmd+Z)">
        <Undo size={18} />
      </Button>
      <Button onClick={() => editor.chain().focus().redo().run()} title="Redo (Cmd+Shift+Z)">
        <Redo size={18} />
      </Button>
    </div>
  );
};

export default Toolbar;