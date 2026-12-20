"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { childQueryKeys } from "@/lib/child/query-keys";
import { fetchChildTaskClient } from "@/lib/child/prefetch-child-queries";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { AnimatePresence, m } from "@/lib/motion";
import { ChildMotionRoot } from "@/components/child/child-motion-root";
import {
  ArrowLeft,
  Camera,
  Upload,
  Zap,
  CheckCircle2,
  Trash2,
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { submitTaskEvidenceAction } from "@/app/child/actions";
import type { Task } from "@/types/database";
import {
  formatMaxSubmissionsLabel,
  getFrequencyDisplayLabel,
} from "@/lib/tasks/mission-frequency";
import { isUnpaidReward } from "@/lib/energy";

interface ChildMissionCompleteViewProps {
  taskId: string;
  initialTask?: Task | null;
}

export function ChildMissionCompleteView({
  taskId,
  initialTask = null,
}: ChildMissionCompleteViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profileId } = useChildModeStore();

  const [task, setTask] = useState<Task | null>(initialTask);
  const [loading, setLoading] = useState(!initialTask);
  const [notes, setNotes] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [isSuccess, setIsSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  useEffect(() => {
    if (!taskId) return;
    if (initialTask) {
      setTask(initialTask);
      setLoading(false);
      return;
    }

    const cached = queryClient.getQueryData<Task>(childQueryKeys.task(taskId));
    if (cached) {
      setTask(cached);
      setLoading(false);
      return;
    }

    async function loadTaskDetails() {
      try {
        setLoading(true);
        const data = await fetchChildTaskClient(taskId);
        if (data) {
          setTask(data);
          queryClient.setQueryData(childQueryKeys.task(taskId), data);
        }
      } catch (err) {
        console.error("Error loading task details:", err);
        toast.error("Gagal memuat detail misi.");
      } finally {
        setLoading(false);
      }
    }

    void loadTaskDetails();
  }, [taskId, initialTask, queryClient]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Berkas harus berupa gambar.");
      return;
    }

    setSelectedImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Berkas harus berupa gambar.");
      return;
    }

    setSelectedImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Client-side image compression to WebP using HTML5 Canvas
  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      setIsCompressing(true);
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 1024;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              setIsCompressing(false);
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Canvas compression failed"));
              }
            },
            "image/webp",
            0.75 // 75% quality is perfect balance of size and clarity
          );
        };
        img.onerror = (err) => {
          setIsCompressing(false);
          reject(err);
        };
      };
      reader.onerror = (err) => {
        setIsCompressing(false);
        reject(err);
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileId || !task) return;

    startTransition(async () => {
      try {
        let evidenceUrl: string | null = null;

        // If there is an image to upload, compress and upload it first
        if (selectedImage) {
          toast.loading("Mengompresi bukti foto...", { id: "submit-task" });
          const compressedBlob = await compressImage(selectedImage);
          const compressedFile = new File([compressedBlob], "evidence.webp", {
            type: "image/webp",
          });

          toast.loading("Mengunggah bukti foto...", { id: "submit-task" });
          const fileExt = "webp";
          const uniqueId = Math.random().toString(36).substring(2, 15);
          const uploadPath = `${task.id}/${uniqueId}.${fileExt}`;

          const { data: uploadData, error: uploadError } = await supabase.storage
            .from("task-evidence")
            .upload(uploadPath, compressedFile, {
              cacheControl: "3600",
              upsert: false,
            });

          if (uploadError) {
            console.error("Storage upload error:", uploadError);
            throw new Error(`Upload bukti foto gagal: ${uploadError.message}`);
          }

          const { data } = supabase.storage
            .from("task-evidence")
            .getPublicUrl(uploadPath);

          evidenceUrl = data.publicUrl;
        }

        toast.loading("Mengirim misi...", { id: "submit-task" });

        const res = await submitTaskEvidenceAction(
          task.id,
          profileId,
          notes,
          evidenceUrl
        );

        if (res?.error) {
          toast.error(res.error, { id: "submit-task" });
        } else {
          toast.success("Misi berhasil dikirim! 🚀", { id: "submit-task" });
          // Daftar misi dan ringkasan "Misi hari ini" di beranda ikut berubah.
          void queryClient.invalidateQueries({ queryKey: childQueryKeys.missions(profileId) });
          void queryClient.invalidateQueries({ queryKey: childQueryKeys.home(profileId) });
          setIsSuccess(true);
          setTimeout(() => {
            router.push("/child/missions");
          }, 900);
        }
      } catch (err: any) {
        console.error("Error submitting mission:", err);
        toast.error(err.message || "Terjadi kesalahan saat mengirim misi.", { id: "submit-task" });
      }
    });
  };

  if (loading) {
    return <PageLoadingSkeleton variant="child" className="min-h-[50vh]" />;
  }

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-3xl space-y-3">
        <p className="text-sm font-semibold text-slate-700">Misi tidak ditemukan.</p>
        <Button onClick={() => router.back()} className="bg-emerald-700 text-white rounded-xl">
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <ChildMotionRoot>
    <div className="space-y-6">
      {/* Back navigation */}
      <button
        onClick={() => router.back()}
        disabled={isPending || isSuccess}
        className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900 disabled:opacity-50 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Misi
      </button>

      <AnimatePresence mode="wait">
        {isSuccess ? (
          <m.div
            key="success-celebration"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center p-10 text-center rounded-3xl border border-emerald-100 bg-white shadow-xl space-y-4"
          >
            <m.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="rounded-full bg-emerald-50 p-5 border-2 border-emerald-500 text-emerald-600 shadow-md shadow-emerald-500/10"
            >
              <CheckCircle2 className="h-16 w-16 fill-emerald-100" />
            </m.div>
            
            <div className="space-y-2">
              <h3 className="font-kid text-2xl font-bold text-stone-900">Misi Terkirim! 🚀</h3>
              <p className="text-xs font-semibold text-slate-500 max-w-[280px]">
                Hebat sekali! Bukti misimu sudah dikirim ke Papa/Mama untuk ditinjau.
              </p>
            </div>

            {/* Micro Sparkles */}
            <div className="flex gap-1.5 items-center bg-amber-50 border border-amber-200/50 rounded-full px-3 py-1 text-sm font-black text-amber-800">
              <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
              <span>
                {isUnpaidReward(task.reward_points)
                  ? "Papa/Mama akan melihat laporanmu."
                  : `Dapatkan +${task.reward_points} ⚡ energi setelah disetujui!`}
              </span>
            </div>
          </m.div>
        ) : (
          <m.div
            key="mission-form"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Mission Info Card */}
            <Card className="overflow-hidden rounded-[1.75rem] border-2 border-[#F0E4D3] bg-white shadow-[0_4px_0_#F0E4D3]">
              <CardContent className="p-4 flex justify-between items-start gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">
                    {task.category}
                  </span>
                  <h3 className="font-kid text-xl font-semibold text-stone-900 leading-snug">
                    {task.title}
                  </h3>
                  {task.frequency_type && (
                    <p className="text-sm font-semibold text-slate-400">
                      Rutinitas: {getFrequencyDisplayLabel(task.frequency_type)} •{" "}
                      {formatMaxSubmissionsLabel(
                        task.max_submissions_per_period,
                        task.frequency_type,
                      )}
                    </p>
                  )}
                </div>

                {isUnpaidReward(task.reward_points) ? (
                  <div className="shrink-0 rounded-2xl border border-slate-200 bg-slate-50 p-2 px-3 text-xs font-bold text-slate-500">
                    Tanpa energi
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-1 bg-amber-50 border border-amber-200/50 rounded-2xl p-2 px-3 shadow-inner">
                    <Zap className="h-4.5 w-4.5 text-amber-500 fill-amber-500" aria-hidden />
                    <span className="font-kid text-lg font-semibold text-amber-950">+{task.reward_points}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Submission Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Photo Evidence Uploader */}
              <Card className="overflow-hidden rounded-[1.75rem] border-2 border-[#F0E4D3] bg-white shadow-[0_4px_0_#F0E4D3]">
                <CardContent className="p-5 space-y-3">
                  <label className="font-kid text-base font-semibold text-stone-900 block">
                    Unggah Bukti Foto 📸 <span className="text-slate-400 font-medium">(Opsional tapi direkomendasikan)</span>
                  </label>

                  <AnimatePresence mode="wait">
                    {imagePreview ? (
                      <m.div
                        key="image-preview"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 flex items-center justify-center max-h-60"
                      >
                        <img
                          src={imagePreview}
                          alt="Pratinjau Bukti"
                          className="w-full h-full max-h-60 object-contain"
                        />
                        {/* Remove image button */}
                        <button
                          type="button"
                          onClick={clearImage}
                          disabled={isPending}
                          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-red-600/90 text-white shadow hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </m.div>
                    ) : (
                      <m.div
                        key="uploader-area"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-2xl border-2 border-dashed border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/10 transition-colors p-6 text-center cursor-pointer flex flex-col items-center justify-center space-y-2 bg-slate-50/30"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment" // Auto opens back camera on mobile
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                          <Camera className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-base font-semibold text-stone-800 leading-none">Ambil Foto atau Upload</p>
                          <p className="text-sm text-slate-400 leading-normal">
                            Tap untuk buka Kamera / Drag & drop berkas foto bukti disini
                          </p>
                        </div>
                      </m.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>

              {/* Child Notes */}
              <Card className="overflow-hidden rounded-[1.75rem] border-2 border-[#F0E4D3] bg-white shadow-[0_4px_0_#F0E4D3]">
                <CardContent className="p-5 space-y-2.5">
                  <label htmlFor="notes" className="font-kid text-base font-semibold text-stone-900 flex items-center gap-1.5 leading-none">
                    <FileText className="h-4.5 w-4.5 text-slate-500" />
                    Kirim Catatan Ke Papa & Mama:
                  </label>
                  <textarea
                    id="notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Aku sudah cuci piring makan siangku ya Pa! / Sudah salat Zuhur tepat waktu Ma."
                    className="w-full text-base p-3.5 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-slate-50/20 text-slate-800 placeholder-slate-400 font-medium leading-relaxed resize-none"
                    disabled={isPending}
                  />
                </CardContent>
              </Card>

              {/* Submit Action */}
              <Button
                type="submit"
                disabled={isPending || isCompressing}
                className="kid-press w-full bg-emerald-600 hover:bg-emerald-600/95 text-white font-kid text-lg font-semibold h-14 rounded-2xl shadow-[0_4px_0_#047857] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-85"
              >
                {isPending || isCompressing ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>{isCompressing ? "Mengompresi Foto..." : "Menganalisis & Mengirim Misi..."}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4.5 w-4.5 text-amber-300 fill-amber-300" />
                    <span>Kirim Bukti Misi 🚀</span>
                  </>
                )}
              </Button>
            </form>
          </m.div>
        )}
      </AnimatePresence>
    </div>
    </ChildMotionRoot>
  );
}
