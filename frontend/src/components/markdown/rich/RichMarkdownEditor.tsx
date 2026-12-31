import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { Placeholder } from '@tiptap/extensions';
import { cn } from '@/lib/utils.ts';
import { useAssist } from '../assist/assistTarget';
import { markdownExtensions } from './extensions';
import { parseMarkdown, serializeMarkdown } from './markdownCodec';
import { MarkdownPaste } from './markdownPaste';
import { createEditorProps } from './editorProps';
import { createRichTarget } from './richTarget';

interface RichMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
}

/**
 * 마크다운을 바로 서식으로 보여주며 고치는 편집기.
 * 용량이 커서 MarkdownEditor 가 React.lazy 로 불러온다 (default export 가 필요하다).
 */
export default function RichMarkdownEditor({
  value,
  onChange,
  id,
  placeholder = '',
  disabled = false,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: RichMarkdownEditorProps) {
  // 옵션이 렌더링마다 바뀌면 편집기를 다시 설정하므로 처음 값을 고정한다
  const [initialContent] = useState(() => parseMarkdown(value));
  const [extensions] = useState(() => [
    ...markdownExtensions,
    Placeholder.configure({ placeholder }),
    MarkdownPaste,
  ]);
  const editorProps = useMemo(
    () => createEditorProps({ id, ariaLabel, ariaInvalid, disabled }),
    [id, ariaLabel, ariaInvalid, disabled],
  );

  // 불러온 원문과, 그것을 고치지 않고 저장했을 때의 결과.
  // 둘은 기호(* 와 -) 등이 다를 수 있어, 내용이 같으면 원문을 돌려줘 "수정됨" 이 되지 않게 한다
  const loadedRef = useRef<{ source: string; serialized: string } | null>(null);
  // onChange 로 내보냈지만 아직 value 로 돌아오지 않은 값들
  const emittedRef = useRef<string[]>([]);

  const rememberLoaded = (editor: Editor, source: string) => {
    loadedRef.current = {
      source,
      serialized: serializeMarkdown(editor.getJSON()),
    };
    emittedRef.current = [source];
  };

  const editor = useEditor({
    extensions,
    content: initialContent,
    editable: !disabled,
    editorProps,
    // 붙여넣은 글은 markdownPaste 가 해석한다. 이 규칙은 "글자 그대로" 붙여넣기까지 서식으로 바꾼다
    enablePasteRules: false,
    onCreate: ({ editor }) => {
      if (!loadedRef.current) rememberLoaded(editor, value);
    },
    onUpdate: ({ editor }) => {
      if (!loadedRef.current) return;
      const serialized = serializeMarkdown(editor.getJSON());
      const { source, serialized: unchanged } = loadedRef.current;
      const next = serialized === unchanged ? source : serialized;
      if (next === emittedRef.current.at(-1)) return;
      emittedRef.current.push(next);
      onChange(next);
    },
  });

  // editable 옵션은 처음 만들 때만 반영된다. 이후의 잠금과 해제는 직접 알린다
  useLayoutEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  // 입력하는 동안 폼 하단의 서식 버튼에 연결한다
  const assist = useAssist();
  const setTarget = assist?.setTarget;
  const clearTarget = assist?.clearTarget;
  useEffect(() => {
    if (!editor || !setTarget || !clearTarget) return;
    const target = createRichTarget(editor);
    const handleFocus = () => setTarget(target);
    const handleBlur = ({ event }: { event: FocusEvent }) =>
      clearTarget(target, event.relatedTarget);
    editor.on('focus', handleFocus);
    editor.on('blur', handleBlur);
    return () => {
      editor.off('focus', handleFocus);
      editor.off('blur', handleBlur);
      clearTarget(target);
    };
  }, [editor, setTarget, clearTarget]);

  // 임시 저장 복원처럼 바깥에서 값이 바뀌면 다시 읽는다
  useLayoutEffect(() => {
    if (!editor) return;
    if (!loadedRef.current) rememberLoaded(editor, value);
    const index = emittedRef.current.lastIndexOf(value);
    if (index >= 0) {
      // 여기서 입력한 값이 돌아온 것. 이보다 먼저 내보낸 값은 더 기다리지 않는다
      emittedRef.current.splice(0, index);
      return;
    }
    editor.commands.setContent(parseMarkdown(value), { emitUpdate: false });
    rememberLoaded(editor, value);
  }, [editor, value]);

  return (
    <EditorContent
      editor={editor}
      className={cn(
        'markdown-rich-editor bg-px-inset pixel-border pixel-border-strong focus-within:[--pxb-color:var(--px-mint)]',
        '[&>.tiptap]:min-h-48 [&>.tiptap]:px-3 [&>.tiptap]:py-2 [&>.tiptap]:outline-none',
        ariaInvalid && '[--pxb-color:var(--destructive)]',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    />
  );
}
