"use client";

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  id: string;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, placeholder, className, id }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<any>(null);
  const contentRef = useRef(value);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.Quill && editorRef.current) {
      if (!quillRef.current) {
        const quill = new window.Quill(editorRef.current, {
          theme: 'snow',
          placeholder,
          modules: {
            toolbar: [
              [{ 'header': [1, 2, 3, false] }],
              ['bold', 'italic', 'underline', 'strike'],
              [{ 'list': 'ordered'}, { 'list': 'bullet' }],
              ['link'],
              ['clean']
            ],
          },
        });
        quillRef.current = quill;

        quill.on('text-change', (delta, oldDelta, source) => {
          if (source === 'user') {
            const newContent = quill.root.innerHTML;
            contentRef.current = newContent;
            onChange(newContent);
          }
        });
      }

      const quill = quillRef.current;
      if (contentRef.current !== value) {
        if (value === '') {
           quill.setText('');
        } else {
            const delta = quill.clipboard.convert(value);
            quill.setContents(delta, 'silent');
        }
        contentRef.current = value;
      }
    }
  }, [value, placeholder, onChange]);

  return (
      <div className={cn("bg-card border rounded-lg [&_.ql-editor]:min-h-[200px] [&_.ql-toolbar]:rounded-t-lg [&_.ql-container]:rounded-b-lg [&_.ql-toolbar]:border-b", className)}>
        <div ref={editorRef} id={id} />
      </div>
  );
};

export default RichTextEditor;
