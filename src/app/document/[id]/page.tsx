
"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useParams, useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { createClient } from "@/lib/supabase/client";

import {
  ArrowLeft,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Loader2,
  Share2,
  FileText,
  Download,
} from "lucide-react";

export default function DocumentEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="animate-spin text-violet-600" size={30} />
        </div>
      }
    >
      <DocumentEditorContent />
    </Suspense>
  );
}

function DocumentEditorContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [title, setTitle] = useState("Untitled Document");
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [permission, setPermission] = useState("owner");
  const [error, setError] = useState("");

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleRef = useRef(title);
  const contentRef = useRef<Record<string, unknown> | null>(null);

  const saveDocument = useCallback(
    async (nextTitle: string, content: Record<string, unknown>) => {
      setSaveStatus("Saving...");

      const { error } = await supabase
        .from("documents")
        .update({
          title: nextTitle,
          content,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) {
        console.error("Save document error:", error);
        setSaveStatus("Save failed");
      } else {
        setSaveStatus("Saved");
      }
    },
    [id, supabase]
  );

  const scheduleSave = useCallback(
    (nextTitle: string, content: Record<string, unknown>) => {
      setSaveStatus("Unsaved changes");

      if (timer.current) {
        clearTimeout(timer.current);
      }

      timer.current = setTimeout(() => {
        saveDocument(nextTitle, content);
      }, 800);
    },
    [saveDocument]
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, Underline],
    content: "",
    editable: true,

    editorProps: {
      attributes: {
        class:
          "tiptap-content outline-none min-h-[650px] px-8 py-12 md:px-20",
      },
    },

    onUpdate: ({ editor: updatedEditor }) => {
      const content = updatedEditor.getJSON();

      contentRef.current = content;
      scheduleSave(titleRef.current, content);
    },
  });

  useEffect(() => {
    if (!editor || !id) return;

    const currentEditor = editor;
    let cancelled = false;

    async function loadDocument() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error: documentError } = await supabase
        .from("documents")
        .select("*")
        .eq("id", id)
        .single();

      if (cancelled) return;

      if (documentError || !data) {
        console.error("Load document error:", documentError);
        setError("Document not found or you don't have access.");
        setLoading(false);
        return;
      }

      const { data: share, error: shareError } = await supabase
        .from("document_shares")
        .select("permission")
        .eq("document_id", id)
        .eq("shared_with_user_id", user.id)
        .maybeSingle();

      if (cancelled) return;

      if (shareError) {
        console.error("Load sharing permission error:", shareError);
      }

      const access =
        data.owner_id === user.id
          ? "owner"
          : share?.permission || "viewer";

      setPermission(access);

      setTitle(data.title || "Untitled Document");
      titleRef.current = data.title || "Untitled Document";

      const documentContent = data.content || {
        type: "doc",
        content: [{ type: "paragraph" }],
      };

      contentRef.current = documentContent;

      currentEditor.setEditable(access !== "viewer");

      currentEditor.commands.setContent(documentContent, {
        emitUpdate: false,
      });

      setLoading(false);
    }

    loadDocument();

    return () => {
      cancelled = true;

      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, [editor, id, router, supabase]);

  const updateTitle = (value: string) => {
    setTitle(value);
    titleRef.current = value;

    if (contentRef.current && permission !== "viewer") {
      scheduleSave(value, contentRef.current);
    }
  };

  const goBack = async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }

    if (contentRef.current && permission !== "viewer") {
      await saveDocument(titleRef.current, contentRef.current);
    }

    router.push("/dashboard");
  };

  const downloadPdf = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }

    if (contentRef.current && permission !== "viewer") {
      void saveDocument(titleRef.current, contentRef.current);
    }

    window.print();
  };

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  const activeEditor = editor;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-violet-600" size={30} />
      </div>
    );
  }

  if (error || !activeEditor) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-gray-600">
          {error || "Editor unavailable"}
        </p>

        <button
          onClick={() => router.push("/dashboard")}
          className="rounded-xl bg-violet-600 px-5 py-3 text-white"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  const buttonClass = (active: boolean) =>
    `rounded-lg p-2 transition ${
      active
        ? "bg-violet-100 text-violet-700"
        : "text-gray-500 hover:bg-gray-100"
    }`;

  return (
    <div
      id="draftly-print-root"
      className="min-h-screen bg-[#F4F3F8]"
    >
      <header className="draftly-print-hide sticky top-0 z-20 border-b border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={goBack}
              className="rounded-lg p-2 hover:bg-gray-100"
            >
              <ArrowLeft size={20} />
            </button>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
              <FileText size={19} />
            </div>

            <div className="min-w-0">
              <input
                value={title}
                readOnly={permission === "viewer"}
                onChange={(e) => updateTitle(e.target.value)}
                className="w-full max-w-[260px] truncate border-none bg-transparent text-sm font-semibold outline-none focus:ring-0"
              />

              <p className="text-xs text-gray-400">{saveStatus}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {permission === "viewer" && (
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                View only
              </span>
            )}

            <button
              onClick={downloadPdf}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              <Download size={16} />
              Download PDF
            </button>

            {permission === "owner" && (
              <button
                onClick={() => alert("Document sharing is coming next!")}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
              >
                <Share2 size={16} />
                Share
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 border-t border-gray-100 px-4 py-2 md:px-8">
          <button
            title="Bold"
            onClick={() => activeEditor.chain().focus().toggleBold().run()}
            className={buttonClass(activeEditor.isActive("bold"))}
          >
            <Bold size={18} />
          </button>

          <button
            title="Italic"
            onClick={() => activeEditor.chain().focus().toggleItalic().run()}
            className={buttonClass(activeEditor.isActive("italic"))}
          >
            <Italic size={18} />
          </button>

          <button
            title="Underline"
            onClick={() =>
              activeEditor.chain().focus().toggleUnderline().run()
            }
            className={buttonClass(activeEditor.isActive("underline"))}
          >
            <UnderlineIcon size={18} />
          </button>

          <div className="mx-2 h-6 w-px bg-gray-200" />

          <button
            title="Heading 1"
            onClick={() =>
              activeEditor.chain().focus().toggleHeading({ level: 1 }).run()
            }
            className={buttonClass(
              activeEditor.isActive("heading", { level: 1 })
            )}
          >
            <Heading1 size={19} />
          </button>

          <button
            title="Heading 2"
            onClick={() =>
              activeEditor.chain().focus().toggleHeading({ level: 2 }).run()
            }
            className={buttonClass(
              activeEditor.isActive("heading", { level: 2 })
            )}
          >
            <Heading2 size={19} />
          </button>

          <div className="mx-2 h-6 w-px bg-gray-200" />

          <button
            title="Bullet list"
            onClick={() =>
              activeEditor.chain().focus().toggleBulletList().run()
            }
            className={buttonClass(activeEditor.isActive("bulletList"))}
          >
            <List size={19} />
          </button>

          <button
            title="Numbered list"
            onClick={() =>
              activeEditor.chain().focus().toggleOrderedList().run()
            }
            className={buttonClass(activeEditor.isActive("orderedList"))}
          >
            <ListOrdered size={19} />
          </button>
        </div>
      </header>

      <main className="draftly-print-main mx-auto max-w-5xl px-4 py-8 md:px-10">
        <div className="draftly-print-title">
          <h1>{title}</h1>
        </div>

        <div className="draftly-document-paper min-h-[800px] rounded-xl border border-gray-200 bg-white shadow-sm">
          <EditorContent editor={activeEditor} />
        </div>

        <p className="draftly-print-hide py-5 text-center text-xs text-gray-400">
          Draftly Editor · Your ideas, beautifully organized.
        </p>
      </main>

      <style jsx global>{`
        .draftly-print-title {
          display: none;
        }

        @media print {
          @page {
            size: A4;
            margin: 18mm;
          }

          html,
          body {
            background: #ffffff !important;
          }

          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          .draftly-print-hide {
            display: none !important;
          }

          #draftly-print-root {
            min-height: 0 !important;
            background: #ffffff !important;
          }

          .draftly-print-main {
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          .draftly-print-title {
            display: block !important;
            margin-bottom: 24px !important;
            color: #000000 !important;
          }

          .draftly-print-title h1 {
            font-size: 28px !important;
            font-weight: 700 !important;
            line-height: 1.3 !important;
          }

          .draftly-document-paper {
            min-height: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            box-shadow: none !important;
          }

          .draftly-document-paper .tiptap-content {
            min-height: 0 !important;
            padding: 0 !important;
            color: #000000 !important;
          }

          .tiptap-content,
          .tiptap-content * {
            color: #000000 !important;
          }
        }
      `}</style>
    </div>
  );
}
