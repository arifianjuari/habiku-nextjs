"use client";

import { useState, useTransition, useRef, useEffect, useMemo } from "react";
import { PaActionBar } from "@/components/parent/ui/pa-action-bar";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  User,
  Plus,
  Edit2,
  Archive,
  ArchiveRestore,
  Smile,
  Image as ImageIcon,
  UserPlus,
  Camera,
  Trash2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImageToWebp } from "@/lib/images/compress-image";
import {
  childAvatarStoragePath,
  isChildAvatarStoragePath,
  STORAGE_BUCKETS,
} from "@/lib/storage/child-avatar";
import { getCachedSignedUrl } from "@/lib/storage/signed-url-cache";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChildAvatar } from "@/components/shared/child-avatar";
import { usePrefetchChildAvatarUrls } from "@/lib/hooks/use-prefetch-child-avatar-urls";
import { ChildStickyEditor } from "@/components/parent/child-sticky-editor";
import { ChildModeEnterDialog } from "@/components/parent/child-mode-enter-dialog";
import { PaCard, PaEmpty, PaList, PaSection } from "@/components/parent/ui/pa-ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  archiveChildProfileAction,
  createChildProfileAction,
  restoreChildProfileAction,
  reorderChildProfilesAction,
  setChildProfileAvatarPathAction,
  updateChildProfileAction,
} from "@/app/parent/profil-anak/actions";
import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { parentQueryKeys } from "@/lib/parent/query-keys";
import type { ChildProfile } from "@/types/database";

function compareChildProfileOrder(a: ChildProfile, b: ChildProfile) {
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
  return a.name.localeCompare(b.name);
}

function nextChildSortOrder(children: ChildProfile[]) {
  if (children.length === 0) return 0;
  return Math.max(...children.map((child) => child.sort_order)) + 1;
}

const EMOJI_OPTIONS = ["🦁", "🐼", "🦊", "🐯", "🐨", "🐸", "🐙", "🦄", "🐉", "🧙", "🥷", "🧑‍🚀", "🦸", "🧚"];
const ACCENT_OPTIONS = ["#8B5CF6", "#10B981", "#3B82F6", "#F59E0B", "#EF4444", "#EC4899"];

interface ChildProfilesListProps {
  initialChildren: ChildProfile[];
  initialArchivedChildren?: ChildProfile[];
}

export function ChildProfilesList({
  initialChildren,
  initialArchivedChildren = [],
}: ChildProfilesListProps) {
  const queryClient = useQueryClient();
  const [childrenList, setChildrenList] = useState<ChildProfile[]>(initialChildren);
  const [archivedList, setArchivedList] = useState<ChildProfile[]>(initialArchivedChildren);
  const [isPending, startTransition] = useTransition();
  const [isReordering, setIsReordering] = useState(false);

  const avatarPaths = useMemo(
    () => [...childrenList, ...archivedList].map((child) => child.avatar_url),
    [childrenList, archivedList],
  );
  usePrefetchChildAvatarUrls(avatarPaths);

  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"female" | "male" | "other">("other");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [editingChild, setEditingChild] = useState<ChildProfile | null>(null);
  const [editName, setEditName] = useState("");
  const [editPin, setEditPin] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editGender, setEditGender] = useState<"female" | "male" | "other">("other");
  const [editAvatarPreference, setEditAvatarPreference] = useState<"photo" | "emoji">("emoji");
  const [editAvatarEmoji, setEditAvatarEmoji] = useState("🦁");
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);
  const [editExistingPhotoPreview, setEditExistingPhotoPreview] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  // Calculate age
  const getAge = (dobString: string | null) => {
    if (!dobString) return null;
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleCreateChild = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    startTransition(async () => {
      const res = await createChildProfileAction(name, pin, dob, gender);
      if (res?.error) {
        setCreateError(res.error);
        toast.error(res.error);
      } else if (res?.success) {
        toast.success(`Profil anak ${name} berhasil dibuat! 🧑‍🚀`);
        
        // Optimistically add to state (with basic structure, next reload will fetch actual full profile)
        const mockChild: ChildProfile = {
          id: res.id || String(Math.random()),
          family_id: "",
          name: name.trim(),
          pin_hash: "",
          avatar_url: null,
          avatar_preference: "emoji",
          avatar_emoji: "🦁",
          date_of_birth: dob,
          gender: gender,
          home_card_accent: "#8B5CF6",
          featured_task_id: null,
          attr_discipline: 0,
          attr_responsibility: 0,
          attr_independence: 0,
          attr_care: 0,
          attr_honesty: 0,
          archived_at: null,
          sort_order: nextChildSortOrder(childrenList),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        setChildrenList((prev) => [...prev, mockChild]);
        
        // Reset create inputs
        setName("");
        setPin("");
        setDob("");
        setGender("other");
        setIsCreateOpen(false);
      }
    });
  };

  const clearEditPhotoSelection = () => {
    setEditPhotoFile(null);
    setEditPhotoPreview(null);
    if (editPhotoInputRef.current) {
      editPhotoInputRef.current.value = "";
    }
  };

  const handleEditPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Berkas harus berupa gambar.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 10 MB.");
      return;
    }

    setEditPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setEditPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!editingChild?.avatar_url || !isChildAvatarStoragePath(editingChild.avatar_url)) {
      setEditExistingPhotoPreview(null);
      return;
    }

    let cancelled = false;
    const supabase = createClient();

    const cacheKey = `${STORAGE_BUCKETS.childAvatars}:${editingChild.avatar_url}`;
    void getCachedSignedUrl(
      cacheKey,
      async () => {
        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKETS.childAvatars)
          .createSignedUrl(editingChild.avatar_url!, 3600);
        return error ? null : data?.signedUrl ?? null;
      },
      3600,
    ).then((url) => {
      if (!cancelled) setEditExistingPhotoPreview(url);
    });

    return () => {
      cancelled = true;
    };
  }, [editingChild?.avatar_url]);

  const handleOpenEdit = (child: ChildProfile) => {
    setEditingChild(child);
    setEditName(child.name);
    setEditPin("");
    setEditDob(child.date_of_birth || "");
    setEditGender((child.gender as "female" | "male" | "other") || "other");
    setEditAvatarPreference((child.avatar_preference as "photo" | "emoji") || "emoji");
    setEditAvatarEmoji(child.avatar_emoji || "🦁");
    clearEditPhotoSelection();
    setEditError(null);
    setIsEditOpen(true);
  };

  const uploadChildAvatarPhoto = async (profileId: string, file: File) => {
    const compressedBlob = await compressImageToWebp(file);
    const compressedFile = new File([compressedBlob], "avatar.webp", {
      type: "image/webp",
    });
    const uploadPath = childAvatarStoragePath(profileId);
    const supabase = createClient();

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.childAvatars)
      .upload(uploadPath, compressedFile, {
        cacheControl: "3600",
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Upload foto gagal: ${uploadError.message}`);
    }

    const pathRes = await setChildProfileAvatarPathAction(profileId, uploadPath);
    if (pathRes?.error) {
      throw new Error(pathRes.error);
    }

    return uploadPath;
  };

  const handleUpdateChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChild) return;
    setEditError(null);

    if (
      editAvatarPreference === "photo" &&
      !editPhotoFile &&
      !editingChild.avatar_url
    ) {
      const message = "Unggah foto dari galeri terlebih dahulu.";
      setEditError(message);
      toast.error(message);
      return;
    }

    startTransition(async () => {
      try {
        let newAvatarPath = editingChild.avatar_url;

        if (editAvatarPreference === "photo" && editPhotoFile) {
          toast.loading("Mengunggah foto avatar...", { id: "avatar-upload" });
          newAvatarPath = await uploadChildAvatarPhoto(editingChild.id, editPhotoFile);
          toast.dismiss("avatar-upload");
        }

        const res = await updateChildProfileAction(
          editingChild.id,
          editName,
          editPin || undefined,
          editDob || undefined,
          editGender,
          editAvatarPreference,
          editAvatarEmoji
        );

        if (res?.error) {
          setEditError(res.error);
          toast.error(res.error);
        } else if (res?.success) {
          toast.success(`Profil anak ${editName} berhasil diperbarui! 🎉`);

          setChildrenList((prev) =>
            prev.map((c) =>
              c.id === editingChild.id
                ? {
                    ...c,
                    name: editName.trim(),
                    date_of_birth: editDob,
                    gender: editGender,
                    avatar_preference: editAvatarPreference,
                    avatar_emoji: editAvatarEmoji,
                    avatar_url: newAvatarPath,
                  }
                : c
            )
          );

          clearEditPhotoSelection();
          setIsEditOpen(false);
          setEditingChild(null);
        }
      } catch (err) {
        toast.dismiss("avatar-upload");
        const message =
          err instanceof Error ? err.message : "Gagal mengunggah foto avatar.";
        setEditError(message);
        toast.error(message);
      }
    });
  };

  const handleArchiveChild = (child: ChildProfile) => {
    if (
      !confirm(
        `Arsipkan profil ${child.name}? Profil disembunyikan dari beranda, tetapi riwayat misi, energi, dan target tetap tersimpan. Anda bisa memulihkannya dari Arsip.`,
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await archiveChildProfileAction(child.id);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(`Profil ${child.name} diarsipkan.`);
        setChildrenList((prev) => prev.filter((c) => c.id !== child.id));
        setArchivedList((prev) => [
          { ...child, archived_at: new Date().toISOString() },
          ...prev,
        ]);
      }
    });
  };

  const handleRestoreChild = (child: ChildProfile) => {
    startTransition(async () => {
      const res = await restoreChildProfileAction(child.id);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(`Profil ${child.name} berhasil dipulihkan!`);
        setArchivedList((prev) => prev.filter((c) => c.id !== child.id));
        setChildrenList((prev) =>
          [...prev, { ...child, archived_at: null }].sort(compareChildProfileOrder),
        );
      }
    });
  };

  const handleMoveChild = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= childrenList.length || isReordering) {
      return;
    }

    const previous = childrenList;
    const next = [...childrenList];
    const current = next[index];
    const swap = next[nextIndex];
    if (!current || !swap) return;

    next[index] = swap;
    next[nextIndex] = current;
    const ordered = next.map((item, order) => ({ ...item, sort_order: order }));
    setChildrenList(ordered);
    setIsReordering(true);

    startTransition(async () => {
      const res = await reorderChildProfilesAction(ordered.map((item) => item.id));
      setIsReordering(false);
      if (res?.error) {
        setChildrenList(previous);
        toast.error(res.error);
        return;
      }
      void queryClient.invalidateQueries({ queryKey: parentQueryKeys.all });
    });
  };

  const openCreateDialog = () => {
    setCreateError(null);
    setIsCreateOpen(true);
  };

  return (
    <>
    <div className="space-y-3">
      <ParentPageHeaderSync
        title="Kemajuan & Profil Anak"
        description="Profil, pesan, dan Mode Anak."
      />

      <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); setCreateError(null); }}>
          <DialogContent className="max-w-sm rounded-xl border border-border bg-white">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold text-center flex items-center justify-center gap-2 text-foreground">
                <UserPlus className="h-5 w-5 text-emerald-700" />
                Tambah Profil Anak Baru
              </DialogTitle>
              <DialogDescription className="text-center text-xs text-muted-foreground">
                Buat profil petualang baru agar anak dapat mulai membangun kebiasaan baik!
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateChild} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold text-foreground">Nama Lengkap / Panggilan</Label>
                <Input
                  id="name"
                  placeholder="Misal: Kakak Riri"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="border-border focus-visible:ring-ring h-10 rounded-xl bg-white"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pin" className="text-xs font-semibold text-foreground">PIN Child-lock (4 digit angka)</Label>
                <Input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  placeholder="••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  className="border-border focus-visible:ring-ring h-10 rounded-xl bg-white tracking-widest text-center text-lg font-semibold"
                  required
                />
                <p className="text-[11px] text-muted-foreground leading-snug">
                  PIN ini akan diminta setiap kali anak masuk/keluar dari Child Mode.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dob" className="text-xs font-semibold text-foreground">Tanggal Lahir</Label>
                  <Input
                    id="dob"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="border-border focus-visible:ring-ring h-10 rounded-xl bg-white text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="gender" className="text-xs font-semibold text-foreground">Jenis Kelamin</Label>
                  <select
                    id="gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="flex w-full rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold h-10 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="male">Laki-laki 👦</option>
                    <option value="female">Perempuan 👧</option>
                    <option value="other">Lainnya 🌟</option>
                  </select>
                </div>
              </div>

              {createError && (
                <p className="text-xs font-semibold text-red-600 text-center bg-red-50 p-2.5 rounded-lg border border-red-100" role="alert">
                  {createError}
                </p>
              )}

              <DialogFooter className="pt-2">
                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-11 rounded-xl"
                >
                  {isPending ? "Menyimpan Profil..." : "Buat Profil Anak"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

      {/* Profiles */}
      {childrenList.length === 0 ? (
        <PaEmpty title="Belum ada profil anak" icon={<User className="size-5" aria-hidden />}>
          Tambahkan profil anak pertama untuk mulai memberi misi dan memantau kemajuannya.
        </PaEmpty>
      ) : (
        <PaSection
          title="Anak"
          count={childrenList.length}
          action={
            childrenList.length > 1 ? (
              <span className="text-[11px] text-muted-foreground">Urutan = urutan di beranda</span>
            ) : undefined
          }
        >
          <ul className="space-y-2">
            {childrenList.map((child, index) => {
              const age = getAge(child.date_of_birth);
              const accent = child.home_card_accent || "#8B5CF6";
              const level =
                Math.floor(
                  (child.attr_discipline +
                    child.attr_responsibility +
                    child.attr_independence +
                    child.attr_care +
                    child.attr_honesty) /
                    5,
                ) + 1;
              const gender =
                child.gender === "female"
                  ? "Perempuan"
                  : child.gender === "male"
                    ? "Laki-laki"
                    : "Lainnya";

              return (
                <li key={child.id}>
                  <PaCard className="divide-y divide-border">
                    <div className="flex items-center gap-2.5 py-1.5 pl-3 pr-1">
                      <ChildAvatar
                        name={child.name}
                        avatarUrl={child.avatar_url}
                        avatarPreference={child.avatar_preference}
                        avatarEmoji={child.avatar_emoji}
                        accentColor={accent}
                        className="size-10 shrink-0 rounded-lg text-sm font-semibold text-white"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{child.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {age !== null ? `${age} th` : "Belum lahir"} · {gender} · Level {level}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(child)}
                        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground/80 transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                        title="Ubah profil"
                        aria-label={`Ubah profil ${child.name}`}
                      >
                        <Edit2 className="size-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchiveChild(child)}
                        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground/80 transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                        title="Arsipkan profil"
                        aria-label={`Arsipkan profil ${child.name}`}
                      >
                        <Archive className="size-4" aria-hidden />
                      </button>
                    </div>

                    <ChildStickyEditor
                      profileId={child.id}
                      childName={child.name}
                      initialMessage={
                        (child as ChildProfile & { parent_sticky_message?: string | null })
                          .parent_sticky_message ?? null
                      }
                    />

                    <div className="flex items-center gap-1 p-1.5">
                      <ChildModeEnterDialog
                        profileId={child.id}
                        childName={child.name}
                        className="flex-1"
                      />
                      {childrenList.length > 1 ? (
                        <>
                          <button
                            type="button"
                            disabled={isPending || isReordering || index === 0}
                            onClick={() => handleMoveChild(index, -1)}
                            aria-label={`Naikkan ${child.name}`}
                            title="Naikkan"
                            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground/80 transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ChevronUp className="size-4" aria-hidden />
                          </button>
                          <button
                            type="button"
                            disabled={isPending || isReordering || index === childrenList.length - 1}
                            onClick={() => handleMoveChild(index, 1)}
                            aria-label={`Turunkan ${child.name}`}
                            title="Turunkan"
                            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground/80 transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ChevronDown className="size-4" aria-hidden />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </PaCard>
                </li>
              );
            })}
          </ul>
        </PaSection>
      )}

      {archivedList.length > 0 && (
        <PaSection title="Arsip" count={archivedList.length}>
          <PaList>
            {archivedList.map((child) => (
              <li key={child.id} className="flex items-center gap-2.5 py-1.5 pl-3 pr-1.5">
                <ChildAvatar
                  name={child.name}
                  avatarUrl={child.avatar_url}
                  avatarPreference={child.avatar_preference}
                  avatarEmoji={child.avatar_emoji}
                  accentColor={child.home_card_accent || "#8B5CF6"}
                  className="size-8 shrink-0 rounded-lg text-xs font-semibold text-white opacity-60"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-foreground">{child.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Diarsipkan{" "}
                    {child.archived_at
                      ? new Date(child.archived_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleRestoreChild(child)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[13px] font-medium text-primary transition-colors hover:bg-muted disabled:opacity-50"
                >
                  <ArchiveRestore className="size-4" aria-hidden />
                  Pulihkan
                </button>
              </li>
            ))}
          </PaList>
        </PaSection>
      )}

    </div>

      {/* Bilah aksi di slot tetap atas navigasi bawah (lihat PaActionBar). */}
      <PaActionBar>
          <button
            type="button"
            data-compact
            onClick={openCreateDialog}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Tambah Profil
          </button>
      </PaActionBar>

      {/* Edit Child Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); if(!open) setEditingChild(null); }}>
        <DialogContent className="max-w-sm rounded-xl border border-border bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-center flex items-center justify-center gap-2 text-foreground">
              <Edit2 className="h-5 w-5 text-primary" />
              Ubah Profil: {editingChild?.name}
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-muted-foreground">
              Perbarui biodata dan preferensi penampilan karakter anak.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateChild} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="editName" className="text-xs font-semibold text-foreground">Nama Anak</Label>
              <Input
                id="editName"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="border-border focus-visible:ring-primary/40 h-10 rounded-xl bg-white"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="editPin" className="text-xs font-semibold text-foreground">PIN Baru (Kosongkan jika tidak diubah)</Label>
              <Input
                id="editPin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                placeholder="••••"
                value={editPin}
                onChange={(e) => setEditPin(e.target.value.replace(/\D/g, ""))}
                className="border-border focus-visible:ring-primary/40 h-10 rounded-xl bg-white tracking-widest text-center text-lg font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="editDob" className="text-xs font-semibold text-foreground">Tanggal Lahir</Label>
                <Input
                  id="editDob"
                  type="date"
                  value={editDob}
                  onChange={(e) => setEditDob(e.target.value)}
                  className="border-border focus-visible:ring-primary/40 h-10 rounded-xl bg-white text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="editGender" className="text-xs font-semibold text-foreground">Jenis Kelamin</Label>
                <select
                  id="editGender"
                  value={editGender}
                  onChange={(e) => setEditGender(e.target.value as any)}
                  className="flex w-full rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold h-10 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="male">Laki-laki 👦</option>
                  <option value="female">Perempuan 👧</option>
                  <option value="other">Lainnya 🌟</option>
                </select>
              </div>
            </div>

            {/* Avatar Preference */}
            <div className="space-y-2 pt-1 border-t border-border">
              <Label className="text-xs font-semibold text-foreground block">Avatar Tampilan</Label>
              
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditAvatarPreference("emoji")}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    editAvatarPreference === "emoji"
                      ? "bg-primary/10 border-border text-primary bg-primary/5"
                      : "bg-white border-border text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  <Smile className="h-4 w-4" />
                  Emoji Karakter
                </button>
                <button
                  type="button"
                  onClick={() => setEditAvatarPreference("photo")}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    editAvatarPreference === "photo"
                      ? "bg-primary/10 border-border text-primary bg-primary/5"
                      : "bg-white border-border text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  <ImageIcon className="h-4 w-4" />
                  Foto Galeri
                </button>
              </div>

              {/* Emoji Options */}
              {editAvatarPreference === "emoji" && (
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-semibold text-muted-foreground block">Pilih Emoji RPG:</span>
                  <div className="grid grid-cols-7 gap-1.5 max-h-24 overflow-y-auto p-1 bg-muted/50 border border-border rounded-xl">
                    {EMOJI_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setEditAvatarEmoji(emoji)}
                        className={`h-8 w-8 text-lg flex items-center justify-center rounded-lg hover:bg-white transition-colors cursor-pointer ${
                          editAvatarEmoji === emoji ? "bg-white border border-primary/40 " : ""
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {editAvatarPreference === "photo" && (
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-semibold text-muted-foreground block">
                    Foto profil (disimpan privat di Supabase Storage):
                  </span>
                  <AnimatePresence mode="wait">
                    {editPhotoPreview || editExistingPhotoPreview ? (
                      <motion.div
                        key="avatar-preview"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="relative rounded-xl border border-border overflow-hidden bg-muted/50 flex items-center justify-center max-h-36"
                      >
                        <img
                          src={editPhotoPreview ?? editExistingPhotoPreview ?? ""}
                          alt="Pratinjau foto profil"
                          className="w-full h-full max-h-36 object-contain"
                        />
                        {editPhotoPreview ? (
                          <button
                            type="button"
                            onClick={clearEditPhotoSelection}
                            disabled={isPending}
                            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-600/90 text-white shadow hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
                            aria-label="Hapus foto yang dipilih"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </motion.div>
                    ) : (
                      <motion.button
                        key="avatar-uploader"
                        type="button"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={() => editPhotoInputRef.current?.click()}
                        disabled={isPending}
                        className="w-full rounded-xl border-2 border-dashed border-border hover:border-primary/40 hover:bg-primary/5 transition-colors p-4 text-center cursor-pointer flex flex-col items-center justify-center space-y-1.5 bg-muted/50 disabled:opacity-50"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/5 text-primary">
                          <Camera className="h-4 w-4" />
                        </div>
                        <p className="text-xs font-semibold text-foreground leading-none">
                          Pilih Foto dari Galeri
                        </p>
                        <p className="text-[11px] text-muted-foreground leading-normal">
                          JPG, PNG, atau WebP — maks. 10 MB
                        </p>
                      </motion.button>
                    )}
                  </AnimatePresence>
                  <input
                    ref={editPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleEditPhotoChange}
                    className="hidden"
                  />
                  {editExistingPhotoPreview && !editPhotoPreview ? (
                    <button
                      type="button"
                      onClick={() => editPhotoInputRef.current?.click()}
                      disabled={isPending}
                      className="text-[11px] font-semibold text-primary hover:text-primary cursor-pointer disabled:opacity-50"
                    >
                      Ganti foto
                    </button>
                  ) : null}
                </div>
              )}
            </div>

            {editError && (
              <p className="text-xs font-semibold text-red-600 text-center bg-red-50 p-2.5 rounded-lg border border-red-100" role="alert">
                {editError}
              </p>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                disabled={isPending}
                className="w-full bg-primary hover:bg-primary text-primary-foreground font-semibold h-11 rounded-xl"
              >
                {isPending ? "Menyimpan Perubahan..." : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
