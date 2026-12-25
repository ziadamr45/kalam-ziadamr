"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { analyzeComment } from "@/lib/moderation";
import { getVisitorFingerprint } from "@/lib/fingerprint";
import { requestAuth, onAuthIntent } from "@/components/auth-gate";
import { formatArabicDate } from "@/lib/utils";
import { RankBadge } from "@/components/rank-badge";
import { FramedAvatar } from "@/components/avatar-frame";
import { SocialPlatformIcon } from "@/components/social-platform-icon";
import {
  SOCIAL_LINK_KEYS,
  SOCIAL_LINK_LABELS,
  type VerifiedSocialLinks,
} from "@/lib/verification-meta";

const subscribeDateHydration = () => () => {};
const clientDatesReady = () => true;
const serverDatesReady = () => false;

type PublicComment = {
  id: string;
  parentId?: string | null;
  content: string;
  createdAt: string;
  editedAt?: string | null;
  authorId: string | null;
  authorName: string;
  authorImage: string | null;
  authorFrame?: string | null;
  authorBio?: string | null;
  authorRank: string | null;
  isInspiring: boolean;
  authorVerified?: boolean;
  authorSealColor?: string | null;
  authorSealLabel?: string | null;
  authorIsVip?: boolean;
  authorBadgeTitle?: string | null;
  authorBadgeColor?: string | null;
  authorAccent?: string | null;
  authorCard?: { extendedBio: string | null; links: VerifiedSocialLinks } | null;
  selfPinned?: boolean;
  likes: number;
  dislikes: number;
};

function MiniSpinner({ size = 12 }: { size?: number }) {
  return (
    <svg
      className="animate-spin motion-reduce:animate-none shrink-0"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function VerifiedSeal({ color, title }: { color: string; title: string }) {
  return (
    <span title={`${title} — حساب موثّق رسميًا`} aria-label={`حساب موثق: ${title}`}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill={color} aria-hidden className="shrink-0">
        <path d="M12 1.5l2.5 2.1 3.2-.4 1.2 3 3 1.2-.4 3.2L23.5 12l-2 2.4.4 3.2-3 1.2-1.2 3-3.2-.4L12 23.5l-2.5-2.1-3.2.4-1.2-3-3-1.2.4-3.2L.5 12l2-2.4-.4-3.2 3-1.2 1.2-3 3.2.4L12 1.5z" />
        <path d="M10.6 15.7l-3-3 1.3-1.3 1.7 1.7 4.5-4.5 1.3 1.3-5.8 5.8z" fill="#fff" />
      </svg>
    </span>
  );
}

const REPORT_REASONS = ["إساءة أو لغة غير لائقة", "إعلان أو سبام", "مخالفة القيم", "سبب آخر"];
const CUSTOM_REASON = "سبب آخر";

export function CommentsSection({
  articleId,
  articleSlug,
  initialComments,
  isLoggedIn,
}: {
  articleId: string;
  articleSlug?: string;
  initialComments: PublicComment[];
  isLoggedIn?: boolean;
}) {
  const { data: session, status: authStatus } = useSession();
  const authLoading = authStatus === "loading";
  const datesReady = useSyncExternalStore(subscribeDateHydration, clientDatesReady, serverDatesReady);
  const [comments, setComments] = useState(initialComments);
  useEffect(() => {
    setComments(initialComments);
  }, [initialComments]);
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"idle" | "blocked" | "sending" | "sent" | "error">("idle");
  const [blockReason, setBlockReason] = useState<string>("");
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [reportBusy, setReportBusy] = useState<string | null>(null);
  const [reportSent, setReportSent] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [impactNote, setImpactNote] = useState<string>("");
  const [cardFor, setCardFor] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  /* الردود على نمط فيسبوك ويوتيوب: مطوية افتراضيًا + مستوى واحد مع إشارة @الاسم */
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const [replyFor, setReplyFor] = useState<{ commentId: string; rootId: string; authorName: string } | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replyBusy, setReplyBusy] = useState<string | null>(null);
  const [replySentFor, setReplySentFor] = useState<string | null>(null);
  const [honey, setHoney] = useState("");

  /* فتح الردود تلقائيًا + تمرير وتمييز التعليق أو الرد المستهدف عند الوصول عبر #comment-<id> أو من الإشعارات */
  useEffect(() => {
    let scrollTimer: number | null = null;
    let initTimer: number | null = null;

    const focusCommentById = (targetId: string) => {
      if (!targetId) return;
      const target = comments.find((c) => c.id === targetId);
      if (!target) return;

      try {
        if (window.sessionStorage.getItem("kalam_focus_comment") === targetId) {
          window.sessionStorage.removeItem("kalam_focus_comment");
        }
      } catch {}

      /* افتح الردود سواء كان الهدف ردًا داخل تعليق أم تعليقًا رئيسيًا لديه ردود */
      const parentToOpen = target.parentId
        ? target.parentId
        : comments.some((c) => c.parentId === target.id)
          ? target.id
          : null;

      if (parentToOpen) {
        setExpandedReplies((prev) => (prev[parentToOpen] ? prev : { ...prev, [parentToOpen]: true }));
      }

      if (scrollTimer !== null) window.clearTimeout(scrollTimer);

      let attempts = 0;
      const tryScrollAndHighlight = () => {
        const el = document.getElementById(`comment-${targetId}`);
        if (!el) {
          if (attempts < 12) {
            attempts += 1;
            scrollTimer = window.setTimeout(tryScrollAndHighlight, 90);
          }
          return;
        }
        scrollTimer = null;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightedId(targetId);
        if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = window.setTimeout(() => {
          highlightTimerRef.current = null;
          setHighlightedId((curr) => (curr === targetId ? null : curr));
        }, 5000);
      };

      scrollTimer = window.setTimeout(tryScrollAndHighlight, parentToOpen ? 140 : 60);
    };

    const focusFromLocationOrPending = () => {
      const m = window.location.hash.match(/^#comment-([a-zA-Z0-9_-]+)$/);
      if (m?.[1]) {
        focusCommentById(m[1]);
        return;
      }
      try {
        const pending = window.sessionStorage.getItem("kalam_focus_comment");
        if (pending) focusCommentById(pending);
      } catch {}
    };

    const onCustomFocus = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id;
      if (id) focusCommentById(id);
    };

    focusFromLocationOrPending();
    /* جولة احتياطية قصيرة بعد استقرار التوجيه في Next.js App Router */
    initTimer = window.setTimeout(focusFromLocationOrPending, 320);
    window.addEventListener("hashchange", focusFromLocationOrPending);
    window.addEventListener("kalam:focus-comment", onCustomFocus);
    return () => {
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      if (initTimer !== null) window.clearTimeout(initTimer);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = null;
      }
      window.removeEventListener("hashchange", focusFromLocationOrPending);
      window.removeEventListener("kalam:focus-comment", onCustomFocus);
    };
  }, [comments]);

  const [myVotes, setMyVotes] = useState<Record<string, "LIKE" | "DISLIKE">>({});
  const [voteCounts, setVoteCounts] = useState<Record<string, { likes: number; dislikes: number }>>(
    () => Object.fromEntries(initialComments.map((c) => [c.id, { likes: c.likes, dislikes: c.dislikes }])),
  );
  const voteSeqRef = useRef<Record<string, number>>({});
  const [voteNotice, setVoteNotice] = useState<string | null>(null);

  const hasSessionUser = Boolean(session?.user);
  const loggedIn = (isLoggedIn ?? true) && hasSessionUser;
  const myId = session?.user?.id ?? null;

  const autoGrow = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  };

  const [canSelfPin, setCanSelfPin] = useState(false);
  const [pinBusy, setPinBusy] = useState<{ id: string; pin: boolean } | null>(null);
  useEffect(() => {
    if (!loggedIn) {
      setCanSelfPin(false);
      return;
    }
    fetch("/api/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCanSelfPin(Boolean(d?.canSelfPin)))
      .catch(() => {});
  }, [loggedIn]);

  const togglePin = async (commentId: string, pin: boolean) => {
    if (pinBusy) return;
    setPinBusy({ id: commentId, pin });
    const prevComments = comments;
    const nextComments = comments
      .map((c) => {
        if (c.id === commentId) return { ...c, selfPinned: pin };
        if (pin && myId && c.authorId === myId && c.selfPinned) return { ...c, selfPinned: false };
        return c;
      })
      .sort(
        (a, b) =>
          Number(Boolean(b.isInspiring)) - Number(Boolean(a.isInspiring)) ||
          Number(Boolean(b.selfPinned)) - Number(Boolean(a.selfPinned)) ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    setComments(nextComments);
    try {
      const res = await fetch(`/api/comments/${commentId}/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setComments(prevComments);
        setVoteNotice(data?.error ?? "تعذر تحديث التثبيت. جرّب مرة أخرى.");
        window.setTimeout(() => setVoteNotice(null), 5000);
      }
    } catch {
      setComments(prevComments);
      setVoteNotice("تعذر تحديث التثبيت. تحقق من اتصالك.");
      window.setTimeout(() => setVoteNotice(null), 5000);
    } finally {
      setPinBusy(null);
    }
  };

  const deleteOwnComment = async (commentId: string) => {
    if (deleteBusy) return;
    setDeleteBusy(commentId);
    try {
      const res = await fetch(`/api/comments?id=${encodeURIComponent(commentId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setVoteNotice(data?.error ?? "تعذر حذف التعليق. جرّب مرة أخرى.");
        window.setTimeout(() => setVoteNotice(null), 5000);
        return;
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId && c.parentId !== commentId));
      setDeleteConfirm(null);
    } catch {
      setVoteNotice("تعذر حذف التعليق. تحقق من اتصالك.");
      window.setTimeout(() => setVoteNotice(null), 5000);
    } finally {
      setDeleteBusy(null);
    }
  };

  const saveEditComment = async (commentId: string) => {
    if (editBusy || !editContent.trim()) return;
    const verdict = analyzeComment(editContent);
    if (verdict.status === "REJECT") {
      setEditError(verdict.reasons[0] ?? "التعليق يخالف أدب الحوار");
      return;
    }
    setEditBusy(commentId);
    setEditError(null);
    try {
      const res = await fetch("/api/comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: commentId, content: editContent.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditError(data?.error ?? "تعذر حفظ التعديل. جرّب مرة أخرى.");
        return;
      }
      if (data?.comment?.status === "PENDING") {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        setVoteNotice("تم حفظ تعديلك وسيمرّ على المراجعة قبل الظهور مجددًا.");
        window.setTimeout(() => setVoteNotice(null), 5000);
      } else {
        const editedAt = (data?.comment?.editedAt as string | undefined) ?? new Date().toISOString();
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, content: editContent.trim(), editedAt } : c)),
        );
      }
      setEditId(null);
      setEditContent("");
    } catch {
      setEditError("تعذر حفظ التعديل. تحقق من اتصالك.");
    } finally {
      setEditBusy(null);
    }
  };

  const submitReply = async (target: { commentId: string; rootId: string }) => {
    if (replyBusy || !replyContent.trim()) return;
    const verdict = analyzeComment(replyContent);
    if (verdict.status === "REJECT") {
      setReplyError(verdict.reasons[0] ?? "الرد يخالف أدب الحوار");
      return;
    }
    setReplyBusy(target.commentId);
    setReplyError(null);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleId,
          parentId: target.commentId,
          content: replyContent.trim(),
          fp: getVisitorFingerprint(),
          honey,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReplyError(data?.error ?? "تعذر إرسال الرد. جرّب مرة أخرى.");
        return;
      }
      setReplyContent("");
      setReplyFor(null);
      setReplySentFor(target.rootId);
      setExpandedReplies((prev) => ({ ...prev, [target.rootId]: true }));
      setVoteNotice(data?.message ?? "تم إرسال ردك بنجاح.");
      window.setTimeout(() => setVoteNotice(null), 5000);
    } catch {
      setReplyError("تعذر إرسال الرد. تحقق من اتصالك.");
    } finally {
      setReplyBusy(null);
    }
  };

  useEffect(() => {
    fetch(`/api/comments/votes?articleId=${encodeURIComponent(articleId)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.myVotes) setMyVotes(d.myVotes);
        if (d?.counts && typeof d.counts === "object") {
          setVoteCounts((prev) => {
            const next = { ...prev };
            for (const [id, c] of Object.entries(d.counts as Record<string, { likes: number; dislikes: number }>)) {
              next[id] = c;
            }
            return next;
          });
        }
      })
      .catch(() => {});
  }, [articleId, loggedIn]);

  const onContentChange = (value: string) => {
    setContent(value);
    setStatus("idle");
    if (value.trim().length >= 3) {
      const verdict = analyzeComment(value);
      if (verdict.status === "REJECT") {
        setStatus("blocked");
        setBlockReason(verdict.reasons[0] ?? "التعليق يخالف أدب الحوار");
        return;
      }
    }
    setBlockReason("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "blocked" || !content.trim()) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, content: content.trim(), fp: getVisitorFingerprint(), honey }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setStatus("error");
        return;
      }
      if (!res.ok) {
        setBlockReason(data?.error ?? "تعذر إرسال التعليق");
        setStatus("blocked");
        return;
      }
      setStatus("sent");
      setContent("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      if (data?.impact?.awarded) {
        setImpactNote(`+${data.impact.points} رصيد أثر، ${data.impact.rankUp ? `وترقيت إلى «${data.impact.rank}»` : `رصيدك الآن ${data.impact.impactScore}`}`);
      }
    } catch {
      setStatus("error");
    }
  };

  const sendReport = async (commentId: string) => {
    if (reportBusy) return;
    setReportError(null);
    if (reportReason === CUSTOM_REASON && customReason.trim().length < 5) {
      setReportError("صف المخالفة بدقة في الحقل المخصص. الوصف إلزامي.");
      return;
    }
    setReportBusy(commentId);
    try {
      const res = await fetch("/api/comments/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commentId,
          reason: reportReason,
          details: reportReason === CUSTOM_REASON ? customReason.trim() : undefined,
          fp: getVisitorFingerprint(),
          honey,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setReportError(data?.error ?? "تعذر إرسال الإبلاغ. جرّب مرة أخرى.");
        return;
      }
      setReportSent(commentId);
      setReportFor(null);
      setCustomReason("");
    } catch {
      setReportError("تعذر إرسال الإبلاغ. تحقق من اتصالك.");
    } finally {
      setReportBusy(null);
    }
  };

  useEffect(
    () =>
      onAuthIntent((intent) => {
        if (intent.kind !== "comment") return;
        document.getElementById("comments")?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => {
          document.querySelector<HTMLTextAreaElement>("#comments form textarea")?.focus();
        }, 700);
      }),
    [],
  );

  const vote = async (commentId: string, value: "LIKE" | "DISLIKE") => {
    if (!loggedIn) {
      requestAuth({ kind: "vote-comment" });
      return;
    }

    const seq = (voteSeqRef.current[commentId] ?? 0) + 1;
    voteSeqRef.current[commentId] = seq;

    const prevVote = myVotes[commentId] ?? null;
    const prevCounts = voteCounts[commentId] ?? { likes: 0, dislikes: 0 };

    let nextVote: "LIKE" | "DISLIKE" | null = value;
    let nextLikes = prevCounts.likes;
    let nextDislikes = prevCounts.dislikes;
    if (prevVote === value) {
      nextVote = null;
      if (value === "LIKE") nextLikes = Math.max(0, nextLikes - 1);
      else nextDislikes = Math.max(0, nextDislikes - 1);
    } else {
      if (prevVote === "LIKE") nextLikes = Math.max(0, nextLikes - 1);
      if (prevVote === "DISLIKE") nextDislikes = Math.max(0, nextDislikes - 1);
      if (value === "LIKE") nextLikes += 1;
      else nextDislikes += 1;
    }

    setMyVotes((curr) => {
      const copy = { ...curr };
      if (nextVote) copy[commentId] = nextVote;
      else delete copy[commentId];
      return copy;
    });
    setVoteCounts((curr) => ({
      ...curr,
      [commentId]: { likes: nextLikes, dislikes: nextDislikes },
    }));

    try {
      const res = await fetch(`/api/comments/${commentId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      if (voteSeqRef.current[commentId] !== seq) return;
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setMyVotes((curr) => {
          const copy = { ...curr };
          if (prevVote) copy[commentId] = prevVote;
          else delete copy[commentId];
          return copy;
        });
        setVoteCounts((curr) => ({ ...curr, [commentId]: prevCounts }));
        setVoteNotice("سجّل الدخول أولًا لتفعيل التفاعل.");
        window.setTimeout(() => setVoteNotice(null), 6000);
        return;
      }
      if (!res.ok) {
        setMyVotes((curr) => {
          const copy = { ...curr };
          if (prevVote) copy[commentId] = prevVote;
          else delete copy[commentId];
          return copy;
        });
        setVoteCounts((curr) => ({ ...curr, [commentId]: prevCounts }));
        setVoteNotice(data?.error ?? "تعذر التصويت. جرّب مرة أخرى.");
        window.setTimeout(() => setVoteNotice(null), 6000);
        return;
      }
      setMyVotes((curr) => {
        const next = { ...curr };
        if (data.myVote) next[commentId] = data.myVote;
        else delete next[commentId];
        return next;
      });
      setVoteCounts((curr) => ({
        ...curr,
        [commentId]: { likes: data.likes ?? nextLikes, dislikes: data.dislikes ?? nextDislikes },
      }));
    } catch {
      if (voteSeqRef.current[commentId] !== seq) return;
      setMyVotes((curr) => {
        const copy = { ...curr };
        if (prevVote) copy[commentId] = prevVote;
        else delete copy[commentId];
        return copy;
      });
      setVoteCounts((curr) => ({ ...curr, [commentId]: prevCounts }));
      setVoteNotice("تعذر التصويت. تحقق من اتصالك.");
      window.setTimeout(() => setVoteNotice(null), 6000);
    }
  };

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesByParent = new Map<string, PublicComment[]>();
  for (const c of comments) {
    if (!c.parentId) continue;
    const list = repliesByParent.get(c.parentId) ?? [];
    list.push(c);
    repliesByParent.set(c.parentId, list);
  }
  for (const list of repliesByParent.values()) {
    list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  const openReplyBox = (c: PublicComment, isReply: boolean) => {
    if (!loggedIn) {
      requestAuth({ kind: "comment" });
      return;
    }
    const rootId = isReply ? (c.parentId || c.id) : c.id;
    if (replyFor?.commentId === c.id) {
      setReplyFor(null);
      setReplyError(null);
      return;
    }
    setReplyFor({ commentId: c.id, rootId, authorName: c.authorName });
    setReplyContent(isReply ? `@${c.authorName} ` : "");
    setReplyError(null);
    setReplySentFor(null);
  };

  const renderCommentCard = (c: PublicComment, isReply = false) => {
    const mine = Boolean(myId && c.authorId && c.authorId === myId);
    const counts = voteCounts[c.id] ?? { likes: c.likes, dislikes: c.dislikes };
    const myVote = myVotes[c.id] ?? null;
    const isEditing = editId === c.id;
    const childReplies = !isReply ? (repliesByParent.get(c.id) ?? []) : [];
    const repliesOpen = Boolean(expandedReplies[c.id]);
    const showVip = Boolean(c.authorIsVip && c.authorBadgeTitle);
    const showRank = Boolean(c.authorRank && c.authorRank !== "قارئ متأمل");
    const isFullCard = Boolean((c.authorVerified || c.authorIsVip) && c.authorCard);
    const cardOpen = cardFor === c.id;
    const isHighlighted = highlightedId === c.id;

    const baseStyle = c.authorAccent
      ? { background: "var(--surface)", borderColor: c.authorAccent, borderWidth: 2 }
      : mine
        ? {
            background: "color-mix(in srgb, var(--accent) 10%, var(--surface))",
            borderColor: "color-mix(in srgb, var(--accent) 45%, var(--border))",
          }
        : c.isInspiring
          ? { background: "var(--accent-soft)", borderColor: "var(--accent)" }
          : { background: "var(--surface)", borderColor: "var(--border)" };

    return (
      <li
        key={c.id}
        id={`comment-${c.id}`}
        className={`scroll-mt-28 rounded-2xl border shadow-soft transition-all duration-300 ${isReply ? "p-4" : "p-5"} ${isHighlighted ? "ring-[3px] ring-(--accent) ring-offset-2 ring-offset-(--bg) shadow-lift" : ""}`}
        style={
          isHighlighted
            ? {
                ...baseStyle,
                boxShadow: "0 0 0 4px color-mix(in srgb, var(--accent) 28%, transparent)",
              }
            : baseStyle
        }
      >
        {!isReply && c.selfPinned && (
          <p
            className="mb-3 flex items-center gap-1.5 text-xs font-bold"
            style={{ color: c.authorAccent ?? "var(--accent-strong)" }}
            title="مثبَّت من كاتبه — من مزايا الحسابات المميزة"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M16 3l5 5-1.4 1.4-1-1-4.2 4.2.6 4.6-1.4 1.4-3.5-3.5L6 19.4 4.6 18l4.3-4.1-3.5-3.5L6.8 9l4.6.6L15.6 5.4l-1-1L16 3z" />
            </svg>
            مثبَّت من كاتبه
          </p>
        )}
        {!isReply && c.isInspiring && (
          <p className="mb-3 flex items-center gap-1.5 text-xs font-bold" style={{ color: "var(--accent-strong)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 2l2.6 6.2L21 9l-4.9 4.3L17.5 20 12 16.6 6.5 20l1.4-6.7L3 9l6.4-.8L12 2z" />
            </svg>
            تعليق فكري ملهم، مثبَّت أعلى الحوار بتمييز التحرير
          </p>
        )}
        <div className="mb-2.5 flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            <FramedAvatar
              src={c.authorImage}
              alt={c.authorName}
              fallbackLetter={c.authorName.charAt(0)}
              frameId={c.authorFrame}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCardFor(cardOpen ? null : c.id)}
                  className="group inline-flex min-w-0 cursor-pointer items-center gap-1 text-right text-sm font-bold underline decoration-dotted decoration-from-font underline-offset-4 transition-colors hover:text-(--accent-strong) active:opacity-75"
                  style={{ color: cardOpen ? "var(--accent-strong)" : "var(--ink)" }}
                  title={isFullCard ? "اضغط لعرض البطاقة الفكرية الموسعة" : "اضغط لعرض بطاقة القارئ"}
                  aria-expanded={cardOpen}
                >
                  <span className="truncate">{c.authorName}</span>
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`shrink-0 transition-transform duration-200 ${cardOpen ? "rotate-180 opacity-100" : "opacity-55 group-hover:opacity-100"}`}
                    aria-hidden
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                {c.authorVerified && (
                  <VerifiedSeal
                    color={c.authorSealColor || "#2563EB"}
                    title={c.authorSealLabel || "حساب موثّق"}
                  />
                )}
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: "var(--ink-muted)" }}>
                <time dateTime={c.createdAt} className="inline-block min-w-20">{datesReady ? formatArabicDate(c.createdAt) : "\u00a0"}</time>
                {mine && (
                  <span className="font-semibold" style={{ color: "var(--accent-strong)" }}>
                    | تعليقك
                  </span>
                )}
                {c.editedAt && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{ background: "var(--bg-soft)", color: "var(--ink-muted)" }}
                    title={datesReady ? `عُدِّل في ${formatArabicDate(c.editedAt)}` : undefined}
                  >
                    (معدَّل)
                  </span>
                )}
              </p>
              {(showVip || showRank) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {showVip && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        background: `${c.authorBadgeColor || "#7C3AED"}1f`,
                        color: c.authorBadgeColor || "#7C3AED",
                      }}
                    >
                      {c.authorBadgeTitle}
                    </span>
                  )}
                  {showRank && <RankBadge rank={c.authorRank!} />}
                </div>
              )}
            </div>
          </div>

          {mine ? (
            deleteConfirm === c.id ? (
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={deleteBusy === c.id}
                  onClick={() => void deleteOwnComment(c.id)}
                  className="rounded-full px-2.5 py-1 font-bold text-white transition-opacity disabled:opacity-60"
                  style={{ background: "var(--danger, #b4443c)" }}
                >
                  {deleteBusy === c.id ? "جارٍ الحذف…" : "تأكيد الحذف"}
                </button>
                <button
                  type="button"
                  disabled={deleteBusy === c.id}
                  onClick={() => setDeleteConfirm(null)}
                  className="rounded-full border px-2.5 py-1 font-semibold"
                  style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (isEditing) {
                      setEditId(null);
                      setEditError(null);
                    } else {
                      setEditId(c.id);
                      setEditContent(c.content);
                      setEditError(null);
                      setDeleteConfirm(null);
                    }
                  }}
                  className="no-touch-grow flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors hover:border-(--accent) hover:bg-(--accent-soft) active:scale-95"
                  style={{
                    background: isEditing ? "var(--accent-soft)" : "var(--bg-soft)",
                    borderColor: isEditing ? "var(--accent)" : "var(--border)",
                    color: isEditing ? "var(--accent-strong)" : "var(--ink)",
                  }}
                  title="تعديل تعليقي"
                  aria-label="تعديل تعليقي"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    shapeRendering="geometricPrecision"
                    aria-hidden
                  >
                    <path d="M11.5 2.5a1.5 1.5 0 0 1 2 2L5.5 12.5 2.5 13.5l1-3 8-8Z" />
                    <path d="M9.5 4.5l2 2" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirm(c.id);
                    setEditId(null);
                  }}
                  className="no-touch-grow flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors hover:border-red-500/40 hover:bg-red-500/10 active:scale-95"
                  style={{
                    background: "var(--bg-soft)",
                    borderColor: "var(--border)",
                    color: "var(--danger, #b4443c)",
                  }}
                  title="حذف تعليقي"
                  aria-label="حذف تعليقي"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    shapeRendering="geometricPrecision"
                    aria-hidden
                  >
                    <path d="M2.5 4.5h11" />
                    <path d="M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5" />
                    <path d="M4 4.5l.7 8.2a1.3 1.3 0 0 0 1.3 1.3h4a1.3 1.3 0 0 0 1.3-1.3L12 4.5" />
                    <path d="M6.75 7.25v4" />
                    <path d="M9.25 7.25v4" />
                  </svg>
                </button>
              </div>
            )
          ) : reportSent === c.id ? (
            <span className="shrink-0 text-xs" style={{ color: "var(--accent-strong)" }}>
              تم استلام الإبلاغ، شكرًا لك
            </span>
          ) : (
            <button
              onClick={() => {
                setReportFor(reportFor === c.id ? null : c.id);
                setReportError(null);
              }}
              className="no-touch-grow flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors hover:border-(--accent) hover:bg-(--accent-soft) active:scale-95"
              style={{
                background: "var(--bg-soft)",
                borderColor: "var(--border)",
                color: "var(--ink-muted)",
              }}
              title="إبلاغ عن التعليق"
              aria-label="إبلاغ عن التعليق"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                shapeRendering="geometricPrecision"
                aria-hidden
              >
                <path d="M3.5 14V2.5" />
                <path d="M3.5 3h8.5l-1.5 3 1.5 3H3.5" />
              </svg>
            </button>
          )}
        </div>

        {cardOpen && isFullCard && c.authorCard && (
          <div
            className="mb-3 rounded-2xl border p-4 text-right animate-fade-in"
            style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p
                className="flex items-center gap-1.5 text-[11px] font-bold"
                style={{ color: c.authorVerified ? (c.authorSealColor || "#2563EB") : (c.authorBadgeColor || "#7C3AED") }}
              >
                {c.authorVerified ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 1.5l2.5 2.1 3.2-.4 1.2 3 3 1.2-.4 3.2L23.5 12l-2 2.4.4 3.2-3 1.2-1.2 3-3.2-.4L12 23.5l-2.5-2.1-3.2.4-1.2-3-3-1.2.4-3.2L.5 12l2-2.4-.4-3.2 3-1.2 1.2-3 3.2.4L12 1.5z" />
                    <path d="M10.6 15.7l-3-3 1.3-1.3 1.7 1.7 4.5-4.5 1.3 1.3-5.8 5.8z" fill="#fff" />
                  </svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 2l2.6 6.2L21 9l-4.9 4.3L17.5 20 12 16.6 6.5 20l1.4-6.7L3 9l6.4-.8L12 2z" />
                  </svg>
                )}
                بطاقة {c.authorVerified ? (c.authorSealLabel || "حساب موثّق") : (c.authorBadgeTitle || "عضوية مميزة")}
              </p>
              <button
                type="button"
                onClick={() => setCardFor(null)}
                className="rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors hover:bg-(--accent-soft)"
                style={{ color: "var(--ink-muted)" }}
                aria-label="إغلاق البطاقة"
              >
                إغلاق
              </button>
            </div>
            {c.authorCard.extendedBio ? (
              <p className="whitespace-pre-line text-[13px] leading-7" style={{ color: "var(--ink)" }}>
                {c.authorCard.extendedBio}
              </p>
            ) : c.authorBio ? (
              <p className="whitespace-pre-line text-[13px] leading-7" style={{ color: "var(--ink)" }}>
                {c.authorBio}
              </p>
            ) : (
              <p className="text-[12px]" style={{ color: "var(--ink-muted)" }}>
                لم يكتب صاحب هذه البطاقة نبذته الفكرية الموسعة بعد.
              </p>
            )}
            {SOCIAL_LINK_KEYS.some((k) => c.authorCard?.links?.[k]) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {SOCIAL_LINK_KEYS.map((k) => {
                  const href = c.authorCard?.links?.[k];
                  if (!href) return null;
                  return (
                    <a
                      key={k}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition-all hover:-translate-y-0.5"
                      style={{ borderColor: "var(--border)", color: "var(--accent-strong)" }}
                    >
                      <SocialPlatformIcon platform={k} size={12} />
                      <span>{SOCIAL_LINK_LABELS[k]}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {cardOpen && !isFullCard && (
          <div
            className="mb-3 rounded-2xl border p-3.5 text-right animate-fade-in"
            style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <FramedAvatar
                  src={c.authorImage}
                  alt={c.authorName}
                  fallbackLetter={c.authorName.charAt(0)}
                  frameId={c.authorFrame}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold" style={{ color: "var(--ink)" }}>
                    {c.authorName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <RankBadge rank={c.authorRank || "قارئ متأمل"} />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCardFor(null)}
                className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors hover:bg-(--accent-soft)"
                style={{ color: "var(--ink-muted)" }}
                aria-label="إغلاق البطاقة"
              >
                إغلاق
              </button>
            </div>
            <p
              className="mt-2.5 text-xs leading-6"
              style={{ color: c.authorBio ? "var(--ink)" : "var(--ink-muted)" }}
            >
              {c.authorBio ? c.authorBio.slice(0, 200) : "لم يكتب نبذته الفكرية بعد."}
            </p>
          </div>
        )}

        {isEditing ? (
          <div className="mt-2">
            <textarea
              value={editContent}
              onChange={(e) => {
                setEditContent(e.target.value);
                setEditError(null);
              }}
              rows={3}
              maxLength={1200}
              className="w-full resize-none rounded-xl border bg-transparent p-3 text-sm leading-8 outline-hidden transition-colors focus:border-(--accent)"
              style={{ borderColor: "var(--border)", color: "var(--ink)" }}
            />
            {editError && (
              <p className="mt-1.5 text-xs font-semibold" style={{ color: "#DC2626" }}>
                {editError}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] tabular-nums" style={{ color: "var(--ink-muted)" }}>
                {new Intl.NumberFormat("ar-EG").format(editContent.length)} / ١٬٢٠٠
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={editBusy === c.id}
                  onClick={() => {
                    setEditId(null);
                    setEditError(null);
                  }}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={editBusy === c.id || !editContent.trim()}
                  onClick={() => void saveEditComment(c.id)}
                  className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-white transition-opacity disabled:opacity-50"
                  style={{ background: "var(--accent)" }}
                >
                  {editBusy === c.id && <MiniSpinner size={12} />}
                  {editBusy === c.id ? "جارٍ الحفظ…" : "حفظ التعديل"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="font-body select-text leading-9" style={{ color: "var(--ink)" }}>
            {c.content}
          </p>
        )}

        {/* شريط التفاعل */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {!mine ? (
            <>
              <button
                onClick={() => void vote(c.id, "LIKE")}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 hover:scale-105"
                style={
                  myVote === "LIKE"
                    ? { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" }
                    : { background: "transparent", color: "var(--ink-muted)", borderColor: "var(--border)" }
                }
                title="إعجاب"
                aria-label="أبدى إعجابي بهذا التعليق"
                aria-pressed={myVote === "LIKE"}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill={myVote === "LIKE" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /></svg>
                <span>{counts.likes > 0 ? new Intl.NumberFormat("ar-EG").format(counts.likes) : "إعجاب"}</span>
              </button>
              <button
                onClick={() => void vote(c.id, "DISLIKE")}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 hover:scale-105"
                style={
                  myVote === "DISLIKE"
                    ? { background: "var(--bg-soft)", color: "var(--ink)", borderColor: "var(--ink-muted)" }
                    : { background: "transparent", color: "var(--ink-muted)", borderColor: "var(--border)" }
                }
                title="عدم إعجاب"
                aria-label="أبدى عدم إعجابي بهذا التعليق"
                aria-pressed={myVote === "DISLIKE"}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill={myVote === "DISLIKE" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: "rotate(180deg)" }}><path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /></svg>
                <span>{counts.dislikes > 0 ? new Intl.NumberFormat("ar-EG").format(counts.dislikes) : "لم يعجبني"}</span>
              </button>
              <button
                type="button"
                onClick={() => openReplyBox(c, isReply)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 hover:scale-105"
                style={
                  replyFor?.commentId === c.id
                    ? { background: "var(--accent-soft)", color: "var(--accent-strong)", borderColor: "var(--accent)" }
                    : { background: "transparent", color: "var(--ink-muted)", borderColor: "var(--border)" }
                }
                title={`الرد على ${c.authorName}`}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <polyline points="9 14 4 9 9 4" />
                  <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                </svg>
                <span>رد</span>
              </button>
            </>
          ) : (
            <>
              {counts.likes > 0 && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{ background: "var(--bg-soft)", color: "var(--ink-muted)" }}
                  title="إعجابات القرّاء بتعليقك"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
                  </svg>
                  {new Intl.NumberFormat("ar-EG").format(counts.likes)}
                </span>
              )}
              {!isReply && canSelfPin && (
                <button
                  onClick={() => togglePin(c.id, !c.selfPinned)}
                  disabled={pinBusy?.id === c.id}
                  className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all hover:scale-105 disabled:opacity-75"
                  style={
                    c.selfPinned
                      ? { background: c.authorAccent ?? "var(--accent)", color: "#fff", borderColor: c.authorAccent ?? "var(--accent)" }
                      : { background: "transparent", color: "var(--ink-muted)", borderColor: "var(--border)" }
                  }
                  title={c.selfPinned ? "فك التثبيت" : "ثبّت تعليقك أعلى النقاش"}
                >
                  {pinBusy?.id === c.id ? (
                    <>
                      <MiniSpinner size={13} />
                      <span>{pinBusy.pin ? "جارٍ التثبيت…" : "جارٍ الفك…"}</span>
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 3l5 5-1.4 1.4-1-1-4.2 4.2.6 4.6-1.4 1.4-3.5-3.5L6 19.4 4.6 18l4.3-4.1-3.5-3.5L6.8 9l4.6.6L15.6 5.4l-1-1L16 3z" /></svg>
                      <span>{c.selfPinned ? "مثبَّت" : "تثبيت"}</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>

        {replyFor?.commentId === c.id && (
          <div className="mt-3 rounded-xl border p-3.5" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
            <textarea
              value={replyContent}
              onChange={(e) => {
                setReplyContent(e.target.value);
                setReplyError(null);
              }}
              rows={2}
              maxLength={1200}
              placeholder={`اكتب ردك على ${replyFor.authorName}..`}
              className="w-full resize-none rounded-xl border bg-transparent p-2.5 text-sm leading-7 outline-hidden transition-colors focus:border-(--accent)"
              style={{ borderColor: "var(--border)", color: "var(--ink)" }}
            />
            {replyError && (
              <p className="mt-1.5 text-xs font-semibold" style={{ color: "#DC2626" }}>
                {replyError}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] tabular-nums" style={{ color: "var(--ink-muted)" }}>
                {new Intl.NumberFormat("ar-EG").format(replyContent.length)} / ١٬٢٠٠ · يخضع للفحص الأخلاقي
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={replyBusy === c.id}
                  onClick={() => {
                    setReplyFor(null);
                    setReplyError(null);
                  }}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={replyBusy === c.id || !replyContent.trim()}
                  onClick={() => void submitReply(replyFor)}
                  className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-white transition-opacity disabled:opacity-50"
                  style={{ background: "var(--accent)" }}
                >
                  {replyBusy === c.id && <MiniSpinner size={12} />}
                  {replyBusy === c.id ? "جارٍ الإرسال…" : "إرسال الرد"}
                </button>
              </div>
            </div>
          </div>
        )}

        {!isReply && replySentFor === c.id && (
          <p className="mt-2.5 text-xs font-semibold" style={{ color: "var(--accent-strong)" }}>
            تم إرسال ردك بنجاح.
          </p>
        )}

        {reportFor === c.id && (
          <div className="mt-3 rounded-xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
            <p className="mb-2 text-xs font-bold" style={{ color: "var(--ink)" }}>
              سبب الإبلاغ:
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              {REPORT_REASONS.map((r) => (
                <button
                  key={r}
                  disabled={reportBusy === c.id}
                  onClick={() => {
                    setReportReason(r);
                    setReportError(null);
                  }}
                  className="rounded-full border px-3 py-1.5 text-xs transition-all disabled:opacity-60"
                  style={
                    reportReason === r
                      ? { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" }
                      : { color: "var(--ink-muted)", borderColor: "var(--border)" }
                  }
                >
                  {r}
                </button>
              ))}
            </div>
            {reportReason === CUSTOM_REASON && (
              <textarea
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setReportError(null);
                }}
                rows={2}
                maxLength={500}
                placeholder="صف المخالفة بدقة.."
                className="textarea-bordered mt-2 w-full resize-none rounded-xl border bg-transparent p-3 text-sm leading-7 outline-hidden transition-colors focus:border-(--accent)"
                style={{ borderColor: "var(--border)", color: "var(--ink)" }}
              />
            )}
            {reportError && (
              <p className="mt-2 text-xs font-semibold" style={{ color: "#DC2626" }}>
                {reportError}
              </p>
            )}
            <input
              type="text"
              name="website2"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honey}
              onChange={(e) => setHoney(e.target.value)}
              className="pointer-events-none absolute h-0 w-0 translate-x-[-9999px] opacity-0"
            />
            <button
              onClick={() => sendReport(c.id)}
              disabled={reportBusy === c.id}
              className="mt-2 flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-opacity disabled:opacity-75"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              {reportBusy === c.id && <MiniSpinner size={12} />}
              {reportBusy === c.id ? "جارٍ الإرسال…" : "إرسال الإبلاغ"}
            </button>
          </div>
        )}

        {/* ردود مطوية افتراضيًا على نهج فيسبوك ويوتيوب */}
        {!isReply && childReplies.length > 0 && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() =>
                setExpandedReplies((prev) => ({ ...prev, [c.id]: !prev[c.id] }))
              }
              aria-expanded={repliesOpen}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors hover:bg-(--accent-soft)"
              style={{ color: "var(--accent-strong)" }}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`transition-transform duration-200 ${repliesOpen ? "rotate-180" : ""}`}
                aria-hidden
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
              <span>
                {repliesOpen
                  ? "إخفاء الردود"
                  : childReplies.length === 1
                    ? "عرض رد واحد"
                    : `عرض الردود (${new Intl.NumberFormat("ar-EG").format(childReplies.length)})`}
              </span>
            </button>

            {repliesOpen && (
              <ul
                className="mt-3 space-y-3 border-r-2 pr-3 sm:mr-2 sm:pr-4"
                style={{ borderColor: "var(--border)" }}
              >
                {childReplies.map((r) => renderCommentCard(r, true))}
              </ul>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <section id="comments" className="page-chrome no-print mt-12 border-t pt-10" style={{ borderColor: "var(--border)" }}>
      <h2 className="font-ui mb-6 text-xl font-bold" style={{ color: "var(--ink)" }}>
        الحوار ({comments.length > 0 ? new Intl.NumberFormat("ar-EG").format(comments.length) : "لا تعليقات بعد"})
      </h2>

      {voteNotice && (
        <div
          className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border p-4 text-sm sm:flex-row sm:items-center"
          style={{ background: "var(--accent-soft)", borderColor: "var(--accent)", color: "var(--ink)" }}
          role="status"
        >
          <span className="leading-7">{voteNotice}</span>
          {!loggedIn && (
            <Link
              href={`/auth/login?callback=${encodeURIComponent(`/article/${articleSlug ?? ""}#comments`)}`}
              className="shrink-0 rounded-full px-4 py-2 text-xs font-bold shadow-soft transition-all hover:scale-105"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              تسجيل الدخول باستخدام Google
            </Link>
          )}
        </div>
      )}

      {authLoading && !hasSessionUser ? (
        <div
          className="mb-6 h-24 animate-pulse rounded-2xl border"
          style={{ background: "var(--bg-soft)", borderColor: "var(--border)" }}
          aria-hidden
        />
      ) : loggedIn ? (
        <form
          onSubmit={submit}
          className="mb-6 rounded-2xl border p-4 shadow-soft"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honey}
            onChange={(e) => setHoney(e.target.value)}
            className="pointer-events-none absolute h-0 w-0 translate-x-[-9999px] opacity-0"
          />
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
            onInput={(e) => autoGrow(e.currentTarget)}
            rows={2}
            maxLength={1200}
            placeholder="شاركنا رأيك أو تعقيبك..."
            className="min-h-[68px] max-h-[260px] w-full resize-none overflow-y-auto rounded-xl border bg-transparent p-3 text-sm leading-7 outline-hidden transition-colors focus:border-(--accent)"
            style={{ borderColor: "var(--border)", color: "var(--ink)" }}
          />

          {status === "blocked" && (
            <p className="mt-2 text-sm font-semibold" style={{ color: "#DC2626" }}>
              {blockReason}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs" style={{ color: "var(--ink-muted)" }}>
              <span>يظهر بعد مراجعة سريعة حرصًا على رقيّ الحوار</span>
              <span className="tabular-nums opacity-75">
                {new Intl.NumberFormat("ar-EG").format(content.length)} / ١٬٢٠٠
              </span>
            </div>
            <button
              type="submit"
              disabled={status === "sending" || status === "blocked" || !content.trim()}
              className="flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-bold shadow-soft transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              {status === "sending" && <MiniSpinner size={14} />}
              {status === "sending" ? "جارٍ الإرسال.." : "إرسال"}
            </button>
          </div>

          {status === "sent" && (
            <p className="mt-2.5 text-sm font-semibold" style={{ color: "var(--accent-strong)" }}>
              وصل تعليقك وسيظهر بعد مراجعة سريعة. شكرًا لمشاركتك.
              {impactNote && (
                <span className="mt-1 block text-xs" style={{ color: "var(--ink-muted)" }}>
                  ✦ {impactNote}
                </span>
              )}
            </p>
          )}
        </form>
      ) : (
        <div
          className="mb-6 flex flex-col items-center justify-between gap-4 rounded-2xl border p-4 sm:flex-row"
          style={{ background: "var(--bg-soft)", borderColor: "var(--border)" }}
        >
          <p className="font-body text-sm leading-7" style={{ color: "var(--ink-muted)" }}>
            سجّل الدخول بحساب Google للمشاركة في الحوار.
          </p>
          <button
            type="button"
            onClick={() => requestAuth({ kind: "comment" })}
            className="flex shrink-0 items-center gap-2 rounded-full border px-5 py-2 text-sm font-bold shadow-soft transition-all hover:scale-105"
            style={{ background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"/><path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18A10.97 10.97 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84Z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52Z"/></svg>
            دخول بحساب Google
          </button>
        </div>
      )}

      <ul className="mt-6 space-y-4">
        {topLevel.map((c) => renderCommentCard(c, false))}
      </ul>
    </section>
  );
}