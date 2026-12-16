import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  FileCheck2,
  ImageUp,
  MessageCircle,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  DirectAdminMessage,
  formatDateTime,
} from '../lib/walletState';
import { readAndCompressImage } from '../lib/imageUtils';

interface AdminChatViewProps {
  messages: DirectAdminMessage[];
  onBack: () => void;
  onMarkRead: () => void;
  onSendReply: (params: {
    text: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }) => string | null;
}

export const AdminChatView: React.FC<AdminChatViewProps> = ({
  messages,
  onBack,
  onMarkRead,
  onSendReply,
}) => {
  const [text, setText] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onMarkRead();
  }, [messages.length, onMarkRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const compressed = await readAndCompressImage(file);
      setAttachmentDataUrl(compressed);
      setAttachmentName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرفاق الوثيقة.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!text.trim() && !attachmentDataUrl) {
      setError('اكتب ردك أو أرفق الوثيقة المطلوبة قبل الإرسال.');
      return;
    }
    const err = onSendReply({
      text: text.trim(),
      attachmentDataUrl: attachmentDataUrl || undefined,
      attachmentName: attachmentName || undefined,
    });
    if (err) {
      setError(err);
      return;
    }
    setText('');
    setAttachmentDataUrl('');
    setAttachmentName('');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5" data-testid="user-admin-chat-view">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E1EAE4] bg-white px-4 py-2 text-sm font-bold text-[#003D28] transition-colors hover:bg-[#F0F7F4] whitespace-nowrap shrink-0"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>رجوع</span>
        </button>
        <h2 className="font-display text-lg font-extrabold text-[#003D28]">
          المحادثة المباشرة مع الإدارة
        </h2>
      </div>

      <section className="flex items-center gap-4 rounded-3xl bg-gradient-to-l from-[#003D28] to-[#008B45] p-5 text-white">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#9DF64A]">
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-display text-base font-extrabold sm:text-lg">
            فريق الإدارة — سوريا كاش
          </h3>
          <p className="mt-0.5 text-xs text-emerald-100/85">
            تواصل مباشر وآمن مع الإدارة لتزويدهم بالوثائق والمستلزمات المطلوبة والرد على
            استفساراتهم.
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-[#E1EAE4] bg-white">
        <div
          className="max-h-[430px] min-h-[260px] space-y-3 overflow-y-auto bg-[#F8FBF9] p-5"
          data-testid="user-admin-chat-messages"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF7F0] text-[#008B45]">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#13241D]">
                لا توجد رسائل من الإدارة بعد
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#546B62]">
                عندما يرسل فريق الإدارة رسالة أو يطلب منك وثائق ومستلزمات، ستظهر هنا فوراً ويمكنك
                الرد وتزويدهم بالمطلوب مباشرة.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isAdmin = msg.senderRole === 'admin';
              return (
                <div
                  key={msg.id}
                  data-testid={isAdmin ? 'chat-msg-admin' : 'chat-msg-user'}
                  className={`flex ${isAdmin ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                      isAdmin
                        ? msg.isDocumentRequest
                          ? 'border-2 border-[#F59E0B]/50 bg-[#FFFBF2] text-[#13241D]'
                          : 'border border-[#D8E7DF] bg-white text-[#13241D]'
                        : 'bg-[#008B45] text-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-extrabold ${
                          isAdmin ? 'text-[#003D28]' : 'text-emerald-100'
                        }`}
                      >
                        {isAdmin ? 'فريق الإدارة — سوريا كاش' : 'أنت'}
                      </span>
                      {isAdmin && msg.isDocumentRequest && (
                        <span
                          data-testid="chat-doc-request-badge"
                          className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]"
                        >
                          <FileCheck2 className="h-3 w-3" aria-hidden="true" />
                          <span>طلب وثائق / مستلزمات</span>
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed sm:text-sm">
                      {msg.text}
                    </p>

                    {msg.attachmentDataUrl && (
                      <div className="mt-2.5">
                        <img
                          src={msg.attachmentDataUrl}
                          alt={msg.attachmentName || 'وثيقة مرفقة'}
                          className="max-h-44 rounded-xl border border-black/10 object-cover"
                        />
                        {msg.attachmentName && (
                          <p
                            className={`mt-1 text-[10px] ${
                              isAdmin ? 'text-[#546B62]' : 'text-emerald-100'
                            }`}
                          >
                            {msg.attachmentName}
                          </p>
                        )}
                      </div>
                    )}

                    <p
                      className={`mt-1.5 font-mono text-[10px] ${
                        isAdmin ? 'text-[#7A8F86]' : 'text-emerald-100/80'
                      }`}
                    >
                      {formatDateTime(msg.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-[#E1EAE4] bg-white p-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E53935]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          {attachmentDataUrl && (
            <div className="flex items-center gap-3 rounded-xl border border-[#CDE8D6] bg-[#F4FBF7] p-2.5">
              <img
                src={attachmentDataUrl}
                alt="معاينة المرفق"
                className="h-12 w-12 rounded-lg object-cover border border-[#D4E2DC]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#003D28]">
                  {attachmentName || 'وثيقة مرفقة'}
                </p>
                <p className="text-[11px] text-[#008B45]">جاهزة للإرسال إلى الإدارة</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAttachmentDataUrl('');
                  setAttachmentName('');
                }}
                aria-label="إزالة المرفق"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#E53935] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              data-testid="user-chat-file-input"
              onChange={handleAttach}
              className="sr-only"
              aria-label="إرفاق صورة أو وثيقة للرد على الإدارة"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="إرفاق صورة أو وثيقة"
              aria-label="إرفاق صورة أو وثيقة"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] text-[#008B45] transition-colors hover:bg-[#EAF7F0]"
            >
              <ImageUp className="h-5 w-5" aria-hidden="true" />
            </button>
            <input
              type="text"
              data-testid="user-chat-reply-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="اكتب ردك على فريق الإدارة أو أرفق الوثيقة المطلوبة..."
              className="min-h-[44px] flex-1 rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              data-testid="user-chat-send-btn"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#008B45] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#007339]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>إرسال</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
