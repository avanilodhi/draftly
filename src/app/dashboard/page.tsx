
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Search,
  Users,
  Clock,
  FolderOpen,
  LogOut,
  Upload,
  MoreHorizontal,
  FilePlus2,
  Loader2,
} from "lucide-react";

type Document = {
  id: string;
  title: string;
  content: Record<string, unknown>;
  owner_id: string;
  updated_at: string;
};

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [user, setUser] = useState<{
    id: string;
    email?: string;
  } | null>(null);

  const [documents, setDocuments] = useState<Document[]>([]);
  const [sharedDocuments, setSharedDocuments] = useState<Document[]>([]);
  const [activeTab, setActiveTab] = useState<"mine" | "shared">("mine");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);

  // Load user and documents
  const loadDocuments = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !currentUser) {
        router.replace("/login");
        return;
      }

      setUser({
        id: currentUser.id,
        email: currentUser.email,
      });

      const [owned, shared] = await Promise.all([
        supabase
          .from("documents")
          .select("*")
          .eq("owner_id", currentUser.id)
          .order("updated_at", { ascending: false }),

        supabase
          .from("document_shares")
          .select("document:documents(*)")
          .eq("shared_with_user_id", currentUser.id),
      ]);

      if (owned.error) {
        console.error("Owned documents error:", owned.error);
        throw owned.error;
      }

      if (shared.error) {
        console.error("Shared documents error:", shared.error);
        throw shared.error;
      }

      setDocuments((owned.data || []) as Document[]);

      setSharedDocuments(
        (shared.data || [])
          .map((item: any) => item.document)
          .filter(Boolean) as Document[]
      );
    } catch (error) {
      console.error("Dashboard loading error:", error);
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  // Create a new document
  async function createDocument() {
    if (creating) return;

    setCreating(true);

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !currentUser) {
        alert("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("documents")
        .insert({
          title: "Untitled Document",
          owner_id: currentUser.id,
          content: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [],
              },
            ],
          },
        })
        .select("*")
        .single();

      if (error) {
        console.error("Create document error:", error);
        alert("Unable to create document: " + error.message);
        return;
      }

      router.push(`/document/${data.id}`);
    } catch (error) {
      console.error("Create error:", error);
      alert("Something went wrong while creating your document.");
    } finally {
      setCreating(false);
    }
  }

  // Import TXT and Markdown files
  async function importFile(file?: File) {
    if (!file || importing) return;

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["txt", "md"].includes(extension || "")) {
      alert("Only TXT and Markdown files are supported.");
      return;
    }

    if (file.size > 1024 * 1024) {
      alert("Please upload a file smaller than 1 MB.");
      return;
    }

    setImporting(true);

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !currentUser) {
        alert("Please log in again.");
        router.replace("/login");
        return;
      }

      const text = await file.text();

      const paragraphs = text.split(/\r?\n/).map((line) => ({
        type: "paragraph",
        content: line
          ? [{ type: "text", text: line }]
          : [],
      }));

      const { data, error } = await supabase
        .from("documents")
        .insert({
          title: file.name.replace(/\.(txt|md)$/i, ""),
          owner_id: currentUser.id,
          content: {
            type: "doc",
            content: paragraphs.length
              ? paragraphs
              : [{ type: "paragraph", content: [] }],
          },
        })
        .select("*")
        .single();

      if (error) {
        console.error("Import error:", error);
        alert("Unable to import file: " + error.message);
        return;
      }

      router.push(`/document/${data.id}`);
    } catch (error) {
      console.error("Import error:", error);
      alert("Something went wrong while importing your file.");
    } finally {
      setImporting(false);
    }
  }

  // Logout
  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const currentDocuments =
    activeTab === "mine" ? documents : sharedDocuments;

  const filteredDocuments = currentDocuments.filter((doc) =>
    doc.title.toLowerCase().includes(search.toLowerCase())
  );

  const firstName =
    user?.email?.split("@")[0]?.replace(/[._-]/g, " ") || "User";

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-gray-900">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-gray-200 bg-white p-6 md:flex">

        <div className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
            <FileText size={22} />
          </div>

          <span className="text-2xl font-bold tracking-tight">
            Draftly<span className="text-violet-600">.</span>
          </span>
        </div>

        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
          Workspace
        </p>

        <button
          onClick={() => setActiveTab("mine")}
          className={`mb-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
            activeTab === "mine"
              ? "bg-violet-50 text-violet-700"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          <FolderOpen size={19} />
          My Documents
        </button>

        <button
          onClick={() => setActiveTab("shared")}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
            activeTab === "shared"
              ? "bg-violet-50 text-violet-700"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          <Users size={19} />
          Shared With Me
        </button>

        <div className="mt-auto">
          <div className="mb-4 rounded-2xl bg-violet-50 p-4">
            <p className="text-sm font-semibold text-violet-900">
              Keep creating!
            </p>
            <p className="mt-1 text-xs leading-5 text-violet-700">
              Your next great idea starts with a blank page.
            </p>
          </div>

          <div className="flex items-center gap-3 border-t border-gray-100 pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 font-semibold text-violet-700">
              {firstName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {firstName}
              </p>
              <p className="truncate text-xs text-gray-400">
                {user?.email}
              </p>
            </div>

            <button
              onClick={logout}
              title="Logout"
              className="text-gray-400 hover:text-red-500"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-h-screen md:ml-64">

        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white/90 px-5 py-4 backdrop-blur md:px-10">
          <div>
            <h1 className="text-lg font-semibold">Workspace</h1>
            <p className="hidden text-xs text-gray-400 sm:block">
              Think. Write. Collaborate.
            </p>
          </div>

          <button
            onClick={createDocument}
            disabled={creating || loading}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-100 transition hover:bg-violet-700 disabled:opacity-60"
          >
            {creating ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Plus size={18} />
            )}
            New Document
          </button>
        </header>

        <section className="mx-auto max-w-6xl p-5 md:p-10">

          <div className="mb-10">
            <p className="mb-2 text-sm font-medium text-violet-600">
              YOUR CREATIVE SPACE
            </p>

            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Good to see you, {firstName.split(" ")[0]}!
            </h2>

            <p className="mt-2 text-gray-500">
              What would you like to create today?
            </p>
          </div>

          {/* Create and Import */}
          <div className="mb-10 grid gap-4 sm:grid-cols-2">

            <button
              onClick={createDocument}
              disabled={creating || loading}
              className="group flex items-center gap-4 rounded-2xl border border-violet-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg disabled:opacity-60"
            >
              <div className="rounded-xl bg-violet-100 p-3 text-violet-600 group-hover:bg-violet-600 group-hover:text-white">
                <FilePlus2 size={25} />
              </div>

              <div>
                <p className="font-semibold">
                  Create a document
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Start with a blank page
                </p>
              </div>

              <Plus className="ml-auto text-gray-300" />
            </button>

            <label className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white">
                {importing ? (
                  <Loader2 size={25} className="animate-spin" />
                ) : (
                  <Upload size={25} />
                )}
              </div>

              <div>
                <p className="font-semibold">
                  {importing ? "Importing..." : "Import a file"}
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Upload TXT or Markdown
                </p>
              </div>

              <input
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                disabled={importing}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.currentTarget.value = "";
                  if (file) importFile(file);
                }}
              />
            </label>
          </div>

          {/* Documents */}
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

            <div>
              <h3 className="text-xl font-bold">
                {activeTab === "mine"
                  ? "My Documents"
                  : "Shared With Me"}
              </h3>

              <p className="mt-1 text-sm text-gray-400">
                {currentDocuments.length} documents
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2
                className="animate-spin text-violet-600"
                size={30}
              />
            </div>
          ) : filteredDocuments.length === 0 ? (

            <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">

              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <FileText size={27} />
              </div>

              <h4 className="text-lg font-semibold">
                No documents found
              </h4>

              <p className="mt-2 text-sm text-gray-400">
                {search
                  ? "Try another search term."
                  : "Create your first document and bring your ideas to life."}
              </p>

              {!search && activeTab === "mine" && (
                <button
                  onClick={createDocument}
                  disabled={creating}
                  className="mt-6 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  Create your first document
                </button>
              )}
            </div>

          ) : (

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

              {filteredDocuments.map((doc) => (

                <button
                  key={doc.id}
                  onClick={() => router.push(`/document/${doc.id}`)}
                  className="group rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl"
                >

                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                      <FileText size={23} />
                    </div>

                    <MoreHorizontal
                      size={20}
                      className="text-gray-300"
                    />
                  </div>

                  <h4 className="truncate font-semibold group-hover:text-violet-700">
                    {doc.title}
                  </h4>

                  <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                    <Clock size={14} />
                    Edited{" "}
                    {new Date(doc.updated_at).toLocaleDateString()}
                  </div>

                  <div className="mt-4 border-t border-gray-100 pt-3">
                    <span
                      className={`text-xs font-medium ${
                        activeTab === "mine"
                          ? "text-violet-600"
                          : "text-emerald-600"
                      }`}
                    >
                      {activeTab === "mine"
                        ? "Owner"
                        : "Shared with you"}
                    </span>
                  </div>

                </button>

              ))}

            </div>
          )}

        </section>

        <footer className="border-t border-gray-200 px-5 py-5 text-center text-xs text-gray-400 md:px-10">
          Made for ideas that deserve to be written. © 2026 Draftly.
        </footer>

      </main>
    </div>
  );
}
